/**
 * The boxa: the cellar under the huge box on the Snake Plain. First person, in the dark, with a lantern.
 * Pure rules, no drawing. The world is a grid: '#' old log wall, 'S' shelves, 'C' crates, 'L' the ladder up,
 * 'K' a spot where something shines (the lost card), '.' floor.
 */
export const MAP: string[] = [
  "#################",
  "#...#.....#.....#",
  "#.S.#.SSS.#.CC..#",
  "#...#.....#.....#",
  "#.###.###.###.###",
  "#.....#.......#.#",
  "#.CC..#.#####.#.#",
  "#.....#.#...#...#",
  "####.##.#.S.###.#",
  "#...........#...#",
  "#.#########.#.#.#",
  "#.#.....#...#.#.#",
  "#.#.SSS.#.###.#K#",
  "#.......#.....#.#",
  "#.#######.#####.#",
  "#...............#",
  "######L##########",
];
export const MW = MAP[0].length;
export const MH = MAP.length;
export const cellAt = (x: number, y: number): string => {
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  if (cx < 0 || cy < 0 || cx >= MW || cy >= MH) return "#";
  return MAP[cy][cx];
};
export const isWall = (c: string) => c === "#" || c === "S" || c === "C" || c === "L";

export const LADDER = { x: 6.5, y: 16 };
export const CARD_SPOT = { x: 15.5, y: 12.5 };
export const START = { x: 6.5, y: 15.5, a: 0 };
const R = 0.24;
export const SPEED = 2.1;
export const SPEED_BACK = 1.4;
export const TURN = 2.4;

export interface Boxa {
  t: number;
  x: number;
  y: number;
  /** Facing, radians; 0 looks east, -PI/2 looks north (up the map). */
  a: number;
  /** A step counter for the bobbing of the lantern. */
  walk: number;
}
export const newBoxa = (): Boxa => ({ t: 0, x: START.x, y: START.y, a: START.a, walk: 0 });

const blocked = (x: number, y: number) =>
  isWall(cellAt(x - R, y - R)) || isWall(cellAt(x + R, y - R)) || isWall(cellAt(x - R, y + R)) || isWall(cellAt(x + R, y + R));

export function stepBoxa(b: Boxa, turn: number, fwd: number, dt: number): void {
  b.t += dt;
  b.a += turn * TURN * dt;
  if (fwd !== 0) {
    const sp = fwd > 0 ? SPEED : -SPEED_BACK;
    const dx = Math.cos(b.a) * sp * dt;
    const dy = Math.sin(b.a) * sp * dt;
    if (!blocked(b.x + dx, b.y)) b.x += dx;
    if (!blocked(b.x, b.y + dy)) b.y += dy;
    b.walk += Math.abs(sp) * dt;
  }
}
export const dist = (b: { x: number; y: number }, p: { x: number; y: number }) => Math.hypot(b.x - p.x, b.y - p.y);
export const nearLadder = (b: Boxa) => dist(b, { x: LADDER.x, y: LADDER.y - 0.5 }) < 1.5;
/** Close enough to the shining spot to search it, and looking towards it. */
export function nearCard(b: Boxa): boolean {
  if (dist(b, CARD_SPOT) > 1.4) return false;
  const ang = Math.atan2(CARD_SPOT.y - b.y, CARD_SPOT.x - b.x);
  let d = ang - b.a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return Math.abs(d) < 0.9;
}

/** Every open cell that can be reached from the start (for the tests). */
export function reachable(): Set<string> {
  const seen = new Set<string>();
  const q: [number, number][] = [[Math.floor(START.x), Math.floor(START.y)]];
  while (q.length) {
    const [x, y] = q.pop() as [number, number];
    const k = `${x},${y}`;
    if (seen.has(k) || (isWall(cellAt(x, y)))) continue;
    seen.add(k);
    q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return seen;
}
