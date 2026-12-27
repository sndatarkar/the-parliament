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

export type InviteStatus = {
  /** Members who still have to get it. */
  waiting: number
  /** Members who already got it. */
  sent: number
  /** Left out: turned these emails off, or their address bounced before. */
  optedOut: number
  /** Left out: signed up but never confirmed the address, so it may belong to someone else. */
  unconfirmed: number
}
export type InviteBatch = { sent: number; failed: number; next: string | null; stopped?: "closed" | "night" | "busy" | "mail-server" }

type Recipient = { id: string; email: string }

// Bots, deleted accounts and demo profiles: nobody reads these.
const NO_INBOX = /@(.+\.)?(example\.(com|org)|[^@]+\.(invalid|local|test))$/

async function audience(): Promise<InviteStatus & { recipients: Recipient[] }> {
  const [users, got, optedOutRows, suppressedRows] = await Promise.all([
    prisma.user.findMany({
      where: { status: "active", deletedAt: null },
      select: { id: true, email: true, username: true, emailVerifiedAt: true, passwordHash: true },
      orderBy: { id: "asc" },
    }),
    prisma.emailMessage.findMany({ where: { templateCode: INVITE_CODE, status: { not: "failed" } }, select: { toAddress: true } }),
    prisma.emailPreference.findMany({ where: { lifecycle: false }, select: { userId: true } }),
    prisma.emailSuppression.findMany({ select: { emailAddress: true } }),
  ])
  const done = new Set(got.map((m) => m.toAddress))
  const off = new Set(optedOutRows.map((p) => p.userId))
  const suppressed = new Set(suppressedRows.map((s) => s.emailAddress))

  const seen = new Set<string>()
  const recipients: Recipient[] = []
  let optedOut = 0, unconfirmed = 0
  for (const u of users) {
    const email = u.email.trim().toLowerCase()
    if (isBotUserId(u.id) || u.username === BOT_USERNAME || !email.includes("@") || NO_INBOX.test(email)) continue
    // Members imported by the association have no password yet; those addresses came from our own records.
    if (!u.emailVerifiedAt && u.passwordHash) { unconfirmed++; continue }
    if (seen.has(email)) continue // Two accounts, one inbox: one email.
    seen.add(email)
    if (done.has(email)) continue
    if (off.has(u.id) || suppressed.has(email)) { optedOut++; continue }
    recipients.push({ id: u.id, email })
  }
  return { waiting: recipients.length, sent: done.size, optedOut, unconfirmed, recipients }
}

export async function getInviteStatus(): Promise<InviteStatus> {
  const { waiting, sent, optedOut, unconfirmed } = await audience()
  return { waiting, sent, optedOut, unconfirmed }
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
 * Sends the next few invitations after the member id `after`. The admin page calls it
 * until `next` is null. Nobody gets it twice: whoever has it is left out of the audience,
 * and the lock stops two open tabs from sending the same batch.
 */
export async function sendInviteBatch(actorId: string, after: string | null): Promise<InviteBatch> {
  const none = { sent: 0, failed: 0, next: after }
  if (!(await getInauguration()).open) return { ...none, stopped: "closed" }
  if (insideQuietHours()) return { ...none, stopped: "night" }
  // No catch on purpose: without the lock it is safer not to send.
  if (!(await redis.set(LOCK, actorId, { nx: true, ex: 120 }))) return { ...none, stopped: "busy" }

  try {
    const rest = (await audience()).recipients.filter((r) => after === null || r.id > after)
    const batch = rest.slice(0, INVITE_BATCH)
    let sent = 0, failed = 0, inARow = 0, last = after
    for (const r of batch) {
      const res = await sendInvite(r, INVITE_CODE)
      if (res.reason === "send_failed") {
        failed++
        if (++inARow >= STOP_AFTER_FAILURES) break
      } else {
        inARow = 0
        if (res.messageId) sent++
      }
      last = r.id
    }
    await audit({ actorId, action: "inauguration.invite.batch", payload: { sent, failed } })
    if (inARow >= STOP_AFTER_FAILURES) return { sent, failed, next: last, stopped: "mail-server" }
    return { sent, failed, next: rest.length > batch.length ? last : null }
  } finally {
    await redis.del(LOCK).catch(() => {})
  }
}
