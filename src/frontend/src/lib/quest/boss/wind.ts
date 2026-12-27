/**
 * The eight Hex wind spells, for Quest mode. They mirror the backend rules
 * (backend/lib/wind.mo): pieces slide sideways (winds), shuffle one square
 * (Luc Swhy) or hop far (Vet Dolin Sao Moc). No piece is ever blown onto
 * another one, and no move may leave a king in check that was not already.
 */
import { type Board, type Color, inCheck } from "./chess";

export type WindKind = "wind" | "tornado" | "redspot";

export interface WindSpec {
  kind: WindKind;
  /** Winds only: blown right to left (in the caster's view)? */
  fromRight: boolean;
  /** Winds only: rank (1..8, counted from White) -> furthest squares blown. */
  rows: Record<number, number>;
}

const ONE = { 4: 1, 5: 1 };
const TWO = { 3: 1, 4: 2, 5: 2, 6: 1 };
const THREE = { 2: 1, 3: 2, 4: 3, 5: 3, 6: 2, 7: 1 };

export const WIND_SPELLS: Record<string, WindSpec> = {
  "Zotu Benfy": { kind: "wind", fromRight: true, rows: ONE },
  "Zoto Benchai": { kind: "wind", fromRight: false, rows: ONE },
  "Zomantu Benfy": { kind: "wind", fromRight: true, rows: TWO },
  "Zomantu Benchai": { kind: "wind", fromRight: false, rows: TWO },
  "Conbaotu Benfy": { kind: "wind", fromRight: true, rows: THREE },
  "Conbaotu Benchai": { kind: "wind", fromRight: false, rows: THREE },
  // The Crab-man's wave: it rolls in from the sea (the caster's right) over the board's near ranks.
  "Tidal wave": { kind: "wind", fromRight: true, rows: { 2: 1, 3: 2, 4: 3, 5: 3, 6: 2 } },
  "Luc Swhy": { kind: "tornado", fromRight: false, rows: {} },
  "Vet Dolin Sao Moc": { kind: "redspot", fromRight: false, rows: {} },
};

export const isWindSpell = (name: string): boolean => name in WIND_SPELLS;

export interface WindResult {
  board: Board;
  /** The squares pieces landed on. Empty when nothing moved. */
  moved: number[];
  /** Each move as [from, to], in the order they happened. */
  moves: [number, number][];
}

/** File direction of a wind for this caster: -1 towards the a-file, +1 towards the h-file. */
export function windFileDir(spec: WindSpec, caster: Color): number {
  const rightToLeftWhite = spec.fromRight ? -1 : 1;
  return caster === "White" ? rightToLeftWhite : -rightToLeftWhite;
}

function makeBad(board: Board): (b: Board) => boolean {
  const w0 = inCheck(board, "White");
  const b0 = inCheck(board, "Black");
  return (b) => (!w0 && inCheck(b, "White")) || (!b0 && inCheck(b, "Black"));
}

function centreOrder(board: Board): number[] {
  const out: number[] = [];
  board.forEach((p, sq) => {
    if (p) out.push(sq);
  });
  const d = (sq: number) => (sq % 8 - 3.5) ** 2 + (Math.floor(sq / 8) - 3.5) ** 2;
  return out.sort((a, b) => d(a) - d(b) || a - b);
}

function blow(board: Board, spec: WindSpec, caster: Color): WindResult {
  const bad = makeBad(board);
  let b = board.slice();
  const moved: number[] = [];
  const moves: [number, number][] = [];
  const dir = windFileDir(spec, caster);
  const files = dir < 0 ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  for (const rank of Object.keys(spec.rows).map(Number)) {
    const max = spec.rows[rank];
    const base = (rank - 1) * 8;
    for (const f of files) {
      const p = b[base + f];
      if (!p) continue;
      let far = 0;
      for (let k = 1; k <= max; k++) {
        const nf = f + dir * k;
        if (nf < 0 || nf > 7 || b[base + nf]) break;
        far = k;
      }
      for (let k = far; k >= 1; k--) {
        const trial = b.slice();
        trial[base + f + dir * k] = p;
        trial[base + f] = null;
        if (!bad(trial)) {
          b = trial;
          moved.push(base + f + dir * k);
          moves.push([base + f, base + f + dir * k]);
          break;
        }
      }
    }
  }
  return { board: b, moved, moves };
}

/** Would a pawn standing on this square be on a back rank? */
const backRank = (sq: number) => Math.floor(sq / 8) === 0 || Math.floor(sq / 8) === 7;

const D4: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const D8: [number, number][] = [...D4, [1, 1], [1, -1], [-1, 1], [-1, -1]];

function shuffleAll(board: Board, rnd: () => number, hop: boolean): WindResult {
  const bad = makeBad(board);
  let b = board.slice();
  const moved: number[] = [];
  const moves: [number, number][] = [];
  for (const sq of centreOrder(board)) {
    const p = b[sq];
    if (!p) continue;
    const f = sq % 8;
    const r = Math.floor(sq / 8);
    const tries = hop ? 60 : 4;
    const dirs = hop ? D8 : D4.slice().sort(() => rnd() - 0.5);
    for (let i = 0; i < tries; i++) {
      const [df, dr] = hop ? D8[Math.floor(rnd() * 8) % 8] : dirs[i];
      const n = hop ? 1 + (Math.floor(rnd() * 8) % 8) : 1;
      const nf = f + df * n;
      const nr = r + dr * n;
      if (nf < 0 || nf > 7 || nr < 0 || nr > 7) continue;
      const to = nr * 8 + nf;
      if (b[to]) continue;
      if (p.t === "Pawn" && backRank(to)) continue;
      const trial = b.slice();
      trial[to] = p;
      trial[sq] = null;
      if (bad(trial)) continue;
      b = trial;
      moved.push(to);
      moves.push([sq, to]);
      break;
    }
  }
  return { board: b, moved, moves };
}

/** Cast a wind spell. Randomness only matters for Luc Swhy and Vet Dolin Sao Moc. */
export function castWind(name: string, board: Board, caster: Color, rnd: () => number): WindResult {
  const spec = WIND_SPELLS[name];
  if (!spec) return { board, moved: [], moves: [] };
  if (spec.kind === "wind") return blow(board, spec, caster);
  return shuffleAll(board, rnd, spec.kind === "redspot");
}
