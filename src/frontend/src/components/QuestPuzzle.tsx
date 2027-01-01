import { type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  type PMove,
  type PPos,
  blackReply,
  isMate,
  keepsMate,
  legalMoves,
  parsePos,
  play,
} from "../lib/quest/puzzle-chess";

const GLYPH = ["", "♟", "♞", "♝", "♜", "♛", "♚"];

/**
 * A mate puzzle drawn over the level map: the board covers the middle of the map and a strip of the
 * map shows all round it. White moves; the opponent's replies are played by the game.
 * Any move that does not keep the forced mate fails at once.
 */
export function QuestPuzzle({
  fen,
  mateIn,
  host,
  onSolved,
  onFailed,
}: {
  fen: string;
  mateIn: number;
  /** The element that holds the map picture; the board is placed over it. */
  host: HTMLElement | null;
  onSolved: () => void;
  onFailed: () => void;
}) {
  const [pos, setPos] = useState<PPos>(() => parsePos(fen));
  const [left, setLeft] = useState(mateIn);
  const [sel, setSel] = useState<number | null>(null);
  /** The square the player has picked as the destination, waiting for the confirming third tap. */
  const [dest, setDest] = useState<number | null>(null);
  const [last, setLast] = useState<PMove | null>(null);
  const [state, setState] = useState<"play" | "wait" | "solved" | "failed">("play");
  const timers = useRef<number[]>([]);
  const done = useRef({ onSolved, onFailed });
  done.current = { onSolved, onFailed };

  useEffect(
    () => () => {
      for (const t of timers.current) window.clearTimeout(t);
    },
    [],
  );

  const later = (ms: number, f: () => void) => {
    timers.current.push(window.setTimeout(f, ms));
  };

  const legal = state === "play" ? legalMoves(pos) : [];
  const targets = sel === null ? [] : legal.filter((m) => m.from === sel);

  const tap = (sq: number) => {
    if (state !== "play") return;
    const c = pos.b[sq];
    const move = targets.find((m) => m.to === sq && (m.promo === 0 || m.promo === 5));
    // Three taps: the piece, then where it goes, then the same square again to confirm.
    if (move && dest !== sq) {
      setDest(sq);
      return;
    }
    if (move) {
      setDest(null);
      const q = play(pos, move);
      const ok = keepsMate(pos, move, left);
      setPos(q);
      setLast(move);
      setSel(null);
      if (!ok) {
        setState("failed");
        later(1400, () => done.current.onFailed());
        return;
      }
      if (isMate(q)) {
        setState("solved");
        later(1300, () => done.current.onSolved());
        return;
      }
      setState("wait");
      later(700, () => {
        const r = blackReply(q, left - 1);
        if (!r) return;
        setPos(play(q, r));
        setLast(r);
        setLeft(left - 1);
        setState("play");
      });
      return;
    }
    setDest(null);
    setSel(c > 0 && legal.some((m) => m.from === sq && sq !== sel) ? sq : null);
  };

  const cells: ReactNode[] = [];
  for (let sq = 0; sq < 64; sq++) {
    const c = pos.b[sq];
    const dark = ((sq >> 3) + (sq & 7)) % 2 === 1;
    const isTarget = targets.some((m) => m.to === sq);
    const hot = last && (last.from === sq || last.to === sq);
    cells.push(
      <button
        type="button"
        key={sq}
        onClick={() => tap(sq)}
        aria-label={`square ${"abcdefgh"[sq & 7]}${8 - (sq >> 3)}`}
        data-ocid={`quest.puzzle.square.${sq + 1}`}
        className="relative flex items-center justify-center p-0"
        style={{
          background: dark ? "rgba(140,104,72,0.96)" : "rgba(232,212,176,0.96)",
          outline: dest === sq ? "3px solid #2ea043" : sel === sq ? "3px solid #e7b416" : undefined,
          outlineOffset: -3,
          boxShadow: hot ? "inset 0 0 0 100px rgba(231,180,22,0.32)" : undefined,
        }}
      >
        {c !== 0 && (
          <span
            className="select-none leading-none"
            style={{
              fontSize: "min(7vw, 40px)",
              color: c > 0 ? "#fff8e8" : "#1a1410",
              textShadow: c > 0 ? "0 0 2px #000,0 0 2px #000,1px 1px 0 #000" : "0 0 1px #fff8",
            }}
          >
            {GLYPH[Math.abs(c)]}
          </span>
        )}
        {isTarget && (
          <span
            className="absolute rounded-full"
            style={{ width: "32%", height: "32%", background: c !== 0 ? "rgba(200,40,30,0.7)" : "rgba(20,90,40,0.65)" }}
          />
        )}
      </button>,
    );
  }

  const board = (
    <div
      className="absolute grid grid-cols-8 grid-rows-8 overflow-hidden rounded-sm"
      style={{ inset: "13%", border: "3px solid #2a1c10", boxShadow: "0 0 0 2px #e7b416, 0 6px 22px rgba(0,0,0,0.55)" }}
      data-ocid="quest.puzzle"
      data-state={state}
    >
      {cells}
      {state === "solved" && (
        <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 bg-black/70 py-2 text-center text-lg font-semibold text-emerald-300">
          Checkmate!
        </div>
      )}
      {state === "failed" && (
        <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 bg-black/70 py-2 text-center text-lg font-semibold text-red-300">
          That is not the way.
        </div>
      )}
    </div>
  );
  return host ? createPortal(board, host) : board;
}
