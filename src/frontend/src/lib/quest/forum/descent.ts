/**
 * Henry's side quest, the descent: 200 metres of canyon wall on a rope. The rules (all numbers in metres and seconds):
 *  - Hold Down to go down; the longer it is held, the faster he goes. Going slowly rests the grip, going fast loses it.
 *  - Small rocks give more grip than large ones. A spike only holds in a crack between two large rocks.
 *  - Crows with knives swoop in. They can only cut the rope when it is unprotected for 20 m (two levels of 10 m)
 *    between the climber and the top or his last held anchor. Otherwise they stab (1 hit point).
 *  - A hammer swing (or a torch swing) costs grip. A hit kills a crow that is stabbing, but a crow that goes for the rope
 *    sits out of reach of anything held in the hand: only a spike on the rope stops it. (Ranged weapons, when they come,
 *    are meant to reach those too.) The torch cannot be used with the hammer.
 *  - A cut rope drops him all the way to the canyon floor. A fall of 10 m costs 1 hit point, 20 m costs 3, 30 m costs 7 and
 *    40 m or more costs 10. A death on the wall (a fall, a stab, a slip) ends in a fall to the floor and the landing.
 * All of this is plain data and functions, so it can be played by a bot in tests.
 */
export const DEPTH = 200;
export const LEVEL = 10;
export const MAX_HP = 10;
export const SPIKES = 10;
/** How much unprotected rope lets a crow cut it: two levels. */
export const CUT_LENGTH = 20;

export type Seg = "large" | "small" | "crack";
export interface Segment {
  from: number;
  to: number;
  kind: Seg;
}

/** A tiny seeded random, so a wall is the same every frame. */
export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** The wall: every level of 10 m has one crack (2 m between two large rocks), the rest is large and small rock. */
export function makeWall(rnd: () => number): Segment[] {
  const out: Segment[] = [];
  for (let lv = 0; lv < DEPTH / LEVEL; lv++) {
    const base = lv * LEVEL;
    const crackAt = base + 1 + Math.floor(rnd() * 6);
    let d = base;
    while (d < base + LEVEL) {
      if (d === crackAt) {
        out.push({ from: d, to: d + 2, kind: "crack" });
        d += 2;
        continue;
      }
      const room = (d < crackAt ? crackAt : base + LEVEL) - d;
      if (room <= 0) break;
      const len = Math.min(room, 2 + Math.floor(rnd() * 4));
      out.push({ from: d, to: d + len, kind: rnd() < 0.5 ? "large" : "small" });
      d += len;
    }
  }
  return out;
}

export function segAt(wall: Segment[], depth: number): Segment {
  for (const s of wall) if (depth >= s.from && depth < s.to) return s;
  return wall[wall.length - 1];
}

export type Tool = "hammer" | "torch" | "chair";
export type CrowMode = "stab" | "cut";
export interface Crow {
  id: number;
  side: -1 | 1;
  mode: CrowMode;
  /** Seconds since it appeared. */
  t: number;
  state: "in" | "act" | "out" | "dead";
  /** Position relative to the climber, in screen pixels. */
  x: number;
  y: number;
  /** Seconds the crow has been dead (for the fall). */
  dead: number;
  /** True once its stab or cut has happened. */
  done: boolean;
}
export interface Anchor {
  depth: number;
  /** A spike in a crack holds for good; one in other rock pops out after a few seconds. */
  solid: boolean;
  age: number;
}

export interface Descent {
  wall: Segment[];
  depth: number;
  speed: number;
  grip: number;
  hp: number;
  spikes: number;
  tool: Tool;
  torchLit: boolean;
  /** 0 to 100: swinging the torch too often puts it out. */
  douse: number;
  anchors: Anchor[];
  crows: Crow[];
  nextCrow: number;
  /** Seconds left of a slip: he hangs and cannot move. */
  dangle: number;
  /** Seconds left of hammering in a spike. */
  anchoring: number;
  swingCool: number;
  /** A short text for the player: what just happened. */
  note: string;
  noteT: number;
  /** "play"; "falling" (he is falling to the floor and landing); "won" (at the bottom); "dead" (the landing is over). */
  phase: "play" | "falling" | "won" | "dead";
  /** The fall: where it began, how long it lasts, whether he dies at the end, and the time on the floor after landing. */
  fall: { from: number; dur: number; t: number; dies: boolean; hold: number; cut: boolean } | null;
  /** What happened at the bottom when he arrived by a fall (shown on the arrival card). */
  arrival: string;
  why: string;
  time: number;
  nextId: number;
  rnd: () => number;
  /** For the pictures: where the last swing went, and for how long. */
  swing: { x: number; y: number; t: number; hit: boolean; tool: Tool } | null;
}

