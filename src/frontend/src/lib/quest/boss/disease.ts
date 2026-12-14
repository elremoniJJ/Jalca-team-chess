/**
 * The five Hex disease spells for Quest chess, a browser copy of the backend
 * rules (backend/lib/disease.mo). A disease is a mark on one piece: after its
 * owner has made 3 moves the piece dies. Be Hoaitoo's carrier also infects the
 * eight pieces around it when it dies (kings excepted); those die 3 moves
 * later without spreading.
 */
import { type Board, type Color, type Game, type Move, type PT, inCheck, other } from "./chess";

export interface Diseased {
  square: number;
  turnsLeft: number;
  /** True for the Be Hoaitoo carrier. */
  spreads: boolean;
}

export const START_TURNS = 3;

export const DISEASE_SPELLS = ["Be Ben", "Rat Ben", "Be Neyum Ben", "Rat Neyum Ben", "Be Hoaitoo"];

export function isDiseaseSpell(name: string): boolean {
  return DISEASE_SPELLS.includes(name);
}

function canTarget(name: string, t: PT): boolean {
  if (t === "King") return false;
  if (name === "Be Hoaitoo") return true;
  if (t === "Pawn") return name === "Be Ben";
  if (t === "Knight" || t === "Bishop" || t === "Paladin") return name === "Rat Ben";
  if (t === "Rook") return name === "Be Neyum Ben";
  if (t === "Queen") return name === "Rat Neyum Ben";
  return false;
}

const isDiseased = (items: Diseased[], sq: number) => items.some((d) => d.square === sq);

/** Squares of the enemy pieces this spell could infect right now. */
export function hexTargets(board: Board, items: Diseased[], caster: Color, name: string): number[] {
  const foe = other(caster);
  const out: number[] = [];
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (p && p.c === foe && canTarget(name, p.t) && !isDiseased(items, i)) out.push(i);
  }
  return out;
}

/** Infect one random eligible enemy piece. */
export function infect(
  board: Board,
  items: Diseased[],
  caster: Color,
  name: string,
  rnd: () => number,
): { items: Diseased[]; square: number | null } {
  const list = hexTargets(board, items, caster, name);
  if (list.length === 0) return { items, square: null };
  const sq = list[Math.floor(rnd() * list.length) % list.length];
  return {
    items: [...items, { square: sq, turnsLeft: START_TURNS, spreads: name === "Be Hoaitoo" }],
    square: sq,
  };
}

export interface MoveOutcome {
  board: Board;
  items: Diseased[];
  died: number[];
  /** A death left the mover's own king in check: the opponent wins. */
  moverKingExposed: boolean;
}

/** The en-passant victim and castled rook of a move, read from the game before it. */
export function moveExtras(
  before: Game,
  m: Move,
): { epSquare: number | null; rook: [number, number] | null } {
  const p = before.board[m.from];
  let epSquare: number | null = null;
  let rook: [number, number] | null = null;
  if (
    p &&
    p.t === "Pawn" &&
    m.to === before.ep &&
    !before.board[m.to] &&
    (m.from & 7) !== (m.to & 7)
  ) {
    epSquare = m.to + (p.c === "White" ? -8 : 8);
  }
  if (p && p.t === "King" && Math.abs((m.to & 7) - (m.from & 7)) === 2) {
    const home = p.c === "White" ? 0 : 56;
    rook = m.to === home + 6 ? [home + 7, home + 5] : [home, home + 3];
  }
  return { epSquare, rook };
}

/**
 * Follow the pieces after `m` (already played on `boardAfter`), count one move
 * for every diseased piece of the mover, and let the ones that reach zero die.
 */
export function afterMove(
  boardAfter: Board,
  itemsIn: Diseased[],
  mover: Color,
  m: Move,
  extras: { epSquare: number | null; rook: [number, number] | null },
): MoveOutcome {
  if (itemsIn.length === 0) {
    return { board: boardAfter, items: [], died: [], moverKingExposed: false };
  }
  let items: Diseased[] = [];
  for (const d of itemsIn) {
    let sq = d.square;
    let gone = false;
    if (sq === m.to) gone = true; // captured on the target square
    if (extras.epSquare !== null && sq === extras.epSquare) gone = true;
    if (sq === m.from) {
      sq = m.to;
      gone = false;
    }
    if (extras.rook && d.square === extras.rook[0]) {
      sq = extras.rook[1];
      gone = false;
    }
    if (!gone) items.push({ ...d, square: sq });
  }
  items = items.filter((d) => boardAfter[d.square] !== null);
  items = items.map((d) => {
    const p = boardAfter[d.square];
    return p && p.c === mover && d.turnsLeft > 0 ? { ...d, turnsLeft: d.turnsLeft - 1 } : d;
  });
  const dying = items.filter((d) => d.turnsLeft === 0);
  if (dying.length === 0) {
    return { board: boardAfter, items, died: [], moverKingExposed: false };
  }
  const dyingSquares = dying.map((d) => d.square);
  const alive = items.filter((d) => d.turnsLeft > 0);
  for (const d of dying) {
    if (!d.spreads) continue;
    const f = d.square & 7;
    const r = d.square >> 3;
    for (let dr = -1; dr <= 1; dr++) {
      for (let df = -1; df <= 1; df++) {
        if (dr === 0 && df === 0) continue;
        const nf = f + df;
        const nr = r + dr;
        if (nf < 0 || nf > 7 || nr < 0 || nr > 7) continue;
        const sq = nr * 8 + nf;
        const p = boardAfter[sq];
        if (p && p.t !== "King" && !dyingSquares.includes(sq) && !isDiseased(alive, sq)) {
          alive.push({ square: sq, turnsLeft: START_TURNS, spreads: false });
        }
      }
    }
  }
  const board = boardAfter.slice();
  for (const sq of dyingSquares) board[sq] = null;
  return { board, items: alive, died: dyingSquares, moverKingExposed: inCheck(board, mover) };
}

/** Pieces blown or thrown to new squares by a wind spell take their disease with them. */
export function remapDiseased(items: Diseased[], moves: [number, number][]): Diseased[] {
  let cur = items;
  for (const [from, to] of moves) {
    cur = cur.map((d) => (d.square === from ? { ...d, square: to } : d));
  }
  return cur;
}
