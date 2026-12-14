/**
 * Stage 2, level 2.1: the motorbike chase down the storm-water outfall. Pure
 * rules, no drawing. The channel runs left to right. The bike rushes forward by
 * itself; the player steers up and down around debris. A hit slows the bike and
 * the truck, driven by the slime, gains on it. If the truck reaches the bike the
 * run is lost. At the end the channel narrows to a concrete tunnel the bike fits
 * through and the truck does not.
 */
export const RUN_MS = 1400;
export const BIKE_SPEED = 10.6;
export const SLOW_SPEED = 4;
export const SLOW_MS = 1200;
export const TRUCK_SPEED = 10;
export const START_GAP = 17;
export const TUNNEL_START = 360;
export const TUNNEL_NARROW = 372;
export const TRUCK_CRASH_AT = 375;
export const D_TOTAL = 420;
export const CHANNEL_HALF = 1;
export const TUNNEL_HALF = 0.42;
export const BIKE_HALF_W = 0.18;
export const STEER_SPEED = 1.9;
export const CRASH_MS = 2200;

export type DebrisKind = "crate" | "barrel" | "tyre" | "pipe" | "trolley" | "fish";

export interface Debris {
  id: number;
  d: number;
  y: number;
  w: number;
  len: number;
  kind: DebrisKind;
  hit: boolean;
}

export interface ChaseState {
  phase: "run" | "ride" | "crash" | "won" | "lost";
  /** Time in the current phase, ms. */
  t: number;
  d: number;
  y: number;
  steer: -1 | 0 | 1;
  slowT: number;
  gap: number;
  hits: number;
  /** Popped fish scooped up (each one is a random spell). */
  fish: number;
  nextFish: number;
  debris: Debris[];
  nextRow: number;
  nextId: number;
  note: string;
}

export function newChase(): ChaseState {
  return {
    phase: "run",
    t: 0,
    d: 0,
    y: 0,
    steer: 0,
    slowT: 0,
    gap: START_GAP,
    hits: 0,
    fish: 0,
    nextFish: 52,
    debris: [],
    nextRow: 40,
    nextId: 1,
    note: "Run to the bike!",
  };
}

/** Half the width of the channel at distance d. */
export function halfWidth(d: number): number {
  if (d < TUNNEL_START) return CHANNEL_HALF;
  if (d >= TUNNEL_NARROW) return TUNNEL_HALF;
  const k = (d - TUNNEL_START) / (TUNNEL_NARROW - TUNNEL_START);
  return CHANNEL_HALF + (TUNNEL_HALF - CHANNEL_HALF) * k;
}

const KINDS: [DebrisKind, number, number][] = [
  ["crate", 0.5, 1.0],
  ["barrel", 0.45, 0.9],
  ["tyre", 0.55, 1.1],
  ["pipe", 0.8, 1.8],
  ["trolley", 0.6, 1.4],
];

function spawnRow(s: ChaseState, rnd: () => number): Debris[] {
  const out: Debris[] = [];
  const count = rnd() < 0.35 ? 2 : 1;
  const used: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    const [kind, w, len] = KINDS[Math.floor(rnd() * KINDS.length) % KINDS.length];
    for (let tries = 0; tries < 8; tries++) {
      const y = (rnd() * 2 - 1) * (CHANNEL_HALF - w / 2);
      // Always leave a gap of at least 0.7 wide for the bike.
      const lo = y - w / 2;
      const hi = y + w / 2;
      const ok = used.every(([a, b]) => lo - b >= 0.7 || a - hi >= 0.7);
      const edgeOk = (lo + CHANNEL_HALF >= 0.7 || lo + CHANNEL_HALF <= 0.02) && (CHANNEL_HALF - hi >= 0.7 || CHANNEL_HALF - hi <= 0.02);
      const leftSpace = used.length === 0 ? true : ok;
      if (leftSpace && (used.length > 0 || edgeOk || tries === 7)) {
        used.push([lo, hi]);
        out.push({ id: s.nextId++, d: s.nextRow + (i ? 3 : 0), y, w, len, kind, hit: false });
        break;
      }
    }
  }
  return out;
}