/** The spikes are the ones the player still has, up to a full kit. */
export function newDescent(seed = Math.floor(Math.random() * 1e9), spikes = SPIKES): Descent {
  const rnd = rng(seed);
  return {
    wall: makeWall(rnd),
    depth: 0,
    speed: 0,
    grip: 100,
    hp: MAX_HP,
    spikes: Math.max(0, Math.min(SPIKES, spikes)),
    tool: "hammer",
    torchLit: true,
    douse: 0,
    anchors: [{ depth: 0, solid: true, age: 0 }],
    crows: [],
    nextCrow: 9,
    dangle: 0,
    anchoring: 0,
    swingCool: 0,
    note: "",
    noteT: 0,
    phase: "play",
    fall: null,
    arrival: "",
    why: "",
    time: 0,
    nextId: 1,
    rnd,
    swing: null,
  };
}

/** Hit points lost in a fall of this many metres. */
export function fallDamage(metres: number): number {
  return metres >= 40 ? 10 : metres >= 30 ? 7 : metres >= 20 ? 3 : metres >= 10 ? 1 : 0;
}

/** The depth at which the climber lies on the floor: his feet are on the ground at the foot of the wall. */
export const FLOOR_DEPTH = DEPTH - 1.3;

const say = (s: Descent, text: string) => {
  s.note = text;
  s.noteT = 3;
};

/** The deepest held anchor at or above the climber. */
export function lastAnchor(s: Descent): number {
  let a = 0;
  for (const k of s.anchors) if (k.depth <= s.depth + 0.01 && k.depth > a) a = k.depth;
  return a;
}
/** How much rope is unprotected between the climber and the top or his last held anchor. */
export const exposed = (s: Descent) => s.depth - lastAnchor(s);
export const cuttable = (s: Descent) => exposed(s) >= CUT_LENGTH;

/** Climber position on screen (pixels) and the scale: 6 pixels per metre. */
export const PX_PER_M = 6;

const VMAX = 3.2;
const SLOW = 1.3;

export interface Input {
  /** The Down button is held. */
  down: boolean;
}

/** Darkness at a depth, 0 (daylight) to 1 (black): it only really bites in the last 50 metres. */
export function darkness(depth: number): number {
  const k = Math.max(0, Math.min(1, (depth - 60) / 140));
  return 0.93 * k ** 1.6;
}

export function setTool(s: Descent, tool: Tool): boolean {
  if (s.phase !== "play") return false;
  if (tool === "torch" && !s.torchLit) {
    say(s, "The torch is out. It can only be relit on firm ground.");
    return false;
  }
  s.tool = tool;
  return true;
}

/** Hammer in a spike at the climber's place. */
export function anchor(s: Descent): boolean {
  if (s.phase !== "play" || s.anchoring > 0 || s.dangle > 0) return false;
  if (s.spikes <= 0) {
    say(s, "No spikes left.");
    return false;
  }
  const seg = segAt(s.wall, s.depth);
  s.spikes -= 1;
  s.anchoring = 1.2;
  s.speed = 0;
  const solid = seg.kind === "crack";
  s.anchors.push({ depth: s.depth, solid, age: 0 });
  say(s, solid ? "The spike bites between the two boulders." : "Loose rock. The spike will not hold for long.");
  return true;
}

/** A swing at a point near the climber (pixels from the climber). Returns true when it hit a crow. */
/** How long a swing of the tool takes, in seconds. */
export const SWING_TIME = 0.3;

/**
 * Swing at the nearest crow on one side (-1 left, 1 right): for the two side buttons, so a crow can be hit even when the
 * bars on a small screen hide it. With no crow to hit, it swings at the air on that side.
 */
