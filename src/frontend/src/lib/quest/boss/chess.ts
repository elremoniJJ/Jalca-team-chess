/**
 * Boss-fight chess: a small, self-contained rules engine for Quest mode.
 * Pure functions, no DOM and no backend. Squares are 0..63 with 0 = a1,
 * 7 = h1, 56 = a8, 63 = h8. White is the player, Black is the Jalca boss.
 */
export type Color = "White" | "Black";
export type PT = "Pawn" | "Knight" | "Bishop" | "Rook" | "Queen" | "King" | "Paladin";

export interface Pc {
  t: PT;
  c: Color;
  /** True for a piece a spell brought onto the board. */
  summoned?: boolean;
  /** The piece the go-go dancer turned to this side: she dances beside it until it is gone. */
  dancer?: boolean;
}

export type Board = (Pc | null)[];

export interface Castle {
  wk: boolean;
  wq: boolean;
  bk: boolean;
  bq: boolean;
}

export interface Game {
  board: Board;
  turn: Color;
  castle: Castle;
  /** Square a pawn just skipped over, or null. */
  ep: number | null;
  /** Half-moves since a capture or pawn move (fifty-move rule). */
  half: number;
}

export interface Move {
  from: number;
  to: number;
  promo?: PT;
}

export type Status = "playing" | "checkmate" | "stalemate" | "draw";

export const other = (c: Color): Color => (c === "White" ? "Black" : "White");
const rankOf = (sq: number) => sq >> 3;
const fileOf = (sq: number) => sq & 7;

export const PIECE_VALUE: Record<PT, number> = {
  Pawn: 1,
  Knight: 3,
  Bishop: 3,
  Rook: 5,
  Queen: 9,
  King: 0,
  // A Paladin moves as a knight and a bishop together.
  Paladin: 7,
};

export function newGame(): Game {
  const board: Board = new Array(64).fill(null);
  const back: PT[] = [
    "Rook",
    "Knight",
    "Bishop",
    "Queen",
    "King",
    "Bishop",
    "Knight",
    "Rook",
  ];
  for (let f = 0; f < 8; f++) {
    board[f] = { t: back[f], c: "White" };
    board[8 + f] = { t: "Pawn", c: "White" };
    board[48 + f] = { t: "Pawn", c: "Black" };
    board[56 + f] = { t: back[f], c: "Black" };
  }
  return {
    board,
    turn: "White",
    castle: { wk: true, wq: true, bk: true, bq: true },
    ep: null,
    half: 0,
  };
}

const KNIGHT_STEPS: [number, number][] = [
  [1, 2],
  [2, 1],
  [2, -1],
  [1, -2],
  [-1, -2],
  [-2, -1],
  [-2, 1],
  [-1, 2],
];
const KING_STEPS: [number, number][] = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
];
const BISHOP_DIRS: [number, number][] = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
const ROOK_DIRS: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

function inside(r: number, f: number): boolean {
  return r >= 0 && r < 8 && f >= 0 && f < 8;
}

/** Is `sq` attacked by a piece of colour `by`? */
export function attacked(board: Board, sq: number, by: Color): boolean {
  const r = rankOf(sq);
  const f = fileOf(sq);
  // Pawns: a White pawn attacks up, so it sits one rank below the target.
  const pr = by === "White" ? r - 1 : r + 1;
  for (const df of [-1, 1]) {
    if (inside(pr, f + df)) {
      const p = board[pr * 8 + f + df];
      if (p && p.c === by && p.t === "Pawn") return true;
    }
  }
  for (const [dr, df] of KNIGHT_STEPS) {
    if (inside(r + dr, f + df)) {
      const p = board[(r + dr) * 8 + f + df];
      if (p && p.c === by && (p.t === "Knight" || p.t === "Paladin")) return true;
    }
  }
  for (const [dr, df] of KING_STEPS) {
    if (inside(r + dr, f + df)) {
      const p = board[(r + dr) * 8 + f + df];
      if (p && p.c === by && p.t === "King") return true;
    }
  }
  const slide = (dirs: [number, number][], kinds: PT[]) => {
    for (const [dr, df] of dirs) {
      let rr = r + dr;
      let ff = f + df;
      while (inside(rr, ff)) {
        const p = board[rr * 8 + ff];
        if (p) {
          if (p.c === by && kinds.includes(p.t)) return true;
          break;
        }
        rr += dr;
        ff += df;
      }
    }
    return false;
  };
  return slide(BISHOP_DIRS, ["Bishop", "Queen", "Paladin"]) || slide(ROOK_DIRS, ["Rook", "Queen"]);
}

