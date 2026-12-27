/**
 * The Crab-man (Stage 2, level 4.2). He plays a step above the Easy bosses and differently from all of them:
 *  - a small search (his move, your reply, his move, then the captures that follow), so he never walks a rook
 *    or queen into a pawn and never falls for a mate in one;
 *  - the sideways crawl: he likes to slide pieces along a rank and to sit on the flanks;
 *  - the pincer: he likes a move that attacks two of your pieces at once (a fork);
 *  - the brute: he wants the centre and wins material when he can, but he does not trade pieces off for
 *    nothing: an even exchange costs him points unless he is already well ahead.
 * His spells are the Pincer (two of your pieces cannot move for a while) and the Tidal wave (a wave washes
 * your pieces along their ranks, late in the game).
 */
import {
  type Game,
  type Move,
  PIECE_VALUE,
  applyMove,
  inCheck,
  legalFrom,
  legalMoves,
  materialOf,
  other,
} from "./chess";
import type { Persona } from "./jalca";

export const CRAB_MAN: Persona = {
  name: "Crab-man",
  kill: null,
  summon: "",
  unchained: false,
  crab: true,
};

const MATE = 1000;

const isCapture = (g: Game, m: Move) => g.board[m.to] !== null || (g.board[m.from]?.t === "Pawn" && m.to === g.ep);

/** Material from the point of view of the side to move. */
function stand(g: Game): number {
  return materialOf(g.board, g.turn) - materialOf(g.board, other(g.turn));
}

function order(g: Game, moves: Move[]): Move[] {
  const score = (m: Move) => {
    const victim = g.board[m.to];
    const me = g.board[m.from];
    return (victim ? PIECE_VALUE[victim.t] * 10 - (me ? PIECE_VALUE[me.t] : 0) : 0) + (m.promo ? 50 : 0);
  };
  return moves.slice().sort((a, b) => score(b) - score(a));
}

/** Captures only, until things settle down. */
function quiet(g: Game, alpha: number, beta: number, depth: number): number {
  const pat = stand(g);
  if (depth === 0) return pat;
  if (pat >= beta) return pat;
  if (pat > alpha) alpha = pat;
  const caps = order(g, legalMoves(g).filter((m) => isCapture(g, m)));
  for (const m of caps) {
    const s = -quiet(applyMove(g, m), -beta, -alpha, depth - 1);
    if (s >= beta) return s;
    if (s > alpha) alpha = s;
  }
  return alpha;
}

function search(g: Game, depth: number, alpha: number, beta: number, ply: number): number {
  const moves = legalMoves(g);
  if (moves.length === 0) return inCheck(g.board, g.turn) ? -MATE + ply : 0;
  if (depth === 0) return quiet(g, alpha, beta, 4);
  let best = -Infinity;
  for (const m of order(g, moves)) {
    const s = -search(applyMove(g, m), depth - 1, -beta, -alpha, ply + 1);
    if (s > best) best = s;
    if (s > alpha) alpha = s;
    if (alpha >= beta) break;
  }
  return best;
}

/** Style: the points he adds for how a move looks to a crab. */
function style(g: Game, m: Move, turns: number, ahead: number): number {
  const p = g.board[m.from];
  if (!p) return 0;
  let bonus = 0;
  const rank = m.to >> 3;
  const file = m.to & 7;
  // The sideways crawl: along a rank, and out to the flanks early on.
  if (p.t !== "Pawn" && p.t !== "King" && m.from >> 3 === rank) bonus += 0.3;
  if (turns < 14 && p.t !== "King" && (file <= 1 || file >= 6) && p.t !== "Pawn") bonus += 0.12;
  // The brute: take space in the middle.
  if ((rank === 3 || rank === 4) && (file === 3 || file === 4)) bonus += 0.15;
  const cap = g.board[m.to];
  // No pointless trades, unless he is comfortably ahead.
  if (cap && ahead < 3 && PIECE_VALUE[cap.t] >= 3 && PIECE_VALUE[cap.t] >= PIECE_VALUE[p.t] - 0.01) bonus -= 0.45;
  // The pincer: after the move, this piece attacks two things worth at least as much as itself.
  const next = applyMove(g, m);
  const mine: Game = { ...next, turn: g.turn, ep: null };
  let forks = 0;
  for (const r of legalFrom(mine, m.to)) {
    const t = next.board[r.to];
    if (!t || t.c === g.turn) continue;
    if (t.t === "King" || PIECE_VALUE[t.t] >= PIECE_VALUE[p.t]) forks++;
  }
  if (forks >= 2) bonus += 0.7;
  return bonus;
}

/**
 * His move. With `noForward` (your fear spell) he may not advance. Quick: three plies and the captures
 * after them, then a pick among the moves that are about as good as the best.
 */
export function chooseCrabMove(g: Game, rnd: () => number, noForward = false, turns = 0): Move | null {
  let legal = legalMoves(g);
  if (legal.length === 0) return null;
  if (noForward) {
    const calm = legal.filter((m) => (g.turn === "White" ? m.to >> 3 <= m.from >> 3 : m.to >> 3 >= m.from >> 3));
    if (calm.length > 0) legal = calm;
  }
  const ahead = materialOf(g.board, g.turn) - materialOf(g.board, other(g.turn));
  const scored: { m: Move; s: number }[] = [];
  let alpha = -Infinity;
  for (const m of order(g, legal)) {
    const next = applyMove(g, m);
    // A little window keeps the search fast without hiding near-equal moves.
    const raw = -search(next, 2, -Infinity, -(alpha - 0.6), 1);
    if (raw > alpha) alpha = raw;
    scored.push({ m, s: raw + (raw > -MATE / 2 && raw < MATE / 2 ? style(g, m, turns, ahead) : 0) });
  }
  scored.sort((a, b) => b.s - a.s);
  const top = scored[0].s;
  if (top >= MATE / 2) return scored[0].m;
  const near = scored.filter((x) => x.s >= top - 0.3);
  return near[Math.floor(rnd() * near.length) % near.length].m;
}
