import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import { colorAvatar, AVATAR_COLORS } from "@/lib/avatar";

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
});
