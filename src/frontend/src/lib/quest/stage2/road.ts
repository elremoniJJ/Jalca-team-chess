/**
 * Stage 2, level 3.1: crossing the road at dusk, Frogger-style. Pure rules, no
 * drawing. The player hops one square at a time (up, down, left, right) from the
 * pavement at the bottom to the far pavement at the top. Five lanes of traffic,
 * with a safe median in the middle. A vehicle that touches the player costs a
 * life; with no lives left the whole crossing starts again. Some vehicles tow a
 * glowing parcel behind them; a parcel is a random spell, grabbed by stepping
 * into it in time.
 */
export const COLS = 9;
export const ROWS = 8;
export const START_ROW = 0;
export const MEDIAN_ROW = 3;
export const GOAL_ROW = 7;
/** The five rows of traffic: two lanes, the median, then three lanes. */
export const LANE_ROWS = [1, 2, 4, 5, 6];
/** Length of the loop each lane's traffic runs round, including off-screen. */
export const RING = 17;
export const RING_MIN = -4;
export const LIVES = 3;
export const HIT_MS = 900;
export const HOP_MS = 110;
export const MIN_GAP = 2.6;

export type VehicleKind = "car" | "bus" | "bike" | "truck";
const LEN: Record<VehicleKind, number> = { car: 1.5, bus: 3, bike: 0.8, truck: 2.6 };
const KINDS: VehicleKind[] = ["car", "bus", "bike", "truck", "car", "bike"];

export interface Vehicle {
  id: number;
  kind: VehicleKind;
  len: number;
  /** Start position along the ring at time 0. */
  x0: number;
  /** This vehicle tows a parcel (a spell) behind it. */
  parcel: boolean;
  taken: boolean;
}

export interface Lane {
  row: number;
  dir: 1 | -1;
  /** Squares per second. */
  speed: number;
  vehicles: Vehicle[];
}

export interface RoadState {
  phase: "play" | "hit" | "won" | "lost";
  /** Total running time, ms. */
  t: number;
  /** Time in the current phase, ms. */
  pt: number;
  hopAt: number;
  col: number;
  row: number;
  best: number;
  lives: number;
  /** Parcels grabbed (each one is a random spell). */
  spells: number;
  lanes: Lane[];
  note: string;
}

const SPEEDS = [1.7, 2.3, 2.0, 3.0, 2.4];

function makeLane(row: number, i: number, rnd: () => number, idBase: number): Lane {
  const picked: VehicleKind[] = [];
  let total = 0;
  for (let n = 0; n < 8; n++) {
    const k = KINDS[Math.floor(rnd() * KINDS.length) % KINDS.length];
    if (total + LEN[k] + MIN_GAP * (picked.length + 1) > RING - 0.5) break;
    picked.push(k);
    total += LEN[k];
  }
  if (picked.length === 0) picked.push("car");
  const slack = RING - total - MIN_GAP * picked.length;
  // Share the spare room out at random between the gaps.
  const w = picked.map(() => rnd() + 0.2);
  const ws = w.reduce((a, b) => a + b, 0);
  let x = RING_MIN + rnd() * RING;
  const vehicles: Vehicle[] = picked.map((kind, j) => {
    const v: Vehicle = { id: idBase + j, kind, len: LEN[kind], x0: x, parcel: false, taken: false };
    x += LEN[kind] + MIN_GAP + (slack * w[j]) / ws;
    return v;
  });
  return {
    row,
    dir: i % 2 === 0 ? 1 : -1,
    speed: SPEEDS[i % SPEEDS.length] * (0.9 + rnd() * 0.2),
    vehicles,
  };
}

export function newRoad(rnd: () => number): RoadState {
  const lanes = LANE_ROWS.map((row, i) => makeLane(row, i, rnd, i * 10));
  // Four of the five lanes get one parcel, on a vehicle that is not a bike.
  const order = lanes.map((_, i) => i).sort(() => rnd() - 0.5);
  for (const li of order.slice(0, 4)) {
    const vs = lanes[li].vehicles;
    const pool = vs.filter((v) => v.kind !== "bike");
    const v = (pool.length ? pool : vs)[Math.floor(rnd() * (pool.length || vs.length)) % (pool.length || vs.length)];
    v.parcel = true;
  }
  return {
    phase: "play",
    t: 0,
    pt: 0,
    hopAt: -1000,
    col: Math.floor(COLS / 2),
    row: START_ROW,
    best: 0,
    lives: LIVES,
    spells: 0,
    lanes,
    note: "Wait on the pavement. Look left, look right. Then go!",
  };
}

