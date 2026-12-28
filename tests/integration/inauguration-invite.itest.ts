import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import "./guard"
import { prisma } from "@/lib/prisma"
import { POST as unsubscribe } from "@/app/api/email/unsubscribe/route"
import { suppress } from "@/modules/email/service"
import { addDeadAddresses, getInviteStatus, INVITE_BATCH, INVITE_CODE, listDeadAddresses, removeDeadAddress, sendInviteBatch } from "@/modules/inauguration/invite"
import { INAUGURATION_KEY } from "@/modules/inauguration/service"

const lock = vi.hoisted(() => ({ free: true }))
vi.mock("@/lib/redis", () => ({
  redis: {
    set: async () => (lock.free ? "OK" : null),
    del: async () => 1,
    incr: async () => 1,
    expire: async () => 1,
  },
  invalidate: async () => {},
  invalidateSession: async () => {},
  cached: async (_k: string, _t: number, f: () => unknown) => f(),
}))

const NOON = new Date("2026-12-28T12:00:00+05:30")
const NIGHT = new Date("2026-12-28T23:00:00+05:30")
const confirmed = { emailVerifiedAt: new Date(), passwordHash: "x" }
const member = (email: string, extra = {}) =>
  prisma.user.create({ data: { email, legalName: "T", ...confirmed, ...extra }, select: { id: true } })
const open = (openAt: string | null) =>
  prisma.adminSetting.upsert({ where: { key: INAUGURATION_KEY }, create: { key: INAUGURATION_KEY, value: { openAt } }, update: { value: { openAt } } })

async function sendAll(actor: string) {
  let run: string | null = null, sent = 0, batches = 0
  do {
    const b = await sendInviteBatch(actor, run)
    sent += b.sent
    if (b.stopped) return { sent, batches, stopped: b.stopped }
    run = b.next; batches++
  } while (run !== null)
  return { sent, batches }
}
const inboxes = async () =>
  (await prisma.emailMessage.findMany({ where: { templateCode: INVITE_CODE }, select: { toAddress: true } })).map((m) => m.toAddress).sort()