export function swingSide(s: Descent, side: -1 | 1): boolean {
  let best: Crow | null = null;
  let bd = Infinity;
  for (const c of s.crows) {
    if (c.state === "dead" || c.mode === "cut") continue;
    if (Math.sign(c.x) !== side && Math.abs(c.x) > 6) continue;
    const d = Math.hypot(c.x, c.y);
    if (d < bd && d < 44) {
      best = c;
      bd = d;
    }
  }
  return best ? swingAt(s, best.x, best.y) : swingAt(s, side * 18, -4);
}

export function swingAt(s: Descent, x: number, y: number): boolean {
  if (s.phase !== "play" || s.swingCool > 0) return false;
  s.swingCool = 0.35;
  s.grip = Math.max(0, s.grip - (s.tool === "hammer" ? 6 : s.tool === "chair" ? 9 : 4));
  let hit = false;
  let best: Crow | null = null;
  let bd = 16;
  let cutter = false;
  for (const c of s.crows) {
    if (c.state === "dead") continue;
    // A crow at the rope is too high and too far along it to reach by hand.
    if (c.mode === "cut") {
      if (Math.hypot(c.x - x, c.y - y) < 22) cutter = true;
      continue;
    }
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < bd && Math.hypot(c.x, c.y) < 44) {
      best = c;
      bd = d;
    }
  }
  if (best) {
    best.state = "dead";
    best.dead = 0;
    hit = true;
  } else if (cutter) {
    say(s, "You cannot reach it from here. Only a spike on the rope will stop it.");
  }
  if (s.tool === "torch") {
    s.douse += 45;
    if (s.douse >= 100) {
      s.torchLit = false;
      s.tool = "hammer";
      s.douse = 0;
      say(s, "Too much swinging: the torch is out! You take the hammer.");
    }
  }
  s.swing = { x, y, t: SWING_TIME, hit, tool: s.tool };
  return hit;
}

function slip(s: Descent) {
  s.speed = 0;
  s.dangle = 4;
  s.grip = 25;
  s.depth = Math.min(DEPTH, s.depth + 3);
  s.hp -= 1;
  s.nextCrow = Math.min(s.nextCrow, 1.5);
  say(s, "You lose your footing and slip! You hang from the rope, and lose a hit point.");
  if (s.hp <= 0) die(s, "You fell too many times.");
}

function spawnCrow(s: Descent) {
  const side: -1 | 1 = s.rnd() < 0.5 ? -1 : 1;
  const mode: CrowMode = cuttable(s) ? "cut" : "stab";
  if (mode === "cut") say(s, "A crow is going for the rope! You cannot hit it. Hammer in a spike!");
  s.crows.push({ id: s.nextId++, side, mode, t: 0, state: "in", x: side * 110, y: -70 - s.rnd() * 20, dead: 0, done: false });
}

/** He falls to the canyon floor (no more control); with no hit points left he dies when he lands. */
function startFall(s: Descent, dies: boolean, cut: boolean) {
  const dist = Math.max(0, FLOOR_DEPTH - s.depth);
  s.phase = "falling";
  s.speed = 0;
  s.anchoring = 0;
  s.swing = null;
  s.fall = { from: s.depth, dur: Math.min(3.4, 0.8 + Math.sqrt(dist) / 7), t: 0, dies, hold: 0, cut };
}

function die(s: Descent, why: string) {
  s.why = why;
  startFall(s, true, false);
}

/** The fall to the floor: the time it takes is the animation; then he lies there a moment. */
function stepFall(s: Descent, dt: number) {
  const f = s.fall;
  if (!f) {
    s.phase = s.hp > 0 ? "won" : "dead";
    return;
  }
  s.time += dt;
  if (f.t < f.dur) {
    f.t = Math.min(f.dur, f.t + dt);
    const k = f.t / f.dur;
    s.depth = f.from + (FLOOR_DEPTH - f.from) * k * k;
  } else {
    s.depth = FLOOR_DEPTH;
    f.hold += dt;
    if (f.hold > (f.dies ? 2.2 : 1.1)) {
      s.phase = f.dies ? "dead" : "won";
      if (!f.dies) s.depth = DEPTH;
    }
  }
}

