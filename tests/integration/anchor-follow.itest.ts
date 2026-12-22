import { readFileSync } from "node:fs";
import { describe, it, expect, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { ANCHOR_EMAIL, followAnchorBothWays } from "@/modules/connections/anchor";

const rnd = () => Math.random().toString(36).slice(2);
const SQL = readFileSync("prisma/migrations/20261223120000_anchor_mutual_follow/migration.sql", "utf8");
const mk = (data = {}) => prisma.user.create({ data: { email: `a-${rnd()}@test.local`, legalName: "M", ...data } });
const links = (a: string, b: string) =>
  prisma.follow.count({ where: { OR: [{ followerId: a, followingId: b }, { followerId: b, followingId: a }] } });

afterAll(async () => { await prisma.$disconnect(); });

describe("anchor mutual follow", () => {
  it("backfills both directions, skips blocks/bots/deleted, and can run twice", async () => {
    const anchor =
      (await prisma.user.findUnique({ where: { email: ANCHOR_EMAIL } })) ??
      (await prisma.user.create({ data: { email: ANCHOR_EMAIL, legalName: "Anchor" } }));
    const [plain, half, blocker, bot, gone] = await Promise.all([
      mk(), mk(), mk(), mk({ memberType: "bot" }), mk({ deletedAt: new Date() }),
    ]);
    await prisma.follow.create({ data: { followerId: half.id, followingId: anchor.id } });
    await prisma.userBlock.create({ data: { blockerId: blocker.id, blockedId: anchor.id } });

    await prisma.$executeRawUnsafe(SQL);
    await prisma.$executeRawUnsafe(SQL);

    expect(await links(anchor.id, plain.id)).toBe(2);
    expect(await links(anchor.id, half.id)).toBe(2);
    for (const u of [blocker, bot, gone]) expect(await links(anchor.id, u.id)).toBe(0);
    expect(await prisma.follow.count({ where: { followerId: anchor.id, followingId: anchor.id } })).toBe(0);

    const invited = await mk();
    await followAnchorBothWays(invited.id);
    await followAnchorBothWays(invited.id);
    expect(await links(anchor.id, invited.id)).toBe(2);
  });
});
