/**
 * Stage 2, level 1.1: the sewer. Pure rules, no drawing.
 *
 * The player walks one winding passage from the start (left) to the exit
 * (right). Nine rats come out of pipes along the way and run at him. A rat that
 * stays next to him for 1 second bites (a quarter of his life). Tap an adjacent
 * rat to kick it 5 squares away; it is dizzy for 3 seconds, and tapping it then
 * pulls its tail (a hidden spell). A rat that loses its tail scurries off for
 * good; one that is not de-tailed in time attacks again. No more than 3 rats
 * are active at once.
 */
export const START_HP = 4;
export const BITE_MS = 1000;
export const FLY_MS = 400;
export const DAZE_MS = 3000;
export const KICK_SQUARES = 5;
export const MAX_ACTIVE = 3;
export const PLAYER_STEP_MS = 200;
export const RAT_STEP_MS = 170;
export const BALD_STEP_MS = 110;
export const BALD_MS = 1500;

/** Rectangles of floor (col0, row0, col1, row1). Every passage is 3 or more wide. */
const CARVE: [number, number, number, number][] = [
  [1, 11, 14, 13],
  [12, 5, 14, 13],
  [12, 5, 30, 7],
  [28, 5, 30, 12],
  [28, 10, 42, 12],
  // side alcoves, 3 x 3
  [5, 8, 7, 10],
  [17, 8, 19, 10],
  [21, 2, 23, 4],
  [33, 13, 35, 15],
  [36, 7, 38, 9],
  [8, 14, 10, 15],
];

export const COLS = 44;
export const ROWS = 17;
export const START: [number, number] = [2, 12];
export const EXIT: [number, number] = [42, 11];
/** Pipes the rats come out of, in order along the route. */
export const PIPES: [number, number][] = [
  [9, 13],
  [14, 8],
  [18, 5],
  [22, 3],
  [27, 7],
  [29, 10],
  [34, 12],
  [37, 8],
  [40, 11],
];

const FLOOR: boolean[][] = (() => {
  const g: boolean[][] = Array.from({ length: ROWS }, () => Array<boolean>(COLS).fill(false));
  for (const [c0, r0, c1, r1] of CARVE) {
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) g[r][c] = true;
  }
  return g;
})();

export function isFloor(c: number, r: number): boolean {
  return r >= 0 && r < ROWS && c >= 0 && c < COLS && FLOOR[r][c];
}

const D4: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const D8: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** Walking distance from the start to every floor tile. */
export const DIST: number[][] = (() => {
  const d: number[][] = Array.from({ length: ROWS }, () => Array<number>(COLS).fill(-1));
  const q: [number, number][] = [START];
  d[START[1]][START[0]] = 0;
  for (let i = 0; i < q.length; i++) {
    const [c, r] = q[i];
    for (const [dx, dy] of D4) {
      const nc = c + dx;
      const nr = r + dy;
      if (isFloor(nc, nr) && d[nr][nc] < 0) {
        d[nr][nc] = d[r][c] + 1;
        q.push([nc, nr]);
      }
    }
  }
  return d;
})();

/** The player's progress along the route when each pipe wakes up. */
const TRIGGER = PIPES.map(([c, r]) => Math.max(0, DIST[r][c] - 9));

export type RatPhase = "chase" | "flying" | "dazed" | "bald" | "gone";

export interface Rat {
  id: number;
  c: number;
  r: number;
  fromC: number;
  fromR: number;
  phase: RatPhase;
  /** Time in the current phase. */
  t: number;
  /** Time next to the player. */
  bite: number;
  /** Time towards the next step. */
  acc: number;
}

export interface SewerState {
  pc: number;
  pr: number;
  path: [number, number][];
  /** A dazed rat the player is walking to, to pull its tail on arrival. */
  goalRat: number | null;
  pacc: number;
  hp: number;
  tails: number;
  rats: Rat[];
  nextPipe: number;
  cooldown: number;
  nextId: number;
  note: string;
  status: "playing" | "won" | "lost";
}

export function newSewer(): SewerState {
  return {
    pc: START[0],
    pr: START[1],
    path: [],
    goalRat: null,
    pacc: 0,
    hp: START_HP,
    tails: 0,
    rats: [],
    nextPipe: 0,
    cooldown: 1500,
    nextId: 1,
    note: "Walk to the far end. Tap a rat beside you to kick it, then pull its tail.",
    status: "playing",
  };
}

