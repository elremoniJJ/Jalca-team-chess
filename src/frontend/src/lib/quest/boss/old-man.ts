/**
 * The old man in Limbo's park plays aggressively but never gives material away:
 * 1. he never allows a checkmate in one move;
 * 2. he prefers: checkmate, then a check that also captures (without a losing trade), then a check that
 *    cannot be captured, then a capture (without a losing trade);
 * 3. otherwise he makes a safe move that brings his pieces toward the enemy king.
 */
import { type Game, type Move, PIECE_VALUE, applyMove, inCheck, kingSquare, legalMoves, other } from "./chess";

const val = (g: Game, sq: number): number => {
  const p = g.board[sq];
  return p ? PIECE_VALUE[p.t] : 0;
};

function isMate(g: Game): boolean {
  return inCheck(g.board, g.turn) && legalMoves(g).length === 0;
}

/**
 * What he wins or loses in material by playing `m`, if the other side answers with its best capture and he
 * recaptures at once. A negative number means the move gives material away.
 */
export function exchangeNet(g: Game, m: Move): number {
  const gain = val(g, m.to);
  const next = applyMove(g, m);
  let worst = 0;
  for (const r of legalMoves(next)) {
    const lost = val(next, r.to);
    if (lost === 0) continue;
    const after = applyMove(next, r);
    let back = 0;
    for (const c of legalMoves(after)) back = Math.max(back, val(after, c.to));
    worst = Math.max(worst, lost - back);
  }
  return gain - worst;
}

/** Whether the piece that has just moved can be taken at once. */
function canBeTaken(next: Game, to: number): boolean {
  return legalMoves(next).some((r) => r.to === to);
}

function dist(a: number, b: number): number {
  return Math.max(Math.abs((a >> 3) - (b >> 3)), Math.abs((a & 7) - (b & 7)));
}

export function chooseOldManMove(g: Game, rnd: () => number): Move | null {
  const legal = legalMoves(g);
  if (legal.length === 0) return null;
  const me = g.turn;
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rnd() * arr.length) % arr.length];
  type Info = { m: Move; next: Game; mate: boolean; check: boolean; capture: boolean; net: number; unsafeMate: boolean };
  const info: Info[] = legal.map((m) => {
    const next = applyMove(g, m);
    const check = inCheck(next.board, other(me));
    const mate = check && legalMoves(next).length === 0;
    let unsafeMate = false;
    if (!mate) {
      for (const r of legalMoves(next)) {
        if (isMate(applyMove(next, r))) {
          unsafeMate = true;
          break;
        }
      }
    }
    return { m, next, mate, check, capture: g.board[m.to] !== null, net: exchangeNet(g, m), unsafeMate };
  });
  const mates = info.filter((i) => i.mate);
  if (mates.length > 0) return pick(mates).m;
  const safe = info.filter((i) => !i.unsafeMate);
  const pool = safe.length > 0 ? safe : info;
  const ok = pool.filter((i) => i.net >= 0);
  const checkCap = ok.filter((i) => i.check && i.capture);
  if (checkCap.length > 0) return pick(best(checkCap, (i) => i.net + val(g, i.m.to))).m;
  const checkSafe = ok.filter((i) => i.check && !canBeTaken(i.next, i.m.to));
  if (checkSafe.length > 0) return pick(checkSafe).m;
  const caps = ok.filter((i) => i.capture);
  if (caps.length > 0) return pick(best(caps, (i) => i.net + val(g, i.m.to))).m;
  // Aggressive: a safe move that brings a piece closer to the enemy king (a plain check that could be taken is not safe).
  const foeKing = kingSquare(g.board, other(me));
  const calm = (ok.length > 0 ? ok : pool).filter((i) => !(i.check && canBeTaken(i.next, i.m.to)));
  const from = calm.length > 0 ? calm : ok.length > 0 ? ok : pool;
  const scored = from.map((i) => ({ i, s: dist(i.m.from, foeKing) - dist(i.m.to, foeKing) + rnd() * 0.5 }));
  return scored.reduce((a, b) => (b.s > a.s ? b : a)).i.m;
}

function best<T>(arr: T[], score: (t: T) => number): T[] {
  let top = -Infinity;
  for (const a of arr) top = Math.max(top, score(a));
  return arr.filter((a) => score(a) >= top - 1e-9);
}