export function step(s: Descent, dt: number, input: Input) {
  if (s.phase === "falling") {
    stepFall(s, dt);
    return;
  }
  if (s.phase !== "play") return;
  s.time += dt;
  s.swingCool = Math.max(0, s.swingCool - dt);
  if (s.swing) s.swing.t -= dt;
  if (s.swing && s.swing.t <= 0) s.swing = null;
  s.noteT = Math.max(0, s.noteT - dt);
  s.douse = Math.max(0, s.douse - 25 * dt);

  // Anchors in loose rock pop out.
  for (const a of s.anchors) a.age += dt;
  const before = s.anchors.length;
  s.anchors = s.anchors.filter((a) => a.solid || a.age < 5);
  if (s.anchors.length < before) say(s, "A spike pops out of the loose rock!");

  const seg = segAt(s.wall, s.depth);
  const smallRock = seg.kind === "small";
  if (s.dangle > 0) {
    s.dangle -= dt;
    s.speed = 0;
    s.grip = Math.min(60, s.grip + 12 * dt);
    if (s.dangle <= 0 && s.hp > 0) say(s, "You find your grip again.");
  } else if (s.anchoring > 0) {
    s.anchoring -= dt;
    s.speed = 0;
    s.grip = Math.min(100, s.grip + 8 * dt);
  } else {
    // Speed: ramps up while Down is held, and drops away when it is let go.
    if (input.down) s.speed = Math.min(VMAX, s.speed + 2.2 * dt);
    else s.speed = Math.max(0, s.speed - 6 * dt);
    s.depth = Math.min(DEPTH, s.depth + s.speed * dt);
    const mult = smallRock ? 0.55 : 1;
    const regen = smallRock ? 22 : 11;
    if (s.speed <= SLOW) s.grip = Math.min(100, s.grip + regen * (1 - s.speed / SLOW) * dt);
    else s.grip = Math.max(0, s.grip - (s.speed - SLOW) * 15 * mult * dt);
    if (s.grip <= 0 && s.speed > 0) slip(s);
  }
  if (s.depth >= DEPTH) {
    s.phase = "won";
    return;
  }

  // Crows.
  s.nextCrow -= dt;
  if (s.nextCrow <= 0 && s.crows.filter((c) => c.state !== "dead").length < (s.depth > 120 ? 2 : 1) && s.depth > 8) {
    spawnCrow(s);
    s.nextCrow = (5 + s.rnd() * 4) * (1 - 0.3 * (s.depth / DEPTH));
  }
  for (const c of s.crows) {
    c.t += dt;
    if (c.state === "dead") {
      c.dead += dt;
      c.y += 60 * dt;
      continue;
    }
    // Target: beside the climber (stab) or on the rope a little above him (cut).
    const tx = c.mode === "cut" ? c.side * 4 : c.side * 14;
    const ty = c.mode === "cut" ? -28 : -8;
    if (c.state === "in") {
      const k = Math.min(1, dt * 2.4);
      c.x += (tx - c.x) * k;
      c.y += (ty - c.y) * k;
      if (Math.hypot(c.x - tx, c.y - ty) < 3) {
        c.state = "act";
        c.t = 0;
      }
    } else if (c.state === "act") {
      c.x = tx + Math.sin(c.t * 14) * 1;
      c.y = ty + Math.sin(c.t * 9) * 1.5;
      if (c.mode === "stab" && c.t > 0.8 && !c.done) {
        c.done = true;
        s.hp -= 1;
        say(s, "The crow stabs you!");
        c.state = "out";
        c.t = 0;
        if (s.hp <= 0) die(s, "The crows were too much.");
      } else if (c.mode === "cut" && c.t > 1.4 && !c.done) {
        c.done = true;
        // Is the rope still unprotected? The cut only works if so.
        if (cuttable(s)) {
          // The rope is cut: he falls all the way to the floor.
          const fall = Math.max(0, DEPTH - s.depth);
          const loss = fallDamage(fall);
          s.hp -= loss;
          s.arrival = `The rope was cut! You fell ${Math.round(fall)} m and lost ${loss} hit ${loss === 1 ? "point" : "points"}.`;
          if (s.hp <= 0) {
            s.why = "The fall was too far.";
            startFall(s, true, true);
          } else {
            startFall(s, false, true);
          }
          return;
        }
        c.state = "out";
        c.t = 0;
      }
    } else if (c.state === "out") {
      c.x += c.side * 70 * dt;
      c.y -= 40 * dt;
    }
  }
  s.crows = s.crows.filter((c) => !(c.state === "dead" && c.dead > 1) && !(c.state === "out" && c.t > 1.5));
}