describe("inauguration invitation", () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: NOON })
    delete process.env.SMTP_HOST // deliver() then only records the email, it never sends
    lock.free = true
    await prisma.emailMessage.deleteMany()
    await prisma.emailPreference.deleteMany()
    await prisma.emailSuppression.deleteMany()
    await prisma.user.updateMany({ data: { status: "inactive" } })
    await open("2026-12-27T05:00:00Z")
  })

  it("reaches every member once, in batches, and never twice", async () => {
    const run = crypto.randomUUID().slice(0, 8)
    const n = INVITE_BATCH * 2 + 3
    const ids = []
    for (let i = 0; i < n; i++) ids.push((await member(`m${i}_${run}@mail.nnawca.org`)).id)
    expect((await getInviteStatus()).waiting).toBe(n)
    expect(await sendAll(ids[0])).toEqual({ sent: n, batches: 3 })
    expect(new Set(await inboxes()).size).toBe(n)
    expect(await sendAll(ids[0])).toEqual({ sent: 0, batches: 1 })
    expect(await getInviteStatus()).toMatchObject({ waiting: 0, sent: n })
  })

  it("leaves out opted-out, bounced, unconfirmed, inactive, deleted and demo accounts", async () => {
    const r = crypto.randomUUID().slice(0, 8), at = (s: string) => `${s}_${r}@mail.nnawca.org`
    const ok = await member(at("ok"))
    await member(at("imported"), { emailVerifiedAt: null, passwordHash: null })
    const off = await member(at("off"))
    await prisma.emailPreference.create({ data: { userId: off.id, lifecycle: false } })
    await member(at("bounced")); await suppress(at("bounced"), "hard_bounce")
    await member(at("unconfirmed"), { emailVerifiedAt: null })
    await member(at("inactive"), { status: "inactive" })
    await member(at("deleted"), { deletedAt: new Date() })
    await member(`demo_${r}@example.com`)
    await member(`gone_${r}@nnawca.invalid`)
    expect(await getInviteStatus()).toEqual({ waiting: 2, sent: 0, optedOut: 1, dead: 1, unconfirmed: 1, dayLimit: 50, leftToday: 50 })
    await sendAll(ok.id)
    expect(await inboxes()).toEqual([at("imported"), at("ok")])
  })

  it("tries again after a failed email", async () => {
    const email = `f_${crypto.randomUUID().slice(0, 8)}@mail.nnawca.org`
    const u = await member(email)
    await prisma.emailMessage.create({ data: { userId: u.id, toAddress: email, templateCode: INVITE_CODE, category: "institutional", subject: "x", status: "failed", queuedAt: new Date(NOON.getTime() - 60_000) } })
    expect((await sendAll(u.id)).sent).toBe(1)
  })

  it("sends nothing at night, when closed, or while another send is running", async () => {
    const u = await member(`s_${crypto.randomUUID().slice(0, 8)}@mail.nnawca.org`)
    vi.setSystemTime(NIGHT)
    expect((await sendAll(u.id)).stopped).toBe("night")
    vi.setSystemTime(NOON)
    lock.free = false
    expect((await sendAll(u.id)).stopped).toBe("busy")
    lock.free = true
    await open(null)
    expect((await sendAll(u.id)).stopped).toBe("closed")
    expect(await inboxes()).toEqual([])
  })

  it("stops after three refusals in a row, and those members can be tried again", async () => {
    const run = crypto.randomUUID().slice(0, 8)
    const ids = []
    for (let i = 0; i < 6; i++) ids.push((await member(`r${i}_${run}@mail.nnawca.org`)).id)
    process.env.SMTP_HOST = "127.0.0.1" // nothing listens on port 1, so every email is refused
    process.env.SMTP_PORT = "1"
    expect(await sendInviteBatch(ids[0], null)).toMatchObject({ sent: 0, failed: 3, stopped: "mail-server" })
    expect(await getInviteStatus()).toMatchObject({ waiting: 6, sent: 0 })
    delete process.env.SMTP_HOST
    vi.setSystemTime(NOON.getTime() + 60_000)
    expect((await sendAll(ids[0])).sent).toBe(6)
  })

  it("unsubscribes from the mail app's own button without a redirect", async () => {
    const u = await member(`u_${crypto.randomUUID().slice(0, 8)}@mail.nnawca.org`)
    await sendAll(u.id)
    const { token } = await prisma.emailUnsubscribeToken.findFirstOrThrow({ where: { userId: u.id } })
    const url = `https://nnawca.org/api/email/unsubscribe?token=${token}`
    expect((await unsubscribe(new NextRequest(url, { method: "POST" }))).status).toBe(200)
    expect((await prisma.emailPreference.findUniqueOrThrow({ where: { userId: u.id } })).lifecycle).toBe(false)
    expect((await unsubscribe(new NextRequest(url, { method: "POST" }))).status).toBe(400)
  })

  it("tries each failing address once in a run", async () => {
    const run = crypto.randomUUID().slice(0, 8)
    const ids = []
    for (let i = 0; i < 2; i++) ids.push((await member(`o${i}_${run}@mail.nnawca.org`)).id)
    process.env.SMTP_HOST = "127.0.0.1"
    process.env.SMTP_PORT = "1"
    expect(await sendAll(ids[0])).toEqual({ sent: 0, batches: 1 })
    expect(await prisma.emailMessage.count({ where: { templateCode: INVITE_CODE } })).toBe(2)
    delete process.env.SMTP_HOST
  })

  it("stops at the daily limit, goes on the next day with a higher one, most active members first", async () => {
    const run = crypto.randomUUID().slice(0, 8), at = (i: number) => `d${i}_${run}@mail.nnawca.org`
    const ids: string[] = []
    for (let i = 0; i < 60; i++) ids.push((await member(at(i))).id)
    const school = await prisma.school.create({ data: { name: "S", slug: `s-${run}` } })
    const category = await prisma.postCategory.create({ data: { schoolId: school.id, key: "general", label: "General" } })
    const post = await prisma.post.create({ data: { authorId: ids[59], schoolId: school.id, categoryId: category.id, body: "x" } })
    await prisma.postImpression.create({ data: { userId: ids[59], postId: post.id, seenAt: NOON } })

    const first = await sendInviteBatch(ids[0], null)
    expect(first.sent).toBe(INVITE_BATCH)
    expect(await prisma.emailMessage.findFirst({ where: { templateCode: INVITE_CODE, userId: ids[59] } })).not.toBeNull()
    expect(await sendAll(ids[0])).toMatchObject({ sent: 50 - INVITE_BATCH, stopped: "today" })
    expect(await getInviteStatus()).toMatchObject({ waiting: 10, sent: 50, leftToday: 0 })

    vi.setSystemTime(NOON.getTime() + 86_400_000)
    expect(await getInviteStatus()).toMatchObject({ dayLimit: 100, leftToday: 100 })
    expect(await sendAll(ids[0])).toEqual({ sent: 10, batches: 1 })
    expect(new Set(await inboxes()).size).toBe(60)
  })

  it("blocks only members' addresses from a pasted bounce email, and can undo it", async () => {
    const r = crypto.randomUUID().slice(0, 8)
    const admin = await member(`admin_${r}@example.net`)
    const gone = `Gone.${r}@Example.net`
    await member(gone)
    await member(`office_${r}@nnawca.org`)
    const text = `From: Mail Delivery <mailer-daemon@googlemail.com>\nTo: office_${r}@nnawca.org\nYour message to <${gone.toLowerCase()}> was not delivered. admin_${r}@example.net`
    expect(await addDeadAddresses(admin.id, text)).toEqual({
      added: 1, ignored: ["mailer-daemon@googlemail.com", `office_${r}@nnawca.org`, `admin_${r}@example.net`],
    })
    expect(await listDeadAddresses()).toEqual([{ emailAddress: gone.toLowerCase(), reason: "hard_bounce" }])
    expect((await addDeadAddresses(admin.id, text)).added).toBe(1) // pasting it again is harmless
    expect((await getInviteStatus()).dead).toBe(1)
    await removeDeadAddress(admin.id, gone)
    expect((await getInviteStatus()).dead).toBe(0)
  })
})