const near = (ac: number, ar: number, bc: number, br: number) =>
  Math.max(Math.abs(ac - bc), Math.abs(ar - br)) <= 1 && !(ac === bc && ar === br);

export const activeCount = (s: SewerState) =>
  s.rats.filter((r) => r.phase === "chase" || r.phase === "flying" || r.phase === "dazed").length;

/** Shortest walk (4 directions) from a to b over floor tiles, avoiding `blocked`. */
function bfs(
  from: [number, number],
  to: [number, number],
  blocked: Set<number>,
): [number, number][] | null {
  const key = (c: number, r: number) => r * COLS + c;
  const prev = new Map<number, number>();
  const q: [number, number][] = [from];
  prev.set(key(from[0], from[1]), -1);
  for (let i = 0; i < q.length; i++) {
    const [c, r] = q[i];
    if (c === to[0] && r === to[1]) {
      const out: [number, number][] = [];
      let k = key(c, r);
      while (prev.get(k) !== -1) {
        out.push([k % COLS, Math.floor(k / COLS)]);
        k = prev.get(k) as number;
      }
      return out.reverse();
    }
    for (const [dx, dy] of D4) {
      const nc = c + dx;
      const nr = r + dy;
      const k = key(nc, nr);
      if (isFloor(nc, nr) && !prev.has(k) && (!blocked.has(k) || (nc === to[0] && nr === to[1]))) {
        prev.set(k, key(c, r));
        q.push([nc, nr]);
      }
    }
  }
  return null;
}

const ratTiles = (s: SewerState, except = -1) =>
  new Set(s.rats.filter((r) => r.id !== except && r.phase !== "gone").map((r) => r.r * COLS + r.c));

/** The player taps tile (c, r). */
export function tapTile(s: SewerState, c: number, r: number): SewerState {
  if (s.status !== "playing") return s;
  const rat = s.rats.find((x) => x.c === c && x.r === r && (x.phase === "chase" || x.phase === "dazed"));
  if (rat) {
    const adj = near(s.pc, s.pr, rat.c, rat.r);
    if (rat.phase === "chase") {
      if (!adj) return { ...s, note: "That rat is too far away to kick." };
      return kick(s, rat);
    }
    if (adj) return pull(s, rat.id);
    // Walk to the dazed rat; the tail is pulled on arrival.
    const path = bfs([s.pc, s.pr], [rat.c, rat.r], ratTiles(s, rat.id));
    if (!path) return s;
    return { ...s, path: path.slice(0, -1), goalRat: rat.id, pacc: 0 };
  }
  if (!isFloor(c, r) || (c === s.pc && r === s.pr)) return s;
  const path = bfs([s.pc, s.pr], [c, r], ratTiles(s));
  if (!path) return s;
  return { ...s, path, goalRat: null };
}

function kick(s: SewerState, rat: Rat): SewerState {
  const ax = Math.sign(rat.c - s.pc);
  const ay = Math.sign(rat.r - s.pr);
  const occupied = ratTiles(s, rat.id);
  let best: [number, number, number] = [0, rat.c, rat.r];
  for (const [dx, dy] of D8) {
    if (dx * ax + dy * ay <= 0) continue;
    let n = 0;
    while (n < KICK_SQUARES) {
      const nc = rat.c + dx * (n + 1);
      const nr = rat.r + dy * (n + 1);
      if (!isFloor(nc, nr) || occupied.has(nr * COLS + nc) || (nc === s.pc && nr === s.pr)) break;
      n++;
    }
    const exact = dx === ax && dy === ay ? 0.5 : 0;
    if (n + exact > best[0]) best = [n + exact, rat.c + dx * n, rat.r + dy * n];
  }
  const rats = s.rats.map((x) =>
    x.id === rat.id
      ? { ...x, phase: "flying" as const, t: 0, fromC: x.c, fromR: x.r, c: best[1], r: best[2], bite: 0 }
      : x,
  );
  return { ...s, rats, note: "Kicked! Quick, reach it and pull its tail." };
}

function pull(s: SewerState, id: number): SewerState {
  const rats = s.rats.map((x) => (x.id === id ? { ...x, phase: "bald" as const, t: 0, acc: 0 } : x));
  const tails = s.tails + 1;
  return { ...s, rats, tails, goalRat: null, path: [], note: `Got a rat tail! You have ${tails}.` };
}

