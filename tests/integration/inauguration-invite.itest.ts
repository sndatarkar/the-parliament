import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import "./guard"
import { prisma } from "@/lib/prisma"
import { POST as unsubscribe } from "@/app/api/email/unsubscribe/route"
import { suppress } from "@/modules/email/service"
import { getInviteStatus, INVITE_BATCH, INVITE_CODE, sendInviteBatch } from "@/modules/inauguration/invite"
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
  let after: string | null = null, sent = 0, batches = 0
  do {
    const b = await sendInviteBatch(actor, after)
    if (b.stopped) return { sent, batches, stopped: b.stopped }
    sent += b.sent; after = b.next; batches++
  } while (after !== null)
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
    expect(await getInviteStatus()).toEqual({ waiting: 2, sent: 0, optedOut: 2, unconfirmed: 1 })
    await sendAll(ok.id)
    expect(await inboxes()).toEqual([at("imported"), at("ok")])
  })

  it("tries again after a failed email", async () => {
    const email = `f_${crypto.randomUUID().slice(0, 8)}@mail.nnawca.org`
    const u = await member(email)
    await prisma.emailMessage.create({ data: { userId: u.id, toAddress: email, templateCode: INVITE_CODE, category: "institutional", subject: "x", status: "failed" } })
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
})
