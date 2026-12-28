import { prisma } from "@/lib/prisma"
import { redis } from "@/lib/redis"
import { audit } from "@/lib/audit"
import { deliver, generateUnsubscribeToken, insideQuietHours } from "@/modules/email/service"
import { BOT_USERNAME } from "@/modules/bot/service"
import { isBotUserId } from "@/modules/vyapaar/bot"
import { inviteEmail } from "./invite-email"
import { getInauguration } from "./service"

export const INVITE_CODE = "inauguration.invite"
// Small enough to finish well inside one request, even when the mail server is slow.
export const INVITE_BATCH = 15
// The mail server refusing several in a row means a daily limit or an outage, not bad addresses.
const STOP_AFTER_FAILURES = 3
const LOCK = "lock:inauguration-invite"
// Emails allowed on the first, second, third... day of sending; the last one repeats.
// A sudden jump in volume is what puts a domain in spam, so this grows slowly.
export const INVITE_DAY_LIMITS = [50, 100, 200, 400]

export type InviteStatus = {
  /** Members who still have to get it. */
  waiting: number
  /** Members who already got it. */
  sent: number
  /** Left out: turned these emails off. */
  optedOut: number
  /** Left out: the address is on the list of dead addresses. */
  dead: number
  /** Left out: signed up but never confirmed the address, so it may belong to someone else. */
  unconfirmed: number
  /** Today's limit, and how much of it is left. */
  dayLimit: number
  leftToday: number
}
export type InviteBatch = { sent: number; failed: number; next: string | null; stopped?: "closed" | "night" | "busy" | "today" | "mail-server" }

type Recipient = { id: string; email: string }

// Bots, deleted accounts and demo profiles: nobody reads these.
const NO_INBOX = /@(.+\.)?(example\.(com|org)|[^@]+\.(invalid|local|test))$/

/** The date in India, as YYYY-MM-DD. */
const istDay = (d: Date) => new Date(d.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 10)

/** How many may go out today, given when every earlier invitation went out. */
export function dayAllowance(sentAt: Date[], now = new Date()): { dayLimit: number; leftToday: number } {
  const today = istDay(now)
  const days = sentAt.map(istDay)
  const earlier = new Set(days.filter((d) => d < today)).size
  const dayLimit = INVITE_DAY_LIMITS[Math.min(earlier, INVITE_DAY_LIMITS.length - 1)]
  return { dayLimit, leftToday: Math.max(0, dayLimit - days.filter((d) => d === today).length) }
}

/** `since`: also leave out addresses already tried after this moment, so one run never tries a failing address twice. */
async function audience(since?: Date): Promise<InviteStatus & { recipients: Recipient[] }> {
  const [users, seenFeed, got, optedOutRows, suppressedRows] = await Promise.all([
    prisma.user.findMany({
      where: { status: "active", deletedAt: null },
      select: { id: true, email: true, username: true, emailVerifiedAt: true, passwordHash: true, onboardingCompleted: true },
      orderBy: { id: "asc" },
    }),
    // When each member last looked at the feed. (User.lastLoginAt is never filled in.)
    prisma.postImpression.groupBy({ by: ["userId"], _max: { seenAt: true } }),
    prisma.emailMessage.findMany({ where: { templateCode: INVITE_CODE }, select: { toAddress: true, status: true, queuedAt: true } }),
    prisma.emailPreference.findMany({ where: { lifecycle: false }, select: { userId: true } }),
    prisma.emailSuppression.findMany({ select: { emailAddress: true } }),
  ])
  const delivered = got.filter((m) => m.status !== "failed")
  const done = new Set(delivered.map((m) => m.toAddress))
  const tried = new Set(since ? got.filter((m) => m.queuedAt >= since).map((m) => m.toAddress) : [])
  const off = new Set(optedOutRows.map((p) => p.userId))
  const suppressed = new Set(suppressedRows.map((s) => s.emailAddress))

  // Recently active members first: they are the likeliest to open it, which earns the domain
  // trust. Then those who finished signing up. Old imported addresses, the likeliest dead ones, go last.
  const active = new Map(seenFeed.map((s) => [s.userId, s._max.seenAt?.getTime() ?? 0]))
  users.sort((a, b) =>
    (active.get(b.id) ?? 0) - (active.get(a.id) ?? 0) || Number(b.onboardingCompleted) - Number(a.onboardingCompleted))

  const seen = new Set<string>()
  const recipients: Recipient[] = []
  let optedOut = 0, dead = 0, unconfirmed = 0
  for (const u of users) {
    const email = u.email.trim().toLowerCase()
    if (isBotUserId(u.id) || u.username === BOT_USERNAME || !email.includes("@") || NO_INBOX.test(email)) continue
    // Members imported by the association have no password yet; those addresses came from our own records.
    if (!u.emailVerifiedAt && u.passwordHash) { unconfirmed++; continue }
    if (seen.has(email)) continue // Two accounts, one inbox: one email.
    seen.add(email)
    if (done.has(email)) continue
    if (suppressed.has(email)) { dead++; continue }
    if (off.has(u.id)) { optedOut++; continue }
    if (tried.has(email)) continue
    recipients.push({ id: u.id, email })
  }
  return { waiting: recipients.length, sent: done.size, optedOut, dead, unconfirmed, ...dayAllowance(delivered.map((m) => m.queuedAt)), recipients }
}