/** Advance the sewer by `dt` milliseconds. */
export function stepSewer(s0: SewerState, dt: number, rnd: () => number): SewerState {
  if (s0.status !== "playing") return s0;
  let s: SewerState = { ...s0 };

  // The player walks one tile per step.
  s.pacc += dt;
  while (s.pacc >= PLAYER_STEP_MS) {
    s.pacc -= PLAYER_STEP_MS;
    if (s.path.length > 0) {
      const [nc, nr] = s.path[0];
      const blocked = s.rats.some((x) => x.phase !== "gone" && x.phase !== "flying" && x.c === nc && x.r === nr);
      if (!blocked) {
        s.pc = nc;
        s.pr = nr;
        s.path = s.path.slice(1);
      }
    } else {
      s.pacc = 0;
    }
  }
  // Arriving next to the dazed rat pulls its tail.
  if (s.goalRat !== null && s.path.length === 0) {
    const g = s.rats.find((x) => x.id === s.goalRat);
    if (g && g.phase === "dazed" && near(s.pc, s.pr, g.c, g.r)) s = pull(s, g.id);
    else s.goalRat = null;
  }
  if (s.pc === EXIT[0] && s.pr === EXIT[1]) {
    return { ...s, status: "won", note: "You are out of the sewer." };
  }

  // Rats come out of the pipes as the player gets close.
  let cooldown = s.cooldown - dt;
  let nextPipe = s.nextPipe;
  let nextId = s.nextId;
  let rats = s.rats.map((x) => ({ ...x }));
  const progress = DIST[s.pr][s.pc];
  if (
    nextPipe < PIPES.length &&
    cooldown <= 0 &&
    progress >= TRIGGER[nextPipe] &&
    activeCount({ ...s, rats }) < MAX_ACTIVE
  ) {
    const [c, r] = PIPES[nextPipe];
    if (!rats.some((x) => x.c === c && x.r === r && x.phase !== "gone") && !(s.pc === c && s.pr === r)) {
      rats.push({ id: nextId++, c, r, fromC: c, fromR: r, phase: "chase", t: 0, bite: 0, acc: 0 });
      nextPipe++;
      cooldown = 800 + Math.floor(rnd() * 500);
    }
  }
  let hp = s.hp;
  let note = s.note;
  for (const x of rats) {
    x.t += dt;
    if (x.phase === "flying" && x.t >= FLY_MS) {
      x.phase = "dazed";
      x.t = 0;
    } else if (x.phase === "dazed" && x.t >= DAZE_MS) {
      x.phase = "chase";
      x.t = 0;
      x.bite = 0;
      x.acc = 0;
      note = "A rat woke up and is coming back!";
    } else if (x.phase === "bald") {
      x.acc += dt;
      while (x.acc >= BALD_STEP_MS) {
        x.acc -= BALD_STEP_MS;
        let bestN: [number, number] | null = null;
        let bestD = Math.max(Math.abs(x.c - s.pc), Math.abs(x.r - s.pr));
        for (const [dx, dy] of D4) {
          const nc = x.c + dx;
          const nr = x.r + dy;
          const d = Math.max(Math.abs(nc - s.pc), Math.abs(nr - s.pr));
          if (isFloor(nc, nr) && d > bestD) {
            bestD = d;
            bestN = [nc, nr];
          }
        }
        if (bestN) [x.c, x.r] = bestN;
      }
      if (x.t >= BALD_MS) x.phase = "gone";
    } else if (x.phase === "chase") {
      if (near(x.c, x.r, s.pc, s.pr)) {
        x.bite += dt;
        if (x.bite >= BITE_MS) {
          x.bite -= BITE_MS;
          hp -= 1;
          note = hp > 0 ? `A rat bit you! ${hp} of ${START_HP} hearts left.` : "The rats got you.";
        }
      } else {
        x.bite = 0;
        x.acc += dt;
        while (x.acc >= RAT_STEP_MS) {
          x.acc -= RAT_STEP_MS;
          const taken = new Set(
            rats.filter((o) => o.id !== x.id && o.phase !== "gone").map((o) => o.r * COLS + o.c),
          );
          const path = bfs([x.c, x.r], [s.pc, s.pr], taken);
          if (path && path.length > 1) {
            [x.c, x.r] = path[0];
          }
          if (near(x.c, x.r, s.pc, s.pr)) break;
        }
      }
    }
  }
  rats = rats.filter((x) => x.phase !== "gone");
  return {
    ...s,
    rats,
    hp,
    note,
    cooldown,
    nextPipe,
    nextId,
    status: hp <= 0 ? "lost" : "playing",
  };
}
