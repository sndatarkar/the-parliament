import { describe, it, expect, afterAll, beforeEach, vi } from "vitest";

const { sendEmail } = vi.hoisted(() => ({ sendEmail: vi.fn() }));
vi.mock("@/lib/email", () => ({ sendEmail }));
vi.mock("@/lib/redis", async (orig) => ({ ...(await orig<typeof import("@/lib/redis")>()), invalidateSession: vi.fn() }));

import { prisma } from "@/lib/prisma";
import { actOnUser } from "@/modules/admin/users";
import { consumeVerifyToken } from "@/lib/email-verify";

const mk = (data = {}) =>
  prisma.user.create({
    data: { email: `c-${Math.random().toString(36).slice(2)}@test.local`, legalName: "Asha Rao", passwordHash: "x", ...data },
  });

beforeEach(() => { sendEmail.mockReset().mockResolvedValue(undefined); });
afterAll(async () => { await prisma.$disconnect(); });

describe("send-confirmation admin action", () => {
  it("emails a link that confirms the address", async () => {
    const [admin, user] = await Promise.all([mk(), mk()]);
    await actOnUser(admin.id, user.id, "send-confirmation");

    expect(sendEmail).toHaveBeenCalledTimes(1);
    const [template, to, data] = sendEmail.mock.calls[0];
    expect([template, to]).toEqual(["email_verify_link", user.email]);
    const token = new URL(data.verifyUrl).searchParams.get("token")!;
    expect(await consumeVerifyToken(token)).toBe(true);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).emailVerifiedAt).not.toBeNull();
  });

  it("refuses confirmed, suspended, banned and passwordless accounts without sending", async () => {
    const admin = await mk();
    for (const data of [{ emailVerifiedAt: new Date() }, { status: "suspended" }, { status: "banned" }, { passwordHash: null }]) {
      const user = await mk(data);
      await expect(actOnUser(admin.id, user.id, "send-confirmation")).rejects.toThrow();
      expect(await prisma.verificationToken.count({ where: { userId: user.id } })).toBe(0);
    }
    expect(sendEmail).not.toHaveBeenCalled();
  });
});
