"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Delete, CornerDownLeft, Trophy, Target, Wind } from "lucide-react";
import WinBurst from "@/components/games/WinBurst";
import ShareResult from "@/components/games/ShareResult";
import {
  checkGuessAction,
  submitResultAction,
  hasPlayedTodayAction,
  startGameAction,
} from "@/app/(main)/games/actions";
import type { GuessResult, Tile } from "@/modules/games/engines";
import { shareResults } from "@/modules/games/engines/types";
import { loadGuessCheck } from "@/lib/games/guess-rules";
import { buildShareText, gameShareUrl, gameHashtag } from "@/lib/games/share";
import { getAccentHex, getPalette } from "@/config/game-themes";
import type { Poster } from "@/lib/games/poster";
import type { GameKey } from "@/config/games";
import type { BoardTheme } from "@/config/game-themes";

export type { BoardTheme };

export interface KeyDef {
  key: string;
  label?: string;
  wide?: boolean;
}

export interface GameBoardProps {
  gameKey: string;
  slug: string;
  /** Short share code (registry) — powers the /g/<code> link in shares. */
  code: string;
  name: string;
  length: number;
  maxGuesses: number;
  render: "tiles" | "count";
  keyboard: KeyDef[][];
  theme: BoardTheme;
  tileLabels?: { correct: string; present: string; absent: string };
  /** Archive mode: play a specific past puzzle. Omit for today's live puzzle. */
  puzzleNo?: number;
  archive?: boolean;
  /** Poster identity for the shared result-post image. */
  poster: Poster;
}

/** `wait`: seconds from the grade arriving until the first tile is edge-on and can change colour. */
type GradedRow = { chars: string[]; result: GuessResult; wait: number };
/** Seconds for a tile to turn edge-on, and the same again to turn back. */
const HALF_FLIP = 0.17;
/** Seconds between one tile starting its flip and the next. */
const FLIP_STAGGER = 0.08;
const RANK: Record<Tile, number> = { correct: 3, present: 2, absent: 1 };

