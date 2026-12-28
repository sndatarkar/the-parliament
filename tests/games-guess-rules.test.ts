import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { loadGuessCheck } from "@/lib/games/guess-rules";
import { getEngine } from "@/modules/games/engines";

const CASES = {
  alfazy: { ok: ["CRANE", "SPEED"], bad: ["ZZZZZ", ""] },
  integra: { ok: ["12+7=19", "10+9=19"], bad: ["12+7=18", "1+1=2", "=======", ""] },
  hit_and_blow: { ok: ["1234", "9870"], bad: ["0123", "1123", "12", "12a4", ""] },
} as const;

describe("loadGuessCheck — the board's check agrees with the server's", () => {
  for (const key of Object.keys(CASES) as (keyof typeof CASES)[]) {
    it(key, async () => {
      const check = await loadGuessCheck(key);
      for (const g of [...CASES[key].ok, ...CASES[key].bad]) expect(check(g), g).toBe(getEngine(key).isValidGuess(g));
      for (const g of CASES[key].ok) expect(check(g), g).toBe(true);
      for (const g of CASES[key].bad) expect(check(g), g).toBe(false);
    });
  }

  it("never imports an engine, because engines hold the answers", () => {
    expect(readFileSync("src/lib/games/guess-rules.ts", "utf8")).not.toMatch(/from "@\/modules\/games\/engines/);
  });
});