export function kingSquare(board: Board, c: Color): number {
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (p && p.t === "King" && p.c === c) return i;
  }
  return -1;
}

export function inCheck(board: Board, c: Color): boolean {
  const k = kingSquare(board, c);
  return k >= 0 && attacked(board, k, other(c));
}

/** Moves that obey piece movement only (the king may be left in check). */
function pseudoMoves(g: Game, from: number): Move[] {
  const p = g.board[from];
  if (!p) return [];
  const out: Move[] = [];
  const r = rankOf(from);
  const f = fileOf(from);
  const add = (to: number) => out.push({ from, to });
  const free = (rr: number, ff: number) =>
    inside(rr, ff) && g.board[rr * 8 + ff] === null;
  const foe = (rr: number, ff: number) => {
    if (!inside(rr, ff)) return false;
    const q = g.board[rr * 8 + ff];
    return !!q && q.c !== p.c;
  };
  if (p.t === "Pawn") {
    const dir = p.c === "White" ? 1 : -1;
    const start = p.c === "White" ? 1 : 6;
    const last = p.c === "White" ? 7 : 0;
    const push = (to: number) => {
      if (rankOf(to) === last) {
        for (const promo of ["Queen", "Rook", "Bishop", "Knight"] as PT[]) {
          out.push({ from, to, promo });
        }
      } else add(to);
    };
    if (free(r + dir, f)) {
      push((r + dir) * 8 + f);
      if (r === start && free(r + 2 * dir, f)) add((r + 2 * dir) * 8 + f);
    }
    for (const df of [-1, 1]) {
      if (foe(r + dir, f + df)) push((r + dir) * 8 + f + df);
      else if (
        inside(r + dir, f + df) &&
        g.ep !== null &&
        (r + dir) * 8 + f + df === g.ep
      ) {
        add(g.ep);
      }
    }
  } else if (p.t === "Knight") {
    for (const [dr, df] of KNIGHT_STEPS) {
      if (free(r + dr, f + df) || foe(r + dr, f + df)) add((r + dr) * 8 + f + df);
    }
  } else if (p.t === "Paladin") {
    // The knight's jumps and the bishop's diagonal slides.
    for (const [dr, df] of KNIGHT_STEPS) {
      if (free(r + dr, f + df) || foe(r + dr, f + df)) add((r + dr) * 8 + f + df);
    }
    for (const [dr, df] of BISHOP_DIRS) {
      let rr = r + dr;
      let ff = f + df;
      while (inside(rr, ff)) {
        const q = g.board[rr * 8 + ff];
        if (!q) add(rr * 8 + ff);
        else {
          if (q.c !== p.c) add(rr * 8 + ff);
          break;
        }
        rr += dr;
        ff += df;
      }
    }
  } else if (p.t === "King") {
    for (const [dr, df] of KING_STEPS) {
      if (free(r + dr, f + df) || foe(r + dr, f + df)) add((r + dr) * 8 + f + df);
    }
    // Castling: the squares between are empty and not attacked, the king is
    // not in check, and the rook is still on its corner.
    const home = p.c === "White" ? 0 : 56;
    const foeColor = other(p.c);
    if (from === home + 4 && !attacked(g.board, from, foeColor)) {
      const ks = p.c === "White" ? g.castle.wk : g.castle.bk;
      const qs = p.c === "White" ? g.castle.wq : g.castle.bq;
      const rookAt = (sq: number) => {
        const q = g.board[sq];
        return !!q && q.t === "Rook" && q.c === p.c;
      };
      if (
        ks &&
        rookAt(home + 7) &&
        !g.board[home + 5] &&
        !g.board[home + 6] &&
        !attacked(g.board, home + 5, foeColor) &&
        !attacked(g.board, home + 6, foeColor)
      ) {
        add(home + 6);
      }
      if (
        qs &&
        rookAt(home) &&
        !g.board[home + 1] &&
        !g.board[home + 2] &&
        !g.board[home + 3] &&
        !attacked(g.board, home + 2, foeColor) &&
        !attacked(g.board, home + 3, foeColor)
      ) {
        add(home + 2);
      }
    }
  } else {
    const dirs =
      p.t === "Bishop"
        ? BISHOP_DIRS
        : p.t === "Rook"
          ? ROOK_DIRS
          : [...BISHOP_DIRS, ...ROOK_DIRS];
    for (const [dr, df] of dirs) {
      let rr = r + dr;
      let ff = f + df;
      while (inside(rr, ff)) {
        const q = g.board[rr * 8 + ff];
        if (!q) add(rr * 8 + ff);
        else {
          if (q.c !== p.c) add(rr * 8 + ff);
          break;
        }
        rr += dr;
        ff += df;
      }
    }
  }
  return out;
}

