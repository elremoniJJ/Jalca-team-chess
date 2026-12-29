/**
 * ZackDS's hook: the dive. Pure rules, no drawing.
 *
 * World: x east, y up (the surface is y = 0, the river bed is y = -DEPTH), z north. The swimmer starts just under the
 * surface facing north (yaw 0). The crocodile sleeps half buried in the sand, with ZackDS's hook through its left lip.
 */
export const DEPTH = 30;
export const BREATH = 60;
/** Swimming straight down takes DEPTH / SPEED_FWD, about 14 seconds. */
export const SPEED_FWD = 2.1;
export const SPEED_BACK = 1.5;
/** The swimming area: a stretch of river with earth banks all round. */
export const XMIN = -24;
export const XMAX = 36;
export const ZMIN = -22;
export const ZMAX = 34;
/** How far the banks stand above the water. */
export const BANK = 2.2;
/** The head is out of the water above this height. */
export const HEAD_OUT = 0.05;
/** Highest the head rises when floating. */
export const FLOAT_Y = 0.45;
/** Where ZackDS stands on the west bank. */
export const ZACK_SPOT = { x: XMIN, z: 0 };
/** Where the ladder up the west bank is, a few steps from ZackDS. */
export const CLIMB_SPOT = { x: XMIN, z: 4 };
/** Where the sleeping crocodile's head is (its snout points to the west, x decreasing). */
export const CROC_HEAD = { x: 13, z: 14 };
export const REACH = 3.4;
/** Seconds from waking to the first lunge: confused 2, turning to look 2, angry 2. */
export const WAKE_SECS = 6;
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
  /** Quick taps on the hook, and long holds. */
  bursts: number;
  holds: number;
  /** The hook just jerked (the screen shakes for a moment). */
  shake: number;
  /** The swimmer's hand on the hook: 0 (let go) to 1 (gripping), and whether the TUG button is down. */
  grip: number;
  pulling: boolean;
  /** A quick jerk of the arm, fading. */
  jerk: number;
  /** The crocodile once it is chasing. */
  cx: number;
  cy: number;
  cz: number;
  /** Seconds the head has been out of the water (with the hook, the dive ends after a moment). */
  aboveT: number;
  end: null | "surfaced" | "surfacedEmpty" | "drowned" | "bitten";
}

export const isAbove = (d: { y: number }) => d.y > HEAD_OUT;

export interface DiveInput {
  /** Analog stick: x turns (spin), y looks up (positive) or down. */
  lookX: number;
  lookY: number;
  /** -1 back, 0, 1 forwards. */
  fwd: number;
}

export const newDive = (): Dive => ({
  t: 0, x: -10, y: FLOAT_Y, z: 0, yaw: -Math.PI / 2, pitch: 0, vx: 0, vy: 0, vz: 0, breath: BREATH,
  woke: 0, tugged: false, bursts: 0, holds: 0, shake: 0, grip: 0, pulling: false, jerk: 0, cx: 0, cy: 0, cz: 0, aboveT: 0, end: null,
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

/** Does the pattern of tugs wake the crocodile? Many quick tugs and a few long ones, or the other way about. */
function tugsEnough(b: number, h: number): boolean {
  return (b >= 5 && h >= 5) || (b >= 2 && h >= 8) || (b >= 6 && h >= 4);
}

function afterTug(d: Dive): void {
  d.shake = 0.35;
  if (!d.tugged && tugsEnough(d.bursts, d.holds)) {
    d.tugged = true;
    d.woke = 0.001;
    d.cx = CROC_HEAD.x;
    d.cy = -DEPTH + 1.2;
    d.cz = CROC_HEAD.z;
  }
}

/** A quick tap on the hook. */
export function tugBurst(d: Dive): void {
  if (d.end || d.tugged || dist3(d, HOOK) > REACH) return;
  d.bursts++;
  d.jerk = 1;
  afterTug(d);
}

/** A long pull on the hook (counted when the hold is long enough). */
export function tugHold(d: Dive): void {
  if (d.end || d.tugged || dist3(d, HOOK) > REACH) return;
  d.holds++;
  afterTug(d);
}

const approach = (v: number, to: number, k: number) => v + (to - v) * Math.min(1, k);

export function stepDive(d: Dive, inp: DiveInput, dt: number): void {
  if (d.end) return;
  d.t += dt;
  d.shake = Math.max(0, d.shake - dt);
  d.jerk = Math.max(0, d.jerk - dt * 3.5);
  d.grip += ((d.tugged || (d.pulling && !d.end) ? 1 : 0) - d.grip) * Math.min(1, dt * (d.pulling ? 10 : 5));
  const above = isAbove(d);
  d.breath = above ? Math.min(BREATH, d.breath + dt * 14) : d.breath - dt;
  // Looking and spinning.
  d.yaw += inp.lookX * 2.3 * dt;
  d.pitch = Math.max(-1.45, Math.min(1.45, d.pitch + inp.lookY * 1.6 * dt));
  // Swimming: the water makes the speed ease in and out.
  // Forward and back swim the way the eyes look, up or down included.
  const wantF = inp.fwd > 0 ? SPEED_FWD : inp.fwd < 0 ? -SPEED_BACK : 0;
  const lk = lookDir(d);
  d.vx = approach(d.vx, lk.x * wantF, dt * 4);
  d.vz = approach(d.vz, lk.z * wantF, dt * 4);
  d.vy = approach(d.vy, lk.y * wantF, dt * 4);
  d.x = Math.max(XMIN + 0.7, Math.min(XMAX - 0.7, d.x + d.vx * dt));
  d.z = Math.max(ZMIN + 0.7, Math.min(ZMAX - 0.7, d.z + d.vz * dt));
  // Floating: with the head out of the water and no push, the swimmer bobs at the top.
  if (above && !(inp.fwd > 0 && lk.y < -0.3)) d.vy = approach(d.vy, (FLOAT_Y - d.y) * 2, dt * 6);
  d.y = Math.min(FLOAT_Y, Math.max(-DEPTH + 0.8, d.y + d.vy * dt));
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
      if (dist3(d, { x: d.cx, y: d.cy, z: d.cz }) < BITE_DIST && !isAbove(d)) {
        d.end = "bitten";
        return;
      }
    }
  }
  if (d.breath <= 0) {
    d.end = "drowned";
    return;
  }
  // With the hook in hand, a moment in the air ends the dive. Without it the swimmer may float and breathe as long as they like.
  if (isAbove(d)) {
    d.aboveT += dt;
    if (d.tugged && d.aboveT > 0.9) d.end = "surfaced";
  } else d.aboveT = 0;
}

/** Leave the river by the bank (only from the surface, without the hook). */
export const nearLadder = (d: Dive) => isAbove(d) && Math.hypot(d.x - CLIMB_SPOT.x, d.z - CLIMB_SPOT.z) < 4.5;

export function climbOut(d: Dive): void {
  if (!d.end && nearLadder(d) && !d.tugged) d.end = "surfacedEmpty";
}
