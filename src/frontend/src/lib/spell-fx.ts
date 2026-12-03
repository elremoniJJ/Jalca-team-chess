/**
 * Spell effects: pure helpers that decide WHERE a visual effect plays by
 * comparing the board before and after a poll. Three effects exist:
 *   fire   a piece was removed by a spell (flames burn a ghost of the piece)
 *   light  a piece was summoned or transformed (light grows from the square)
 *   rise   a piece returned from the grave (it climbs out of the soil)
 * Nothing here touches game state; it only reads two boards.
 */

/** The parts of a board piece the effects look at. */
export interface FxPiece {
  pieceType: string;
  color: string;
  summoned: boolean;
  /** Reserved for necromancy: set on a piece that came back from the grave. */
  revived?: boolean;
}

export type FxBoard = ReadonlyArray<FxPiece | null>;

export interface BoardChange<P extends FxPiece = FxPiece> {
  /** Squares that held a piece and are now empty. */
  vanished: Array<{ square: number; piece: P }>;
  /** Squares that were empty and now hold a piece. */
  appeared: number[];
  /** Squares whose piece is now a different piece. */
  changed: number[];
}

function samePiece(a: FxPiece, b: FxPiece): boolean {
  return (
    a.pieceType === b.pieceType &&
    a.color === b.color &&
    a.summoned === b.summoned
  );
}

/** Compare two boards square by square. */
export function classifyBoardChange<P extends FxPiece>(
  prev: ReadonlyArray<P | null>,
  cur: ReadonlyArray<P | null>,
): BoardChange<P> {
  const out: BoardChange<P> = { vanished: [], appeared: [], changed: [] };
  const n = Math.min(prev.length, cur.length);
  for (let s = 0; s < n; s++) {
    const a = prev[s];
    const b = cur[s];
    if (a && !b) out.vanished.push({ square: s, piece: a });
    else if (!a && b) out.appeared.push(s);
    else if (a && b && !samePiece(a, b)) out.changed.push(s);
  }
  return out;
}

/**
 * Squares where a summoned piece has just arrived. A summoned piece that only
 * walked to a new square does not count: when an identical piece vanished in
 * the same change, it is a move, not a summon.
 */
export function summonedSquares<P extends FxPiece>(
  cur: ReadonlyArray<P | null>,
  change: BoardChange<P>,
): number[] {
  const out: number[] = [];
  for (const s of change.appeared) {
    const p = cur[s];
    if (!p || !p.summoned) continue;
    const moved = change.vanished.some((v) => samePiece(v.piece, p));
    if (!moved) out.push(s);
  }
  return out;
}

/** Squares where a piece has just come back from the grave. */
export function revivedSquares<P extends FxPiece>(
  prev: ReadonlyArray<P | null>,
  cur: ReadonlyArray<P | null>,
  change: BoardChange<P>,
): number[] {
  const out: number[] = [];
  for (const s of [...change.appeared, ...change.changed]) {
    const p = cur[s];
    if (p?.revived && !prev[s]?.revived) out.push(s);
  }
  return out;
}

export interface FireParticles {
  flames: Array<{ left: number; delay: number; height: number }>;
  embers: Array<{ left: number; dx: number; delay: number }>;
}

/** Random flame and ember layout for one square, made once per effect. */
export function makeFireParticles(rand: () => number = Math.random): FireParticles {
  const between = (a: number, b: number) => a + rand() * (b - a);
  return {
    flames: Array.from({ length: 6 }, () => ({
      left: between(6, 66),
      delay: between(0, 0.35),
      height: between(55, 90),
    })),
    embers: Array.from({ length: 6 }, () => ({
      left: between(20, 80),
      dx: between(-40, 40),
      delay: between(0.1, 0.5),
    })),
  };
}

/** Delay in milliseconds between neighbouring squares in a multi-kill. */
export const FIRE_STAGGER_MS = 90;
/** How long an effect entry stays mounted: the longest stagger, and long
 * enough to keep an arriving piece in front of the 4-second spell image. */
export const FX_LIFETIME_MS = 4800;
/** How recent a board change must be for a late spell result to use it. */
export const FX_PAIRING_WINDOW_MS = 5000;

/** How long the caster's crown glows before the spell's own effect starts. */
export const FLARE_LEAD_MS = 700;
