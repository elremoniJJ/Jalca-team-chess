/**
 * A small chess engine for the Quest talk puzzles: legal moves, checkmate and a forced-mate solver.
 * White always moves first. No castling, no en passant (the puzzles never need them).
 * Squares are 0..63 with 0 = a8 and 63 = h1 (so row = sq >> 3 from the top, file = sq & 7).
 */
export type PieceCode = number; // + white, - black: 1 pawn, 2 knight, 3 bishop, 4 rook, 5 queen, 6 king, 0 empty

export interface PMove {
  from: number;
  to: number;
  /** Promotion piece type (2..5) or 0. */
  promo: number;
}

export interface PPos {
  b: PieceCode[];
  /** 1 = white to move, -1 = black to move. */
  turn: 1 | -1;
}

const LETTER: Record<string, number> = { p: 1, n: 2, b: 3, r: 4, q: 5, k: 6 };
const NAME = " pnbrqk";

/** "8/8/5k2/8/8/8/6Q1/7K w" style: piece placement then w or b. */
export function parsePos(fen: string): PPos {
  const [place, side] = fen.trim().split(/\s+/);
  const b: PieceCode[] = [];
  for (const ch of place) {
    if (ch === "/") continue;
    if (ch >= "1" && ch <= "8") {
      for (let i = 0; i < Number(ch); i++) b.push(0);
    } else {
      const t = LETTER[ch.toLowerCase()];
      b.push(ch === ch.toUpperCase() ? t : -t);
    }
  }
  if (b.length !== 64) throw new Error(`Bad position: ${fen}`);
  return { b, turn: side === "b" ? -1 : 1 };
}

export function posToFen(p: PPos): string {
  let out = "";
  for (let r = 0; r < 8; r++) {
    let gap = 0;
    for (let f = 0; f < 8; f++) {
      const c = p.b[r * 8 + f];
      if (c === 0) gap++;
      else {
        if (gap) out += gap;
        gap = 0;
        const l = NAME[Math.abs(c)];
        out += c > 0 ? l.toUpperCase() : l;
      }
    }
    if (gap) out += gap;
    if (r < 7) out += "/";
  }
  return `${out} ${p.turn === 1 ? "w" : "b"}`;
}

const KN = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1],
];
const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];

/** Is `sq` attacked by a piece of colour `by` (1 white, -1 black)? */
export function attacked(b: PieceCode[], sq: number, by: 1 | -1): boolean {
  const r = sq >> 3;
  const f = sq & 7;
  // pawns: a white pawn attacks up the board (towards row 0)
  const pr = r + (by === 1 ? 1 : -1);
  if (pr >= 0 && pr < 8) {
    for (const df of [-1, 1]) {
      const pf = f + df;
      if (pf >= 0 && pf < 8 && b[pr * 8 + pf] === by * 1) return true;
    }
  }
  for (const [dr, df] of KN) {
    const rr = r + dr;
    const ff = f + df;
    if (rr >= 0 && rr < 8 && ff >= 0 && ff < 8 && b[rr * 8 + ff] === by * 2) return true;
  }
  for (let dr = -1; dr <= 1; dr++) {
    for (let df = -1; df <= 1; df++) {
      if (!dr && !df) continue;
      const rr = r + dr;
      const ff = f + df;
      if (rr >= 0 && rr < 8 && ff >= 0 && ff < 8 && b[rr * 8 + ff] === by * 6) return true;
    }
  }
  const ray = (dirs: number[][], a: number, c: number) => {
    for (const [dr, df] of dirs) {
      let rr = r + dr;
      let ff = f + df;
      while (rr >= 0 && rr < 8 && ff >= 0 && ff < 8) {
        const p = b[rr * 8 + ff];
        if (p !== 0) {
          if (p === by * a || p === by * c) return true;
          break;
        }
        rr += dr;
        ff += df;
      }
    }
    return false;
  };
  return ray(DIAG, 3, 5) || ray(ORTH, 4, 5);
}

export function kingSquare(b: PieceCode[], side: 1 | -1): number {
  return b.indexOf(side * 6);
}

export function inCheck(p: PPos, side: 1 | -1 = p.turn): boolean {
  const k = kingSquare(p.b, side);
  return k >= 0 && attacked(p.b, k, (side * -1) as 1 | -1);
}

