import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getSetting, setSetting } from "@/modules/admin/settings"

// One switch runs the whole thing: `openAt`. Empty = the QR page (/meet) shows the
// registration form. A time in the past = open, /meet sends people to /inauguration.
// A time in the future = opens by itself at that time.
export const INAUGURATION_KEY = "inauguration"

export function parseOpenAt(value: unknown): Date | null {
  const raw = (value as { openAt?: unknown } | null)?.openAt
  if (typeof raw !== "string") return null
  const at = new Date(raw)
  return Number.isNaN(at.getTime()) ? null : at
}

export async function getInauguration(now = new Date()): Promise<{ open: boolean; openAt: Date | null }> {
  const openAt = parseOpenAt(await getSetting<unknown>(INAUGURATION_KEY, null))
  return { open: openAt !== null && openAt <= now, openAt }
}

export async function setOpenAt(actorId: string, openAt: Date | null) {
  return setSetting(actorId, INAUGURATION_KEY, { openAt: openAt?.toISOString() ?? null })
}

/** Letters of any script, spaces and . ' - & only: no links or phone numbers on a public wall. */
export const stoneNameSchema = z
  .string()
  .transform((s) => s.normalize("NFC").replace(/\s+/g, " ").trim())
  .pipe(
    z
      .string()
      .min(2, "Please write your name")
      .max(40, "Please keep it under 40 letters")
      .regex(/^\p{L}[\p{L}\p{M}\u200c\u200d .'’&-]*$/u, "Please use letters only"),
  )

/** Every name, newest first: the exact reverse of listInaugurators, so the numbers on both pages agree. */
export async function getWall() {
  const stones = await prisma.inaugurationStone.findMany({
    where: { hiddenAt: null },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { id: true, name: true },
  })
  return { count: stones.length, stones }
}

/** Every name on the stone, first signer first. The position is the person's number. */
export async function listInaugurators() {
  return prisma.inaugurationStone.findMany({
    where: { hiddenAt: null },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { id: true, name: true },
  })
}

export async function addStone(name: string) {
  const stone = await prisma.inaugurationStone.create({ data: { name }, select: { id: true, name: true, createdAt: true } })
  const number = await prisma.inaugurationStone.count({ where: { hiddenAt: null, createdAt: { lte: stone.createdAt } } })
  return { id: stone.id, name: stone.name, number }
}

export async function hideStone(id: string) {
  await prisma.inaugurationStone.updateMany({ where: { id, hiddenAt: null }, data: { hiddenAt: new Date() } })
}
