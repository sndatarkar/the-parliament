import { readFileSync } from "node:fs";
import { describe, it, expect, afterAll, beforeAll, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";

const { checkBotId, sendEmail } = vi.hoisted(() => ({ checkBotId: vi.fn(), sendEmail: vi.fn() }));
vi.mock("botid/server", () => ({ checkBotId }));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
vi.mock("@/lib/email", () => ({ sendEmail }));
vi.mock("@/lib/rate-limit", async (orig) => ({
  ...(await orig<typeof import("@/lib/rate-limit")>()),
  checkRateLimit: async () => ({ allowed: true, remaining: 1, resetAt: new Date() }),
}));

import { prisma } from "@/lib/prisma";
import { ensureSchool } from "@/lib/school";
import { searchDirectory } from "@/modules/directory/service";
import { createInvitedUser } from "@/modules/admin/users";
import { POST } from "@/app/api/auth/signup/route";

const SQL = readFileSync("prisma/migrations/20261230120000_backfill_member_school/migration.sql", "utf8");
const rnd = () => Math.random().toString(36).slice(2);
const mail = () => `s-${rnd()}@test.local`;
const mk = (data = {}) => prisma.user.create({ data: { email: mail(), legalName: "M", ...data } });
const schoolOf = async (id: string) => (await prisma.user.findUniqueOrThrow({ where: { id } })).schoolId;
const signup = (email: string) =>
  POST(new NextRequest("http://localhost/api/auth/signup", {
    method: "POST",
    body: JSON.stringify({ name: "Asha Rao", email, password: "hunter2hunter" }),
  }));

let schoolId: string;
beforeAll(async () => {
  const first = await prisma.school.findFirst({ orderBy: { createdAt: "asc" } });
  schoolId = (first ?? (await prisma.school.create({ data: { slug: `t-${rnd()}`, name: "Test School" } }))).id;
});
beforeEach(() => {
  checkBotId.mockReset().mockResolvedValue({ isBot: false });
  sendEmail.mockReset().mockResolvedValue(undefined);
});
afterAll(async () => { await prisma.$disconnect(); });

describe("member school", () => {
  it("a new signup gets the school and shows up in the directory", async () => {
    const email = mail();
    expect((await signup(email)).status).toBe(200);
    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    expect(user.schoolId).toBe(schoolId);
    const { rows } = await searchDirectory({ schoolId, sort: "newest", viewerId: (await mk()).id });
    expect(rows.map((r) => r.id)).toContain(user.id);
  });

  it("an admin invite gets the school too", async () => {
    expect(await schoolOf((await createInvitedUser("Invited Person", mail())).userId)).toBe(schoolId);
  });

  it("a bot is refused with no account and no email", async () => {
    checkBotId.mockResolvedValue({ isBot: true });
    const email = mail();
    expect((await signup(email)).status).toBe(403);
    expect(await prisma.user.findUnique({ where: { email } })).toBeNull();
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("signup still works when the bot check itself fails", async () => {
    checkBotId.mockRejectedValue(new Error("OIDC token missing"));
    expect((await signup(mail())).status).toBe(200);
  });

  it("backfill covers confirmed members only, and can run twice", async () => {
    const at = new Date();
    const [real, unconfirmed, bot, gone] = await Promise.all([
      mk({ emailVerifiedAt: at }), mk(),
      mk({ emailVerifiedAt: at, memberType: "bot" }), mk({ emailVerifiedAt: at, deletedAt: at }),
    ]);
    await prisma.$executeRawUnsafe(SQL);
    await prisma.$executeRawUnsafe(SQL);
    expect(await schoolOf(real.id)).toBe(schoolId);
    for (const u of [unconfirmed, bot, gone]) expect(await schoolOf(u.id)).toBeNull();

    await ensureSchool(unconfirmed.id); // they confirm and sign in later
    expect(await schoolOf(unconfirmed.id)).toBe(schoolId);
  });
});