/** Play a move (assumed to be pseudo-legal) and return the new game. */
export function applyMove(g: Game, m: Move): Game {
  const board = g.board.slice();
  const p = board[m.from] as Pc;
  const target = board[m.to];
  const castle = { ...g.castle };
  let ep: number | null = null;
  board[m.from] = null;
  // En passant capture removes the pawn behind the target square.
  if (p.t === "Pawn" && m.to === g.ep && !target && fileOf(m.from) !== fileOf(m.to)) {
    board[m.to + (p.c === "White" ? -8 : 8)] = null;
  }
  // Castling also moves the rook.
  if (p.t === "King" && Math.abs(fileOf(m.to) - fileOf(m.from)) === 2) {
    const home = p.c === "White" ? 0 : 56;
    if (m.to === home + 6) {
      board[home + 5] = board[home + 7];
      board[home + 7] = null;
    } else {
      board[home + 3] = board[home];
      board[home] = null;
    }
  }
  board[m.to] = m.promo ? { t: m.promo, c: p.c, summoned: p.summoned, dancer: p.dancer } : p;
  if (p.t === "Pawn" && Math.abs(m.to - m.from) === 16) {
    ep = (m.from + m.to) / 2;
  }
  if (p.t === "King") {
    if (p.c === "White") {
      castle.wk = false;
      castle.wq = false;
    } else {
      castle.bk = false;
      castle.bq = false;
    }
  }
  for (const sq of [m.from, m.to]) {
    if (sq === 0) castle.wq = false;
    if (sq === 7) castle.wk = false;
    if (sq === 56) castle.bq = false;
    if (sq === 63) castle.bk = false;
  }
  return {
    board,
    turn: other(g.turn),
    castle,
    ep,
    half: p.t === "Pawn" || target ? 0 : g.half + 1,
  };
}

/** Every fully legal move for the side to move. */
export function legalMoves(g: Game): Move[] {
  const out: Move[] = [];
  for (let sq = 0; sq < 64; sq++) {
    const p = g.board[sq];
    if (!p || p.c !== g.turn) continue;
    for (const m of pseudoMoves(g, sq)) {
      const next = applyMove(g, m);
      if (!inCheck(next.board, g.turn)) out.push(m);
    }
  }
  return out;
}

export function legalFrom(g: Game, from: number): Move[] {
  return legalMoves(g).filter((m) => m.from === from);
}

/** Not enough pieces left for either side to give mate. */
export function insufficientMaterial(board: Board): boolean {
  const minors: { t: PT; sq: number }[] = [];
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p || p.t === "King") continue;
    if (p.t === "Pawn" || p.t === "Rook" || p.t === "Queen" || p.t === "Paladin") return false;
    minors.push({ t: p.t, sq: i });
  }
  if (minors.length <= 1) return true;
  if (minors.length === 2 && minors.every((m) => m.t === "Bishop")) {
    const colour = (sq: number) => (rankOf(sq) + fileOf(sq)) % 2;
    return colour(minors[0].sq) === colour(minors[1].sq);
  }
  return false;
}

export function statusOf(g: Game): Status {
  if (legalMoves(g).length === 0) {
    return inCheck(g.board, g.turn) ? "checkmate" : "stalemate";
  }
  if (insufficientMaterial(g.board) || g.half >= 100) return "draw";
  return "playing";
}

export function materialOf(board: Board, c: Color): number {
  let n = 0;
  for (const p of board) if (p && p.c === c) n += PIECE_VALUE[p.t];
  return n;
}

export function squareName(sq: number): string {
  return "abcdefgh"[fileOf(sq)] + (rankOf(sq) + 1);
}
