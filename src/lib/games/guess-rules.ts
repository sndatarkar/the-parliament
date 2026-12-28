/**
 * Which guesses are legal, per game. The server engines and the boards share these,
 * so a board can reject a bad guess, or start the flip, without waiting for the server.
 *
 * Client-safe: never import an engine here. Engines hold the answers.
 */

import type { GameKey } from "@/config/games";

export const EQ_LEN = 7;
export const CODE_LEN = 4;

/** Evaluate a flat integer expression (+ - * /, precedence, exact division). null = invalid. */
export function evaluate(expr: string): number | null {
  if (!/^[0-9+\-*/]+$/.test(expr)) return null;
  const tokens = expr.match(/\d+|[+\-*/]/g);
  if (!tokens || tokens.join("") !== expr) return null;

  // Must alternate number, op, number, … starting and ending on a number.
  const nums: number[] = [];
  const ops: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (i % 2 === 0) {
      if (!/^\d+$/.test(t)) return null;
      if (t.length > 1 && t[0] === "0") return null; // no leading zeros
      nums.push(Number(t));
    } else {
      if (!/^[+\-*/]$/.test(t)) return null;
      ops.push(t);
    }
  }
  if (nums.length !== ops.length + 1) return null;

  // Pass 1: * and /.
  const n = [nums[0]];
  const o: string[] = [];
  for (let i = 0; i < ops.length; i++) {
    const op = ops[i];
    const b = nums[i + 1];
    if (op === "*") n[n.length - 1] *= b;
    else if (op === "/") {
      if (b === 0 || n[n.length - 1] % b !== 0) return null;
      n[n.length - 1] /= b;
    } else {
      o.push(op);
      n.push(b);
    }
  }
  // Pass 2: + and -.
  let acc = n[0];
  for (let i = 0; i < o.length; i++) acc = o[i] === "+" ? acc + n[i + 1] : acc - n[i + 1];
  return acc;
}

/** A well-formed 7-char equation: one '=', integer RHS, LHS evaluates to it. */
export function isValidEquation(guess: string): boolean {
  if (guess.length !== EQ_LEN) return false;
  const parts = guess.split("=");
  if (parts.length !== 2) return false;
  const [lhs, rhs] = parts;
  if (!/^(0|[1-9]\d*)$/.test(rhs)) return false; // RHS is a plain non-negative integer
  const val = evaluate(lhs);
  return val != null && val === Number(rhs);
}

export function isValidHitAndBlow(guess: string): boolean {
  if (!/^[0-9]{4}$/.test(guess)) return false;
  if (guess[0] === "0") return false;
  return new Set(guess).size === CODE_LEN; // distinct digits
}

/** The legality check for a game. Alfazy's word list is large, so it loads on demand. */
export async function loadGuessCheck(gameKey: GameKey): Promise<(guess: string) => boolean> {
  if (gameKey === "alfazy") return (await import("./valid-guesses")).isValidGuess;
  if (gameKey === "integra") return isValidEquation;
  return isValidHitAndBlow;
}
