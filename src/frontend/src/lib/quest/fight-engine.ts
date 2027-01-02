/**
 * The break-in fight: a very small street-fighter style duel, as pure rules (no DOM). All sizes are in "units";
 * a fighter is 14 units tall standing and 7 crouching, 6 wide. The screen draws one unit as a block of pixels.
 * Each fighter has 2 health points. Up jumps, down crouches, and there are punch, kick and block buttons.
 *
 * A standing punch or kick travels at head and chest height, so it passes over a crouching fighter; a crouching
 * punch or kick travels low, and hits anyone who is not in the air.
 */
export const STAND_H = 14;
export const CROUCH_H = 7;
export const BODY_W = 6;
export const ARENA_MIN = 6;
export const ARENA_MAX = 90;
export const START_HP = 2;

export type Pose = "idle" | "walk" | "punch" | "kick" | "block" | "crouch" | "jump" | "hurt" | "ko";

export interface Attack {
  kind: "punch" | "kick";
  low: boolean;
  /** Frames since it began. */
  t: number;
  hit: boolean;
}

export interface Fighter {
  x: number;
  /** Height of the feet above the floor, in units. */
  y: number;
  vy: number;
  /** 1 faces right, -1 faces left. */
  face: 1 | -1;
  hp: number;
  crouch: boolean;
  block: boolean;
  atk: Attack | null;
  stun: number;
  inv: number;
  walk: number;
  /** Frames since the last step, for the walking animation. */
  moved: boolean;
  /** A fixed body height in units (the crocodile rears only this high), instead of standing or crouching. */
  h?: number;
  /** A walking-speed multiplier (the crocodile is faster than the player). */
  spd?: number;
}

export interface Input {
  /** -1 left, 1 right (in the screen's directions). */
  dx: number;
  up: boolean;
  down: boolean;
  punch: boolean;
  kick: boolean;
  block: boolean;
}

export const NO_INPUT: Input = { dx: 0, up: false, down: false, punch: false, kick: false, block: false };

export interface Spark {
  x: number;
  y: number;
  life: number;
  blocked: boolean;
}

export interface FightState {
  a: Fighter;
  b: Fighter;
  sparks: Spark[];
  /** Frames since a fighter went down; 0 while the fight goes on. */
  over: number;
  winner: "a" | "b" | null;
  tick: number;
}

const SPEED = 0.16;
const AIR_SPEED = 0.1;
const JUMP_V = 0.82;
const GRAV = 0.05;

/** [startup, active, recovery] frames, and how far (units) beyond the body the blow reaches. */
export const MOVES = {
  punch: { start: 5, active: 5, rec: 9, reach: 3 },
  kick: { start: 8, active: 5, rec: 12, reach: 4.5 },
} as const;

export function newFighter(x: number, face: 1 | -1): Fighter {
  return { x, y: 0, vy: 0, face, hp: START_HP, crouch: false, block: false, atk: null, stun: 0, inv: 0, walk: 0, moved: false };
}

export function newFight(): FightState {
  return { a: newFighter(30, 1), b: newFighter(66, -1), sparks: [], over: 0, winner: null, tick: 0 };
}

export const heightOf = (f: Fighter): number => f.h ?? (f.crouch && f.y === 0 ? CROUCH_H : STAND_H);

export function poseOf(f: Fighter): Pose {
  if (f.hp <= 0) return "ko";
  if (f.stun > 0) return "hurt";
  if (f.atk) return f.atk.kind;
  if (f.block) return "block";
  if (f.y > 0) return "jump";
  if (f.crouch) return "crouch";
  return f.moved ? "walk" : "idle";
}

/** The vertical band, above the attacker's feet, that a blow travels through. */
export function blowBand(f: Fighter): [number, number] {
  if (!f.atk) return [0, 0];
  return f.atk.low ? [f.y + 1, f.y + 4] : [f.y + 8, f.y + 11];
}

/** Does the blow of `from` (in its active frames) land on `to`? */
export function blowLands(from: Fighter, to: Fighter): boolean {
  const atk = from.atk;
  if (!atk) return false;
  const m = MOVES[atk.kind];
  if (atk.t < m.start || atk.t >= m.start + m.active) return false;
  if (atk.low && from.y > 0) return false;
  const gap = Math.abs(to.x - from.x) - BODY_W;
  if (gap > m.reach) return false;
  if ((to.x - from.x) * from.face < 0) return false;
  const [lo, hi] = blowBand(from);
  const bodyLo = to.y;
  const bodyHi = to.y + heightOf(to);
  return hi > bodyLo && lo < bodyHi;
}