export async function getInviteStatus(): Promise<InviteStatus> {
  const { waiting, sent, optedOut, dead, unconfirmed, dayLimit, leftToday } = await audience()
  return { waiting, sent, optedOut, dead, unconfirmed, dayLimit, leftToday }
}

async function sendInvite(to: Recipient, templateCode: string, bypassQuietHours = false) {
  // Unsubscribing from this turns off "lifecycle", the switch deliver() checks for association mail.
  const token = await generateUnsubscribeToken(to.id, "lifecycle")
  const base = process.env.AUTH_URL || "https://nnawca.org"
  return deliver({
    ...inviteEmail(`${base}/api/email/unsubscribe?token=${token}`),
    toAddress: to.email,
    userId: to.id,
    category: "institutional",
    templateCode,
    unsubscribeToken: token,
    bypassQuietHours,
  })
}

/** One copy to the admin, through the same mail server members will get it from. */
export async function sendInviteTest(admin: Recipient): Promise<boolean> {
  const res = await sendInvite(admin, `${INVITE_CODE}_test`, true)
  return res.messageId !== null && res.reason === undefined
}

/**
 * Sends the next few invitations of a run. The admin page calls it with null first, then
 * with the `next` it got back, until that is null. Nobody gets it twice: whoever has it is
 * left out of the audience, and the lock stops two open tabs from sending the same batch.
 */
export async function sendInviteBatch(actorId: string, run: string | null): Promise<InviteBatch> {
  const none = { sent: 0, failed: 0, next: null }
  if (!(await getInauguration()).open) return { ...none, stopped: "closed" }
  if (insideQuietHours()) return { ...none, stopped: "night" }
  // No catch on purpose: without the lock it is safer not to send.
  if (!(await redis.set(LOCK, actorId, { nx: true, ex: 120 }))) return { ...none, stopped: "busy" }

  try {
    // Batches can run on different servers, so allow for their clocks being a little apart.
    const since = run ? new Date(run) : new Date(Date.now() - 2000)
    const { recipients, leftToday } = await audience(since)
    if (recipients.length > 0 && leftToday === 0) return { ...none, stopped: "today" }

    const batch = recipients.slice(0, Math.min(INVITE_BATCH, leftToday))
    let sent = 0, failed = 0, inARow = 0
    for (const r of batch) {
      const res = await sendInvite(r, INVITE_CODE)
      if (res.reason === "send_failed") {
        failed++
        if (++inARow >= STOP_AFTER_FAILURES) break
      } else {
        inARow = 0
        if (res.messageId) sent++
      }
    }
    await audit({ actorId, action: "inauguration.invite.batch", payload: { sent, failed } })
    if (inARow >= STOP_AFTER_FAILURES) return { sent, failed, next: null, stopped: "mail-server" }
    // Nothing went out and nothing failed: going round again would never end.
    const more = recipients.length > batch.length && sent + failed > 0
    return { sent, failed, next: more ? since.toISOString() : null }
  } finally {
    await redis.del(LOCK).catch(() => {})
  }
}

export type DeadAddress = { emailAddress: string; reason: string }

export async function listDeadAddresses(): Promise<DeadAddress[]> {
  return prisma.emailSuppression.findMany({ orderBy: { suppressedAt: "desc" }, select: { emailAddress: true, reason: true } })
}

/** Every address in a pasted text, once each: a plain list or whole "Delivery failed" emails. */
export function addressesIn(text: string): string[] {
  const found = text.toLowerCase().match(/[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}/g) ?? []
  return [...new Set(found)]
}

/**
 * Stops ALL site email to the pasted addresses that belong to members. A bounce message also
 * names the sender and the mail system, so anything that is not a member is ignored, and so
 * are the association's own addresses.
 */
export async function addDeadAddresses(actorId: string, text: string): Promise<{ added: number; ignored: string[] }> {
  const found = addressesIn(text)
  const members = await prisma.user.findMany({
    where: { email: { in: found, mode: "insensitive" }, id: { not: actorId } },
    select: { email: true },
  })
  const add = new Set(members.map((m) => m.email.toLowerCase()).filter((e) => !e.endsWith("@nnawca.org")))
  await prisma.emailSuppression.createMany({
    data: [...add].map((emailAddress) => ({ emailAddress, reason: "hard_bounce" })),
    skipDuplicates: true,
  })
  await audit({ actorId, action: "email.suppression.add", payload: { count: add.size } })
  return { added: add.size, ignored: found.filter((e) => !add.has(e)) }
}

export async function removeDeadAddress(actorId: string, emailAddress: string) {
  await prisma.emailSuppression.deleteMany({ where: { emailAddress: emailAddress.toLowerCase() } })
  await audit({ actorId, action: "email.suppression.remove", payload: { emailAddress } })
}
