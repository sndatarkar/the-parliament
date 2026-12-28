import { readFileSync } from "node:fs"
import { beforeEach, describe, expect, it } from "vitest"
import "./guard"
import { prisma } from "@/lib/prisma"

const sql = readFileSync("prisma/migrations/20261228090000_admin_email_org/migration.sql", "utf8")
const OLD = "admin@nnawca.com", NEW = "admin@nnawca.org"
const add = (email: string) => prisma.user.create({ data: { email, legalName: "T", passwordHash: "hash" }, select: { id: true } })
const at = (email: string) => prisma.user.findUnique({ where: { email }, select: { id: true, passwordHash: true } })

describe("admin sign-in address migration", () => {
  beforeEach(() => prisma.user.deleteMany({ where: { email: { in: [OLD, NEW] } } }))

  it("moves the same account, password included, and touches nobody else", async () => {
    const admin = await add(OLD)
    const other = await add(`member_${crypto.randomUUID()}@nnawca.com`)
    await prisma.$executeRawUnsafe(sql)
    expect(await at(NEW)).toEqual({ id: admin.id, passwordHash: "hash" })
    expect(await at(OLD)).toBeNull()
    expect((await prisma.user.findUniqueOrThrow({ where: { id: other.id } })).email).toMatch(/@nnawca\.com$/)
    expect(await prisma.$executeRawUnsafe(sql)).toBe(0) // running it again is harmless
  })

  it("changes nothing when the new address is already taken", async () => {
    const admin = await add(OLD), taken = await add(NEW)
    expect(await prisma.$executeRawUnsafe(sql)).toBe(0)
    expect((await at(OLD))?.id).toBe(admin.id)
    expect((await at(NEW))?.id).toBe(taken.id)
  })
})