function pseudo(p: PPos): PMove[] {
  const { b, turn } = p;
  const out: PMove[] = [];
  const add = (from: number, to: number, promo = 0) => out.push({ from, to, promo });
  for (let sq = 0; sq < 64; sq++) {
    const c = b[sq];
    if (c === 0 || Math.sign(c) !== turn) continue;
    const t = Math.abs(c);
    const r = sq >> 3;
    const f = sq & 7;
    if (t === 1) {
      const dr = turn === 1 ? -1 : 1;
      const rr = r + dr;
      const last = turn === 1 ? 0 : 7;
      const start = turn === 1 ? 6 : 1;
      if (rr >= 0 && rr < 8) {
        const push = (to: number) => {
          if (rr === last) for (const pr of [5, 4, 3, 2]) add(sq, to, pr);
          else add(sq, to);
        };
        if (b[rr * 8 + f] === 0) {
          push(rr * 8 + f);
          if (r === start && b[(rr + dr) * 8 + f] === 0) add(sq, (rr + dr) * 8 + f);
        }
        for (const df of [-1, 1]) {
          const ff = f + df;
          if (ff >= 0 && ff < 8 && Math.sign(b[rr * 8 + ff]) === -turn) push(rr * 8 + ff);
        }
      }
    } else if (t === 2 || t === 6) {
      const steps = t === 2 ? KN : [...DIAG, ...ORTH];
      for (const [dr, df] of steps) {
        const rr = r + dr;
        const ff = f + df;
        if (rr < 0 || rr > 7 || ff < 0 || ff > 7) continue;
        if (Math.sign(b[rr * 8 + ff]) !== turn) add(sq, rr * 8 + ff);
      }
    } else {
      const dirs = t === 3 ? DIAG : t === 4 ? ORTH : [...DIAG, ...ORTH];
      for (const [dr, df] of dirs) {
        let rr = r + dr;
        let ff = f + df;
        while (rr >= 0 && rr < 8 && ff >= 0 && ff < 8) {
          const q = b[rr * 8 + ff];
          if (Math.sign(q) === turn) break;
          add(sq, rr * 8 + ff);
          if (q !== 0) break;
          rr += dr;
          ff += df;
        }
      }
    }
  }
  return out;
}

export function play(p: PPos, m: PMove): PPos {
  const b = p.b.slice();
  const c = b[m.from];
  b[m.from] = 0;
  b[m.to] = m.promo ? Math.sign(c) * m.promo : c;
  return { b, turn: (p.turn * -1) as 1 | -1 };
}

export function legalMoves(p: PPos): PMove[] {
  const out: PMove[] = [];
  for (const m of pseudo(p)) {
    const n = play(p, m);
    if (!inCheck(n, p.turn)) out.push(m);
  }
  return out;
}

export function isMate(p: PPos): boolean {
  return inCheck(p) && legalMoves(p).length === 0;
}

/** Can white (to move) force checkmate within `n` of its own moves, whatever black replies? */
export function canMate(p: PPos, n: number): boolean {
  for (const m of legalMoves(p)) {
    if (keepsMate(p, m, n)) return true;
  }
  return false;
}

/** After white plays `m`, is mate still forced within `n` white moves counting this one? */
export function keepsMate(p: PPos, m: PMove, n: number): boolean {
  const q = play(p, m);
  const replies = legalMoves(q);
  if (replies.length === 0) return inCheck(q);
  if (n <= 1) return false;
  for (const r of replies) {
    if (!canMate(play(q, r), n - 1)) return false;
  }
  return true;
}

/** White's moves that keep a forced mate within n. */
export function winningMoves(p: PPos, n: number): PMove[] {
  return legalMoves(p).filter((m) => keepsMate(p, m, n));
}

/** The shortest forced mate white has (1..max), or 0 when none. */
export function mateLength(p: PPos, max = 3): number {
  for (let n = 1; n <= max; n++) if (canMate(p, n)) return n;
  return 0;
}

/**
 * Black's best defence after white's move: the reply that delays mate longest (first found on ties); `nLeft` = white moves still to come.
 * `null` when black has no reply (mate).
 */
export function blackReply(afterWhite: PPos, nLeft: number): PMove | null {
  const replies = legalMoves(afterWhite);
  if (replies.length === 0) return null;
  let best = replies[0];
  let bestLen = -1;
  for (const r of replies) {
    const q = play(afterWhite, r);
    let len = 0;
    for (let k = 1; k <= nLeft; k++) {
      if (canMate(q, k)) {
        len = k;
        break;
      }
    }
    if (len === 0) len = 99;
    if (len > bestLen) {
      bestLen = len;
      best = r;
    }
  }
  return best;
}

export const sqName = (sq: number) => `${"abcdefgh"[sq & 7]}${8 - (sq >> 3)}`;
export const sameMove = (a: PMove, b: PMove) => a.from === b.from && a.to === b.to && a.promo === b.promo;