/** Left edge of a vehicle at time t (ms). */
export function vehicleX(l: Lane, v: Vehicle, tMs: number): number {
  const p = v.x0 - RING_MIN + l.dir * l.speed * (tMs / 1000);
  return ((p % RING) + RING) % RING + RING_MIN;
}

/** The parcel's box [lo, hi] behind its vehicle. */
export function parcelBox(l: Lane, v: Vehicle, x: number): [number, number] {
  return l.dir > 0 ? [x - 0.95, x - 0.15] : [x + v.len + 0.15, x + v.len + 0.95];
}

const PLAYER_LO = 0.2;
const PLAYER_HI = 0.8;

function overlap(a0: number, a1: number, b0: number, b1: number): boolean {
  return a0 < b1 && b0 < a1;
}

const ROW_NOTES: Record<number, string> = {
  1: "Careful! Look left, look right.",
  2: "Wait for a gap, then go!",
  3: "You are on the median. It is safe here. Look both ways.",
  4: "Go! Cars, buses and motorbikes are fast.",
  5: "Watch out for the truck. Wait!",
  6: "The last lane. Careful!",
};

/** Hop one square. Returns the same state when the hop is not allowed. */
export function hop(s: RoadState, dc: number, dr: number): RoadState {
  if (s.phase !== "play" || s.t - s.hopAt < HOP_MS) return s;
  const col = Math.max(0, Math.min(COLS - 1, s.col + dc));
  const row = Math.max(START_ROW, Math.min(GOAL_ROW, s.row + dr));
  if (col === s.col && row === s.row) return s;
  const n: RoadState = { ...s, col, row, hopAt: s.t };
  if (row > s.best) {
    n.best = row;
    if (row === GOAL_ROW) {
      n.phase = "won";
      n.pt = 0;
      n.note = "You crossed the road! Well done!";
    } else if (ROW_NOTES[row]) n.note = ROW_NOTES[row];
  }
  return n;
}

export function stepRoad(s0: RoadState, dtMs: number): RoadState {
  if (s0.phase === "won" || s0.phase === "lost") return s0;
  const s: RoadState = { ...s0, t: s0.t + dtMs, pt: s0.pt + dtMs };
  if (s.phase === "hit") {
    if (s.pt >= HIT_MS) {
      s.phase = "play";
      s.pt = 0;
      s.col = Math.floor(COLS / 2);
      s.row = START_ROW;
      s.best = 0;
      s.note = "Stop. Look. Then go again!";
    }
    return s;
  }
  const lane = s.lanes.find((l) => l.row === s.row);
  if (!lane) return s;
  const lo = s.col + PLAYER_LO;
  const hi = s.col + PLAYER_HI;
  let grabbed = false;
  const vehicles = lane.vehicles.map((v) => ({ ...v }));
  for (const v of vehicles) {
    const x = vehicleX(lane, v, s.t);
    if (overlap(lo, hi, x + 0.06, x + v.len - 0.06)) {
      s.lives -= 1;
      s.pt = 0;
      if (s.lives <= 0) {
        s.phase = "lost";
        s.note = "No lives left. The whole crossing starts again.";
      } else {
        s.phase = "hit";
        s.note = `Ouch! Stop! You have ${s.lives} ${s.lives === 1 ? "life" : "lives"} left.`;
      }
      return s;
    }
    if (v.parcel && !v.taken) {
      const [p0, p1] = parcelBox(lane, v, x);
      if (overlap(lo, hi, p0, p1)) {
        v.taken = true;
        grabbed = true;
      }
    }
  }
  if (grabbed) {
    s.spells += 1;
    s.note = "You grabbed a parcel! It holds a spell.";
    s.lanes = s.lanes.map((l) => (l === lane ? { ...l, vehicles } : l));
  }
  return s;
}
