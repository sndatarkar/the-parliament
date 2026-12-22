import { prisma } from "@/lib/prisma"

/** The network anchor: every member and this account follow each other from day one. */
export const ANCHOR_EMAIL = "sndatarkar@gmail.com"

/** Make a new member and the anchor follow each other. Quiet: no notifications. */
export async function followAnchorBothWays(userId: string): Promise<void> {
  const anchor = await prisma.user.findUnique({ where: { email: ANCHOR_EMAIL }, select: { id: true } })
  if (!anchor || anchor.id === userId) return
  await prisma.follow.createMany({
    data: [
      { followerId: anchor.id, followingId: userId },
      { followerId: userId, followingId: anchor.id },
    ],
    skipDuplicates: true,
  })
}
