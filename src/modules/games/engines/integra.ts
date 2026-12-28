/**
 * Integra — guess the hidden 7-character equation in 6 tries. Positional (tiles)
 * game: each cell is a digit or an operator (+ - * / =). Feedback is Wordle-style
 * per-cell (right symbol right spot / right symbol wrong spot / unused).
 *
 * Pure integer arithmetic parser — no eval(). Order of operations, exact integer
 * division only, leading zeros rejected. Answers are generated deterministically
 * (all valid 7-char equations, seeded-shuffled) so the daily equation is stable
 * and identical for every player. No DB table.
 */

import { seededShuffle } from "@/lib/games/rng";
import { EQ_LEN, evaluate, isValidEquation } from "@/lib/games/guess-rules";
import { checkGuess } from "@/modules/games/alfazy";
import { type GameEngine } from "./types";

export { EQ_LEN, evaluate, isValidEquation };

export const INTEGRA_MAX_GUESSES = 6;
const SEED = 0x2c9be14d;

/** Every valid 7-char two-operand equation "a<op>b=c", deterministically ordered. */
function allEquations(): string[] {
  const out = new Set<string>();
  const ops = ["+", "-", "*", "/"];
  for (let a = 1; a <= 99; a++) {
    for (const op of ops) {
      for (let b = 1; b <= 99; b++) {
        const lhs = `${a}${op}${b}`;
        const val = evaluate(lhs);
        if (val == null || val < 0) continue;
        const eq = `${lhs}=${val}`;
        if (eq.length === EQ_LEN) out.add(eq);
      }
    }
  }
  return [...out].sort();
}

const EQUATIONS = seededShuffle(allEquations(), SEED);

/** The answer equation for a 1-based puzzle number. */
export function equationFor(puzzleNo: number): string {
  const i = ((puzzleNo - 1) % EQUATIONS.length + EQUATIONS.length) % EQUATIONS.length;
  return EQUATIONS[i];
}

/** solved → 100 + (6 - guesses)*20 (1 guess = 200 … 6 = 100); failed → 20. */
export function scoreIntegra(solved: boolean, guessesUsed: number): number {
  if (!solved) return 20;
  const g = Math.max(1, Math.min(INTEGRA_MAX_GUESSES, guessesUsed));
  return 100 + (INTEGRA_MAX_GUESSES - g) * 20;
}

export const integraEngine: GameEngine = {
  key: "integra",
  length: EQ_LEN,
  maxGuesses: INTEGRA_MAX_GUESSES,
  render: "tiles",
  keyboard: [
    ["1", "2", "3", "4", "5"].map((k) => ({ key: k })),
    ["6", "7", "8", "9", "0"].map((k) => ({ key: k })),
    ["+", "-", "*", "/", "="].map((k) => ({ key: k })),
    [
      { key: "ENTER", wide: true },
      { key: "DEL", wide: true },
    ],
  ],
  getAnswer: (puzzleNo) => Promise.resolve(equationFor(puzzleNo)),
  isValidGuess: isValidEquation,
  evaluate: (guess, answer) => {
    const tiles = checkGuess(guess, answer);
    return { kind: "tiles", tiles, solved: tiles.every((t) => t === "correct") };
  },
  scorePlay: scoreIntegra,
};