/** Steer: -1 up, 0 straight, 1 down. */
export function setSteer(s: ChaseState, dir: -1 | 0 | 1): ChaseState {
  return s.steer === dir ? s : { ...s, steer: dir };
}

export function stepChase(s0: ChaseState, dtMs: number, rnd: () => number): ChaseState {
  if (s0.phase === "won" || s0.phase === "lost") return s0;
  const dt = dtMs / 1000;
  const s: ChaseState = { ...s0, t: s0.t + dtMs, debris: s0.debris.map((x) => ({ ...x })) };
  if (s.phase === "run") {
    if (s.t >= RUN_MS) {
      s.phase = "ride";
      s.t = 0;
      s.note = "Steer up and down. Dodge the debris!";
    }
    return s;
  }
  // Riding (and the truck's crash, while the bike carries on).
  const slow = s.slowT > 0;
  const speed = s.d >= D_TOTAL ? 0 : slow ? SLOW_SPEED : BIKE_SPEED;
  s.slowT = Math.max(0, s.slowT - dtMs);
  const prevD = s.d;
  s.d += speed * dt;
  const hw = halfWidth(s.d);
  s.y = Math.max(-hw + BIKE_HALF_W + 0.02, Math.min(hw - BIKE_HALF_W - 0.02, s.y + s.steer * STEER_SPEED * dt));
  void prevD;

  if (s.phase === "ride") {
    // Debris rows come in ahead of the bike.
    while (s.nextRow < s.d + 40 && s.nextRow < TUNNEL_START - 8) {
      s.debris.push(...spawnRow(s, rnd));
      s.nextRow += 11 + rnd() * 8;
    }
    // Popped fish: about five along the ride, each as slow to scoop as debris.
    while (s.nextFish < s.d + 40 && s.nextFish < TUNNEL_START - 15) {
      let fd = s.nextFish;
      while (s.debris.some((o) => o.kind !== "fish" && Math.abs(o.d - fd) < 4)) fd += 4;
      const fy = (rnd() * 2 - 1) * (CHANNEL_HALF - 0.3);
      s.debris.push({ id: s.nextId++, d: fd, y: fy, w: 0.4, len: 1, kind: "fish", hit: false });
      s.nextFish += 58 + rnd() * 10;
    }
    for (const o of s.debris) {
      if (o.hit) continue;
      if (Math.abs(o.d - s.d) < 0.5 + o.len / 2 && Math.abs(o.y - s.y) < BIKE_HALF_W + o.w / 2) {
        o.hit = true;
        s.slowT = SLOW_MS;
        if (o.kind === "fish") {
          s.fish += 1;
          s.note = "You scooped a fish! It's a spell, but it slowed you down.";
        } else {
          s.hits += 1;
          s.note = "You hit debris! The truck is gaining!";
        }
      }
    }
    s.debris = s.debris.filter((o) => o.d > s.d - 15);
    s.gap += (speed - TRUCK_SPEED) * dt;
    if (s.gap <= 0) {
      s.phase = "lost";
      s.note = "The truck ran you down.";
      return s;
    }
    if (s.d - s.gap >= TRUCK_CRASH_AT) {
      s.phase = "crash";
      s.t = 0;
      s.note = "The truck is too wide for the tunnel!";
    }
    return s;
  }
  // crash
  if (s.t >= CRASH_MS) {
    s.phase = "won";
    s.note = "The truck slammed into the tunnel. You are free!";
  }
  return s;
}

/** Where the truck is, in metres along the channel. */
export const truckD = (s: ChaseState) => (s.phase === "crash" || s.phase === "won" ? TRUCK_CRASH_AT : s.d - s.gap);
