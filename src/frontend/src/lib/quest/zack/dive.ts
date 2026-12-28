/**
 * ZackDS's hook: the dive. Pure rules, no drawing.
 *
 * World: x east, y up (the surface is y = 0, the river bed is y = -DEPTH), z north. The swimmer starts just under the
 * surface facing north (yaw 0). The crocodile sleeps half buried in the sand, with ZackDS's hook through its left lip.
 */
export const DEPTH = 30;
export const BREATH = 40;
/** Swimming straight down takes DEPTH / SPEED_DOWN = 15 seconds. */
export const SPEED_DOWN = 2;
export const SPEED_UP = 2.6;
export const SPEED_FWD = 2.4;
export const SPEED_BACK = 1.5;
/** The water is this wide and long (a box around the start). */
export const BOX = 46;
/** Where the sleeping crocodile's head is (its snout points to the west, x decreasing). */
export const CROC_HEAD = { x: 13, z: 14 };
export const REACH = 3.4;
export const WAKE_SECS = 1.6;
export const BITE_DIST = 1.9;

export interface Dive {
  t: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  vx: number;
  vy: number;
  vz: number;
  breath: number;
  /** 0 asleep; otherwise seconds since the tug. */
  woke: number;
  tugged: boolean;
  /** The crocodile once it is chasing. */
  cx: number;
  cy: number;
  cz: number;
  end: null | "surfaced" | "surfacedEmpty" | "drowned" | "bitten";
}

export interface DiveInput {
  /** Analog stick: x turns (spin), y looks up (positive) or down. */
  lookX: number;
  lookY: number;
  /** -1 down, 0, 1 up. */
  vert: number;
  /** -1 back, 0, 1 forwards. */
  fwd: number;
}

export const newDive = (): Dive => ({
  t: 0, x: 0, y: -0.6, z: 0, yaw: 0, pitch: 0, vx: 0, vy: 0, vz: 0, breath: BREATH,
  woke: 0, tugged: false, cx: 0, cy: 0, cz: 0, end: null,
});

/** The hook's world position (in the left lip of the sleeping crocodile). */
export const HOOK = { x: CROC_HEAD.x - 2.85, y: -DEPTH + 0.8, z: CROC_HEAD.z - 0.66 };

export const dist3 = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** The swimmer's forward vector (the way the eyes look). */
export function lookDir(d: { yaw: number; pitch: number }) {
  const cp = Math.cos(d.pitch);
  return { x: Math.sin(d.yaw) * cp, y: Math.sin(d.pitch), z: Math.cos(d.yaw) * cp };
}

/** Can the hook be tugged right now: close enough, and looking at it. */
export function canTug(d: Dive): boolean {
  if (d.end || d.tugged) return false;
  if (dist3(d, HOOK) > REACH) return false;
  const f = lookDir(d);
  const to = { x: HOOK.x - d.x, y: HOOK.y - d.y, z: HOOK.z - d.z };
  const len = Math.hypot(to.x, to.y, to.z) || 1;
  return (f.x * to.x + f.y * to.y + f.z * to.z) / len > 0.55;
}

export function tug(d: Dive): void {
  if (!canTug(d)) return;
  d.tugged = true;
  d.woke = 0.001;
  d.cx = CROC_HEAD.x;
  d.cy = -DEPTH + 1.2;
  d.cz = CROC_HEAD.z;
}

const approach = (v: number, to: number, k: number) => v + (to - v) * Math.min(1, k);

export function stepDive(d: Dive, inp: DiveInput, dt: number): void {
  if (d.end) return;
  d.t += dt;
  d.breath -= dt;
  // Looking and spinning.
  d.yaw += inp.lookX * 2.3 * dt;
  d.pitch = Math.max(-1.45, Math.min(1.45, d.pitch + inp.lookY * 1.6 * dt));
  // Swimming: the water makes the speed ease in and out.
  const wantY = inp.vert > 0 ? SPEED_UP : inp.vert < 0 ? -SPEED_DOWN : 0;
  const wantF = inp.fwd > 0 ? SPEED_FWD : inp.fwd < 0 ? -SPEED_BACK : 0;
  d.vx = approach(d.vx, Math.sin(d.yaw) * wantF, dt * 4);
  d.vz = approach(d.vz, Math.cos(d.yaw) * wantF, dt * 4);
  d.vy = approach(d.vy, wantY, dt * 4);
  d.x = Math.max(-BOX, Math.min(BOX, d.x + d.vx * dt));
  d.z = Math.max(-BOX, Math.min(BOX, d.z + d.vz * dt));
  d.y = Math.min(0, Math.max(-DEPTH + 0.8, d.y + d.vy * dt));
  // The crocodile wakes, then lunges, then chases.
  if (d.woke > 0) {
    d.woke += dt;
    if (d.woke > WAKE_SECS) {
      const t = d.woke - WAKE_SECS;
      const sp = t < 0.45 ? 6 : 2.2;
      const dx = d.x - d.cx, dy = d.y - d.cy, dz = d.z - d.cz;
      const len = Math.hypot(dx, dy, dz) || 1;
      d.cx += (dx / len) * sp * dt;
      d.cy += (dy / len) * sp * dt;
      d.cz += (dz / len) * sp * dt;
      if (dist3(d, { x: d.cx, y: d.cy, z: d.cz }) < BITE_DIST) {
        d.end = "bitten";
        return;
      }
    }
  }
  if (d.breath <= 0) {
    d.end = "drowned";
    return;
  }
  // The surface: out of the water.
  if (d.y >= -0.05 && inp.vert > 0 && d.t > 2) d.end = d.tugged ? "surfaced" : "surfacedEmpty";
}