function stepFighter(f: Fighter, other: Fighter, inp: Input): void {
  if (f.hp <= 0) {
    f.block = false;
    f.atk = null;
    return;
  }
  f.moved = false;
  if (f.stun > 0) f.stun--;
  if (f.inv > 0) f.inv--;
  const ground = f.y === 0;
  const free = f.stun === 0;
  // An attack in progress runs on.
  if (f.atk) {
    f.atk.t++;
    const m = MOVES[f.atk.kind];
    if (f.atk.t >= m.start + m.active + m.rec) f.atk = null;
  }
  if (free) {
    if (ground && !f.atk) f.face = other.x >= f.x ? 1 : -1;
    f.block = ground && !f.atk && inp.block;
    f.crouch = ground && !f.block && inp.down && !f.atk ? true : ground && f.atk ? f.crouch : false;
    if (ground && !f.block && !f.crouch && !f.atk && inp.up) {
      f.vy = JUMP_V;
      f.y = 0.001;
    }
    if (!f.atk && !f.block && (inp.punch || inp.kick)) {
      f.atk = { kind: inp.kick ? "kick" : "punch", low: f.crouch, t: 0, hit: false };
    }
    if (!f.block && !f.crouch && !(f.atk && ground)) {
      const sp = (ground ? SPEED : AIR_SPEED) * (f.spd ?? 1);
      if (inp.dx !== 0) {
        f.x += Math.sign(inp.dx) * sp;
        f.moved = ground;
      }
    }
  }
  if (f.y > 0) {
    f.y += f.vy;
    f.vy -= GRAV;
    if (f.y <= 0) {
      f.y = 0;
      f.vy = 0;
    }
  }
  // Keep inside the arena, and never overlap the other fighter on the floor.
  f.x = Math.min(ARENA_MAX, Math.max(ARENA_MIN, f.x));
}

function separate(a: Fighter, b: Fighter): void {
  const min = BODY_W - 1;
  if (a.y > 3 || b.y > 3) return;
  const d = b.x - a.x;
  if (Math.abs(d) < min) {
    const push = (min - Math.abs(d)) / 2;
    const s = d >= 0 ? 1 : -1;
    a.x -= s * push;
    b.x += s * push;
    a.x = Math.min(ARENA_MAX, Math.max(ARENA_MIN, a.x));
    b.x = Math.min(ARENA_MAX, Math.max(ARENA_MIN, b.x));
  }
}

function resolve(st: FightState, from: Fighter, to: Fighter): void {
  if (!from.atk || from.atk.hit || !blowLands(from, to) || to.inv > 0 || to.hp <= 0) return;
  from.atk.hit = true;
  const m = MOVES[from.atk.kind];
  const sx = to.x - from.face * (BODY_W / 2);
  const sy = to.y + (from.atk.low ? 3 : 9);
  // Blocking (facing the blow) stops it.
  if (to.block && to.y === 0) {
    to.x += from.face * 1;
    st.sparks.push({ x: sx, y: sy, life: 12, blocked: true });
    return;
  }
  to.hp -= 1;
  to.stun = 22;
  to.inv = 36;
  to.atk = null;
  to.block = false;
  to.x += from.face * (m.reach > 4 ? 3 : 2.2);
  to.x = Math.min(ARENA_MAX, Math.max(ARENA_MIN, to.x));
  st.sparks.push({ x: sx, y: sy, life: 14, blocked: false });
}

/** Advance the fight by one frame (1/60 s). */
export function stepFight(st: FightState, a: Input, b: Input): void {
  st.tick++;
  if (st.winner) {
    st.over++;
  }
  stepFighter(st.a, st.b, st.winner ? NO_INPUT : a);
  stepFighter(st.b, st.a, st.winner ? NO_INPUT : b);
  separate(st.a, st.b);
  if (!st.winner) {
    resolve(st, st.a, st.b);
    resolve(st, st.b, st.a);
    if (st.b.hp <= 0) st.winner = "a";
    else if (st.a.hp <= 0) st.winner = "b";
  }
  st.sparks = st.sparks.filter((s) => --s.life > 0);
}

/**
 * The owner's fighting: walks up to striking distance, then punches, kicks, ducks and blocks at random. Slow enough to beat:
 * it reacts to the player's blows only some of the time.
 */
export interface Brain {
  think: number;
  plan: "approach" | "wait" | "punch" | "kick" | "low" | "block" | "jump" | "back";
  hold: number;
}

export const newBrain = (): Brain => ({ think: 20, plan: "wait", hold: 0 });

export function brainInput(br: Brain, me: Fighter, foe: Fighter, rnd: () => number = Math.random): Input {
  const dist = Math.abs(foe.x - me.x) - BODY_W;
  const dir = foe.x >= me.x ? 1 : -1;
  const out: Input = { ...NO_INPUT };
  if (br.hold > 0) br.hold--;
  if (br.hold === 0 && --br.think <= 0) {
    br.think = 10 + Math.floor(rnd() * 14);
    const foeHits = !!foe.atk && foe.atk.t < MOVES[foe.atk.kind].start + 2 && dist < MOVES[foe.atk.kind].reach + 2;
    if (foeHits && rnd() < 0.4) {
      br.plan = "block";
      br.hold = 18;
    } else if (dist > 4.2) {
      br.plan = rnd() < 0.82 ? "approach" : "wait";
    } else {
      const r = rnd();
      br.plan = r < 0.28 ? "punch" : r < 0.46 ? "kick" : r < 0.6 ? "low" : r < 0.74 ? "block" : r < 0.82 ? "jump" : r < 0.92 ? "back" : "wait";
      if (br.plan === "block") br.hold = 16;
      if (br.plan === "back") br.hold = 14;
    }
  }
  switch (br.plan) {
    case "approach":
      out.dx = dir;
      break;
    case "punch":
      out.punch = true;
      br.plan = "wait";
      break;
    case "kick":
      out.kick = true;
      br.plan = "wait";
      break;
    case "low":
      out.down = true;
      out.punch = true;
      br.plan = "wait";
      break;
    case "block":
      out.block = true;
      break;
    case "jump":
      out.up = true;
      out.dx = dir;
      br.plan = "wait";
      break;
    case "back":
      out.dx = -dir;
      break;
    default:
      break;
  }
  return out;
}