export default function GameBoard({
  gameKey,
  slug,
  code,
  name,
  length,
  maxGuesses,
  render,
  keyboard,
  theme,
  tileLabels = { correct: "correct", present: "wrong spot", absent: "not present" },
  puzzleNo,
  archive = false,
  poster,
}: GameBoardProps) {
  const resultHref = archive ? `/games/${slug}/archive` : `/games/${slug}/results`;
  const shortUrl = typeof window !== "undefined" ? gameShareUrl(window.location.origin, code) : "";
  const [rows, setRows] = useState<GradedRow[]>([]);
  const [current, setCurrent] = useState("");
  const [keyState, setKeyState] = useState<Record<string, Tile>>({});
  // Start playable on first paint — no skeleton, no waiting on a server round-trip
  // to enter the game. The "already played today" check runs in the background and
  // only downgrades an untouched board to "done".
  const [status, setStatus] = useState<"loading" | "playing" | "won" | "lost" | "done">("playing");
  const [result, setResult] = useState<{ score: number; guessesUsed: number } | null>(null);
  const [busy, setBusy] = useState(false);
  // The active row flips from Enter on; its colours land when the server has graded it.
  const [flipping, setFlipping] = useState(false);
  const guessCheck = useRef<((guess: string) => boolean) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [showConfetti, setShowConfetti] = useState(false);

  const inputChars = useMemo(
    () => new Set(keyboard.flat().map((k) => k.key).filter((k) => k.length === 1)),
    [keyboard],
  );

  useEffect(() => {
    if (!archive) startGameAction(gameKey).catch(() => {}); // DAU is the live puzzle only
    hasPlayedTodayAction(gameKey, puzzleNo)
      // Only downgrade an untouched board — never yank a game already in progress.
      .then((played) => { if (played) setStatus((s) => (s === "playing" ? "done" : s)); })
      .catch(() => {});
  }, [gameKey, puzzleNo, archive]);

  useEffect(() => {
    loadGuessCheck(gameKey as GameKey).then((check) => { guessCheck.current = check; }).catch(() => {});
  }, [gameKey]);

  const tileClass = (t: Tile | "empty" | "filled"): string => {
    switch (t) {
      case "correct":
        return theme.correct;
      case "present":
        return theme.present;
      case "absent":
        return theme.absent;
      case "filled":
        return theme.filled;
      default:
        return theme.empty;
    }
  };
  const keyClass = (state: Tile | undefined): string =>
    state === "correct" ? theme.keyCorrect : state === "present" ? theme.keyPresent : state === "absent" ? theme.keyAbsent : theme.keyIdle;

  const finish = useCallback(
    async (allGuesses: string[], won: boolean, revealed: Promise<void>) => {
      setBusy(true);
      if (won) {
        // Celebrate once the last tile has turned, not after the score has saved.
        void revealed.then(() => {
          setShowConfetti(true);
          setTimeout(() => setShowConfetti(false), 4000);
        });
      }
      try {
        const r = await submitResultAction(gameKey, allGuesses, puzzleNo);
        await revealed;
        setResult({ score: r.score, guessesUsed: r.guessesUsed });
        setStatus(won ? "won" : "lost");
      } catch {
        setError("Could not save your game. Try again.");
      } finally {
        setBusy(false);
      }
    },
    [gameKey, puzzleNo],
  );

  const submitGuess = useCallback(async () => {
    if (busy || status !== "playing" || current.length !== length) return;
    if (guessCheck.current && !guessCheck.current(current)) {
      setError("Not a valid guess");
      setShakeKey((k) => k + 1);
      return;
    }
    const flipStart = performance.now();
    setBusy(true);
    setFlipping(true);
    setShakeKey(0);
    setError(null);
    try {
      const { valid, result: graded } = await checkGuessAction(gameKey, current, rows.length, puzzleNo);
      if (!valid || !graded) {
        setError("Not a valid guess");
        setShakeKey((k) => k + 1);
        setBusy(false);
        return;
      }
      const chars = current.split("");
      const wait = Math.max(0, HALF_FLIP - (performance.now() - flipStart) / 1000);
      const revealed = new Promise<void>((done) => setTimeout(done, (wait + (length - 1) * FLIP_STAGGER + HALF_FLIP) * 1000));
      const nextRows = [...rows, { chars, result: graded, wait }];
      setRows(nextRows);
      setFlipping(false);
      if (graded.kind === "tiles") {
        const tiles = graded.tiles;
        // The keyboard would give the tiles away, so it changes after they have turned.
        void revealed.then(() =>
          setKeyState((prev) => {
            const next = { ...prev };
            chars.forEach((c, i) => {
              const t = tiles[i];
              if (!next[c] || RANK[t] > RANK[next[c]]) next[c] = t;
            });
            return next;
          }),
        );
      }
      setCurrent("");
      const allGuesses = nextRows.map((r) => r.chars.join(""));
      if (graded.solved) await finish(allGuesses, true, revealed);
      else if (nextRows.length >= maxGuesses) await finish(allGuesses, false, revealed);
    } catch {
      setError("Something went wrong. Try again.");
    } finally {
      setFlipping(false);
      setBusy(false);
    }
  }, [busy, status, current, rows, finish, gameKey, length, maxGuesses, puzzleNo]);

  const onKey = useCallback(
    (k: string) => {
      if (status !== "playing" || busy) return;
      setError(null);
      if (k === "ENTER") return void submitGuess();
      if (k === "DEL") return setCurrent((c) => c.slice(0, -1));
      if (inputChars.has(k)) setCurrent((c) => (c.length < length ? c + k : c));
    },
    [status, busy, submitGuess, inputChars, length],
  );

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "Enter") onKey("ENTER");
      else if (e.key === "Backspace") onKey("DEL");
      else {
        const up = e.key.length === 1 ? e.key.toUpperCase() : e.key;
        if (inputChars.has(up)) onKey(up);
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onKey, inputChars]);

  const gameOver = status === "won" || status === "lost";
  const solvedRow = status === "won" ? rows.length - 1 : -1;

  return (
    <div className="mx-auto max-w-2xl">
      {showConfetti && <WinBurst />}
      <div className="mb-5 flex items-center justify-between">
        <h1 className="font-heading text-xl font-bold text-brand">{name}</h1>
        <Link
          href={`/games/${slug}/leaderboard/individual/daily`}
          className="flex items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline"
        >
          <Trophy className="h-4 w-4" /> Leaderboard
        </Link>
      </div>

      {status === "loading" ? (
        <BoardSkeleton rows={maxGuesses} cols={length} />
      ) : status === "done" && !gameOver ? (
        <div className="rounded-[5px] border border-gray-200 bg-white p-8 text-center" style={{ animation: "fade-in-up 0.4s ease" }}>
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-[5px] bg-emerald-50">
            <Trophy className="h-7 w-7 text-emerald-500" />
          </div>
          <p className="text-lg font-bold text-gray-900">
            {archive ? "You've already played this puzzle" : "You've already played today"}
          </p>
          <p className="mt-1 text-[14px] text-gray-500">
            {archive ? "Pick another from the archive." : "A new puzzle unlocks tomorrow. See how you did:"}
          </p>
          <Link href={resultHref} className="mt-4 inline-block rounded-[4px] bg-brand px-5 py-2.5 text-sm font-semibold text-white transition-transform hover:scale-105">
            {archive ? "Back to archive" : "View your result"}
          </Link>
        </div>
      ) : (
        <>
          <div className="mx-auto grid w-fit gap-1.5" role="grid" aria-label={`${name} guesses`}>
            {Array.from({ length: maxGuesses }).map((_, r) => {
              const graded = rows[r];
              const isActive = r === rows.length && !gameOver;
              const shake = isActive && shakeKey > 0;
              const flips = graded ? graded.result.kind === "tiles" : isActive && flipping;
              const isCount = graded && graded.result.kind === "count";
              return (
                <div key={shake ? `${r}-shake-${shakeKey}` : r} role="row" className={`flex items-center gap-1.5 ${shake ? "alfazy-shake" : ""}`}>
                  {Array.from({ length }).map((_, c) => {
                    const ch = graded ? graded.chars[c] : r === rows.length ? current[c] ?? "" : "";
                    const tileState: Tile | "empty" | "filled" =
                      graded && graded.result.kind === "tiles" ? graded.result.tiles[c] : ch ? "filled" : "empty";
                    const start = c * FLIP_STAGGER;
                    const flipOut = `alfazy-flip-out ${HALF_FLIP}s linear ${start}s both`;
                    const animation =
                      r === solvedRow
                        ? `alfazy-bounce 0.55s ease ${c * 0.08}s`
                        : flips
                          ? graded
                            ? `${flipOut}, alfazy-flip-in ${HALF_FLIP}s ease-out ${graded.wait + start}s forwards`
                            : flipOut
                          : undefined;
                    const label =
                      graded && graded.result.kind === "tiles" ? `${ch}, ${tileLabels[graded.result.tiles[c]]}` : ch ? ch : "empty";
                    return (
                      <div
                        key={graded || flips ? c : `${c}-${ch}`}
                        role="gridcell"
                        aria-label={label}
                        className={`flex h-14 w-14 items-center justify-center rounded-[3px] border-2 text-2xl font-bold uppercase transition-colors ${tileClass(tileState)} ${!graded && !flips && ch ? "alfazy-pop" : ""}`}
                        // The colour switches in one step, exactly when the tile is edge-on.
                        style={graded ? { animation, transitionDuration: "0s", transitionDelay: `${graded.wait + start}s` } : { animation }}
                      >
                        {ch}
                      </div>
                    );
                  })}
                  {isCount && graded.result.kind === "count" && (
                    <div className="ml-2 flex items-center gap-2 text-[15px] font-bold" aria-label={`${graded.result.hits} hits, ${graded.result.blows} blows`}>
                      <span className="flex items-center gap-1 text-emerald-600">
                        <Target className="h-4 w-4" /> {graded.result.hits}
                      </span>
                      <span className="flex items-center gap-1 text-amber-500">
                        <Wind className="h-4 w-4" /> {graded.result.blows}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {render === "count" && !gameOver && (
            <p className="mt-3 text-center text-[12px] text-gray-500">
              <Target className="mr-1 inline h-3.5 w-3.5 text-emerald-600" /> right digit &amp; spot ·{" "}
              <Wind className="mr-1 inline h-3.5 w-3.5 text-amber-500" /> right digit, wrong spot
            </p>
          )}

          {error && (
            <p className="mt-3 text-center text-[13px] font-semibold text-rose-600" role="alert">
              {error}
            </p>
          )}

          {gameOver && result && (
            <div className={`mt-5 rounded-[5px] p-5 text-center ${status === "won" ? "bg-emerald-50" : "bg-gray-50"}`} style={{ animation: "fade-in-up 0.5s ease 0.3s both" }}>
              <p className="text-lg font-bold text-gray-900">
                {status === "won" ? `Solved in ${result.guessesUsed}/${maxGuesses}! 🎉` : "Better luck tomorrow"}
              </p>
              <p className="mt-1 text-[14px] text-gray-600">
                You scored <span className="font-bold">{result.score}</span> points.
              </p>
              <div className="mx-auto mt-4 max-w-xs">
                <ShareResult
                  gameKey={gameKey}
                  text={buildShareText({
                    name,
                    puzzleNo: puzzleNo ?? 0,
                    solved: status === "won",
                    guesses: status === "won" ? result.guessesUsed : null,
                    maxGuesses,
                    score: result.score,
                    url: shortUrl,
                    grid: shareResults(rows.map((r) => r.result)),
                  })}
                  url={shortUrl}
                  className="bg-brand text-white hover:bg-brand-700"
                  image={{
                    gameName: name,
                    puzzleNo: puzzleNo ?? 0,
                    solved: status === "won",
                    guesses: status === "won" ? result.guessesUsed : null,
                    maxGuesses,
                    cols: length,
                    results: rows.map((r) => r.result),
                    palette: getPalette(gameKey as GameKey),
                    accent: getAccentHex(gameKey as GameKey),
                    hashtag: gameHashtag(name),
                    url: shortUrl,
                    name: poster.name,
                    batchLabel: poster.batchLabel,
                    avatarUrl: poster.avatarUrl,
                    verified: poster.verified,
                    membershipStatus: poster.membershipStatus,
                  }}
                />
                <Link href={resultHref} className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline">
                  <Trophy className="h-4 w-4" /> {archive ? "Back to archive" : "See full results"}
                </Link>
              </div>
            </div>
          )}

          {!gameOver && (
            <div className="mt-6 flex flex-col items-center gap-1.5">
              {keyboard.map((row, i) => (
                <div key={i} className="flex gap-1.5">
                  {row.map((k) => (
                    <button
                      key={k.key}
                      onClick={() => onKey(k.key)}
                      disabled={busy}
                      aria-label={k.key === "DEL" ? "Delete" : k.key === "ENTER" ? "Enter" : k.label ?? k.key}
                      className={`flex h-12 items-center justify-center rounded-[3px] text-[13px] font-bold uppercase transition-all disabled:opacity-60 ${k.wide ? "w-14 px-2" : "w-9"} ${keyClass(keyState[k.key])}`}
                    >
                      {k.key === "DEL" ? <Delete className="h-4 w-4" /> : k.key === "ENTER" ? <CornerDownLeft className="h-4 w-4" /> : k.label ?? k.key}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function BoardSkeleton({ rows, cols }: { rows: number; cols: number }) {
  return (
    <div className="animate-pulse">
      <div className="mx-auto grid w-fit gap-1.5">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="flex gap-1.5">
            {Array.from({ length: cols }).map((_, c) => (
              <div key={c} className="h-14 w-14 rounded-[3px] bg-gray-100" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
