import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import { colorAvatar, isDefaultAvatar, AVATAR_COLORS } from "@/lib/avatar";

describe("colorAvatar", () => {
  it("is deterministic for the same seed", () => {
    expect(colorAvatar("user-123")).toBe(colorAvatar("user-123"));
  });

  it("always resolves to a known colour url", () => {
    for (const seed of ["a", "b", "c", "long-seed-value", ""]) {
      const url = colorAvatar(seed);
      expect(AVATAR_COLORS.some((c) => url.endsWith(`sd-${c}.png`))).toBe(true);
    }
  });

  it("ships a file for every colour, so no default avatar can 404", () => {
    for (const c of AVATAR_COLORS) expect(existsSync(`public/avatars/sd-${c}.png`)).toBe(true);
  });

  it("tells a placeholder from a member's own photo", () => {
    expect(isDefaultAvatar(colorAvatar("user-123"))).toBe(true);
    expect(isDefaultAvatar("https://website-assets.shubhamdatarkar.com/images/sd/website/icons/avatar-icons/sd-blue.png")).toBe(true);
    expect(isDefaultAvatar("https://ui-avatars.com/api/?name=Asha")).toBe(true);
    expect(isDefaultAvatar("https://abc.supabase.co/storage/v1/object/public/avatars/user-123/1.jpg")).toBe(false);
  });
});
