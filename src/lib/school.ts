import { cache } from "react"
import { prisma } from "@/lib/prisma"

/**
 * Single-school deployment: resolve the one school's id. Wrapped in React
 * cache() so the many pages that call it per request share one query instead
 * of each firing its own round-trip (the value never changes within a request).
 */
export const getDefaultSchoolId = cache(async (): Promise<string | null> => {
  // Deterministic: oldest school is the canonical default. Without orderBy,
  // a future 2nd school could make Postgres return an arbitrary row, silently
  // scoping /community to the wrong school and hiding every other school's users.
  const school = await prisma.school.findFirst({
    orderBy: { createdAt: "asc" },
    select: { id: true },
  })
  return school?.id ?? null
})

/**
 * Older signups were saved without a school, which hides them from the directory.
 * The migration fixed the ones with a confirmed email; the rest were left alone
 * because most are bots. Signing in needs a confirmed email, so a real person among
 * them gets their school here. Never throws: this must not block a login.
 */
export async function ensureSchool(userId: string): Promise<void> {
  try {
    const schoolId = await getDefaultSchoolId()
    if (!schoolId) return
    await prisma.user.updateMany({ where: { id: userId, schoolId: null }, data: { schoolId } })
  } catch (e) {
    console.error("ensureSchool failed:", e)
  }
}
