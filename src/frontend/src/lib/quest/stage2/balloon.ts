/**
 * Stage 2, level 4.1: the hot-air balloon. Pure rules, no drawing.
 *
 * The world has three axes. `x` is forward (towards the landing area on the beach), `y` is sideways (negative = left =
 * the city, positive = right = the sea, the beach is the strip between) and `z` is the height. Winds blow along x and
 * y and change with height and time: the higher, the stronger and the more chaotic. The balloon has a limited tank of
 * propane. The player sees the same world through three views (side, top, front); see balloon-art.ts.
 *
 * Hazards: seagulls that carry crabs and aim for the ropes, skyscrapers over the city, sharks that jump over the sea.
 * Prizes: spells floating in the air (tiers B, S, A, M, OP). The ropes pick a spell up, the balloon bounces it away and
 * the basket knocks it down.
 */

export const ZMAX = 110;
export const XEND = 2400;
/** Half the length of the landing area, which is unmarked: Jalca Unchained's balloon shows where it is. */
export const ZONE_HALF = 55;
export const BEACH_HALF = 22;
/** The farthest the balloon can go to the right (sea) and to the left (city). */
export const YMAX = 170;
export const YMIN = -330;
/**
 * The beach is an arc of this radius, curving towards the city. The air carries the balloon round the bay at a steady
 * speed, so a balloon on the inside (over the city) goes round in less time than one over the sea. The sim keeps the
 * "unrolled" coordinates: x is the distance along the beach, y the distance from it (negative = the city side).
 */
export const COAST_R = 2000;
export const TANK = 140;
export const ROPES = 4;
export const BASKET_HP = 3;

export type Terrain = "city" | "beach" | "sea";
export function terrainAt(y: number): Terrain {
  return y < -BEACH_HALF ? "city" : y > BEACH_HALF ? "sea" : "beach";
}

/** A small seeded random generator, so the world is the same however often it is drawn. */
export function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Building {
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
}

export interface Orb {
  id: number;
  tier: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  state: "air" | "bounced" | "fall" | "got" | "gone";
  t: number;
}

export interface Gull {
  id: number;
  x: number;
  y: number;
  z: number;
  aimY: number;
  aimZ: number;
  aimT: number;
  state: "fly" | "flee" | "dead";
  vz: number;
  t: number;
}

export interface Shark {
  id: number;
  x: number;
  y: number;
  state: "idle" | "warn" | "jump" | "cool";
  t: number;
  bit: boolean;
}

export interface Rival {
  x: number;
  y: number;
  z: number;
  /** away: out of sight. glimpse: seen in the distance. descend: coming down. landed: on the ground, a puff of dust. gone. */
  phase: "away" | "glimpse" | "descend" | "landed" | "gone";
  t: number;
  /** How clearly it can be seen (it comes out of the cloud and goes back in). */
  alpha: number;
  /** Which glimpse windows have been announced. */
  seen: number;
}

export type EndKind = "landed" | "missed" | "sea" | "city";

/** The analog stick: x from -1 (left) to 1 (right), y from -1 (sink) to 1 (climb). How far it is pushed is how hard. */
export interface Input {
  x: number;
  y: number;
}

export type FlashKind = "snip" | "bite" | "smash" | "caught" | "bounce" | "drop" | "crash";

export interface BalloonState {
  t: number;
  phase: "play" | "end";
  end: EndKind | null;
  endNote: string;
  endT: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** What the wind is doing to the balloon right now. */
  windU: number;
  windV: number;
  propane: number;
  burning: boolean;
  /** How hard the burner is firing, 0..1. */
  burnPower: number;
  ropes: number;
  basket: number;
  hitCd: number;
  /** The hand is busy (after a grab or an empty swipe) for this long. */
  grabCd: number;
  launched: boolean;
  /** The landing area (it is on the beach and never drawn): its middle and its ends. */
  zoneC: number;
  zoneA: number;
  zoneB: number;
  /** Jalca Unchained's balloon, which went before and lands on the landing area. */
  rival: Rival;
  /** Tiers (0..4) of the spells the ropes have picked up. */
  caught: number[];
  orbs: Orb[];
  gulls: Gull[];
  sharks: Shark[];
  buildings: Building[];
  gullTimer: number;
  nextId: number;
  note: string;
  noteT: number;
  rnd: () => number;
  /** Little events that just happened, for the art to flash. */
  flashes: { kind: FlashKind; t: number }[];
}

// ---------------------------------------------------------------- the wind

/** How much the wind varies around its steady forward drift, at a height. Low down it is calm. */
export function windPower(z: number): number {
  const h = Math.max(0, Math.min(1, z / ZMAX));
  return 3 + 27 * h ** 1.6;
}

/** The steady forward drift of the air: the balloon always tends forward. */
export function windDrift(z: number): number {
  const h = Math.max(0, Math.min(1, z / ZMAX));
  return 14 + 14 * h;
}

/** How wide each forward/backward band is, and how fast the bands drift sideways, at a height. */
export function windBand(z: number): { wave: number; drift: number } {
  const h = Math.max(0, Math.min(1, z / ZMAX));
  return { wave: 190 - 60 * h, drift: 0.05 + 0.3 * h ** 1.5 };
}

/** Forward (u) and sideways (v, positive = towards the sea) wind at a place and time. */
export function wind(x: number, y: number, z: number, t: number): { u: number; v: number } {
  const h = Math.max(0, Math.min(1, z / ZMAX));
  const A = windPower(z);
  const { wave, drift } = windBand(z);
  const u = (COAST_R / (COAST_R + y)) * (windDrift(z) + A * Math.sin((2 * Math.PI * y) / wave + z * 0.09 + drift * t));
  const v = 0.3 * A * Math.sin((2 * Math.PI * x) / 560 + 0.04 * t * (1 + 2 * h) + z * 0.04 + 1.3);
  return { u, v };
}

// ---------------------------------------------------------------- making the world

const TIERS = [0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 3, 4];

export function newBalloon(seed = Math.floor(Math.random() * 1e9)): BalloonState {
  const rnd = mulberry(seed);
  const buildings: Building[] = [];
  for (let x = 0; x < XEND + 40; x += 26) {
    for (let y = -34; y > YMIN - 20; y -= 26) {
      if (rnd() < 0.12) continue;
      const depth = Math.min(1, (-y - BEACH_HALF) / 300);
      const h = 14 + rnd() * 34 + depth * 40 * rnd();
      buildings.push({ x: x + (rnd() - 0.5) * 6, y: y + (rnd() - 0.5) * 4, w: 14 + rnd() * 6, d: 14 + rnd() * 6, h });
    }
  }
  const orbs: Orb[] = [];
  let id = 1;
  for (const tier of TIERS) {
    const r = rnd() * 6.2;
    const region = r < 1 ? "beach" : r < 3.6 ? "sea" : "city";
    const y = region === "beach" ? (rnd() * 2 - 1) * BEACH_HALF * 0.85 : region === "sea" ? 32 + rnd() * 120 : -(32 + rnd() * 270);
    const x = 100 + rnd() * 1850;
    let z = 12 + rnd() * 88;
    if (region === "city") {
      let top = 0;
      for (const b of buildings) if (Math.abs(b.x - x) < b.w / 2 + 10 && Math.abs(b.y - y) < b.d / 2 + 10) top = Math.max(top, b.h);
      z = Math.max(z, top + 8);
    }
    orbs.push({ id: id++, tier, x, y, z, vx: 0, vy: 0, vz: 0, state: "air", t: 0 });
  }
  const zoneC = 1950 + rnd() * 300;
  const sharks: Shark[] = [];
  for (let i = 0; i < 32; i++) sharks.push({ id: i, x: 60 + rnd() * 2000, y: 34 + rnd() * 110, state: "idle", t: 0, bit: false });
  return {
    t: 0,
    phase: "play",
    end: null,
    endNote: "",
    endT: 0,
    x: 24,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    windU: 0,
    windV: 0,
    propane: TANK,
    burning: false,
    burnPower: 0,
    ropes: ROPES,
    basket: BASKET_HP,
    hitCd: 0,
    grabCd: 0,
    launched: false,
    zoneC,
    zoneA: zoneC - ZONE_HALF,
    zoneB: zoneC + ZONE_HALF,
    rival: { x: 0, y: 0, z: 80, phase: "away", t: 0, alpha: 0, seen: 0 },
    caught: [],
    orbs,
    gulls: [],
    sharks,
    buildings,
    gullTimer: 12,
    nextId: 1000,
    note: "Hold up to fire the burner and rise.",
    noteT: 6,
    rnd,
    flashes: [],
  };
}

// ---------------------------------------------------------------- the rules

/** How fast the burner uses propane while climbing, and while only holding the height. */
export const climbBurn = (z: number) => 2.6 * (1 + 0.9 * (z / ZMAX));
export const hoverBurn = (z: number) => 0.8 * (1 + 0.45 * (z / ZMAX));

const CLIMB = 18;
const VENT = -22;
const SINK = -9;
const STEER = 14;
export const TIER_LABEL = ["basic", "skilled", "advanced", "mastery", "OP"];
export const TIER_LETTER = ["B", "S", "A", "M", "OP"];

function say(s: BalloonState, text: string, secs = 3) {
  s.note = text;
  s.noteT = secs;
}

function finish(s: BalloonState, kind: EndKind, note: string) {
  if (s.phase === "end") return;
  s.phase = "end";
  s.end = kind;
  s.endNote = note;
  s.endT = 0;
}

/** The balloon comes down at the ground where it is. */
function touchdown(s: BalloonState) {
  const ter = terrainAt(s.y);
  if (ter === "sea") finish(s, "sea", "The balloon came down in the sea.");
  else if (ter === "city") finish(s, "city", "The balloon came down in the city.");
  else if (s.x >= s.zoneA && s.x <= s.zoneB) finish(s, "landed", "You touch down where Jalca Unchained landed.");
  else finish(s, "missed", s.x < s.zoneA ? "You came down short of where Jalca Unchained landed." : "You came down beyond where Jalca Unchained landed.");
}

export function stepBalloon(s: BalloonState, dt: number, inp: Input): void {
  s.t += dt;
  if (s.noteT > 0) s.noteT -= dt;
  s.flashes = s.flashes.filter((f) => s.t - f.t < 0.8);
  if (s.phase === "end") {
    s.endT += dt;
    return;
  }
  s.hitCd = Math.max(0, s.hitCd - dt);
  s.grabCd = Math.max(0, s.grabCd - dt);

  // --- the burner and the height
  const hasGas = s.propane > 0;
  const dead = (v: number) => (Math.abs(v) < 0.12 ? 0 : Math.sign(v) * ((Math.abs(v) - 0.12) / 0.88));
  const ay = dead(inp.y);
  const ax = dead(inp.x);
  let target = hasGas ? 0 : SINK;
  s.burning = false;
  s.burnPower = 0;
  if (ay < 0) target = VENT * -ay;
  else if (ay > 0 && hasGas && s.z < ZMAX) {
    target = CLIMB * ay;
    s.burning = true;
    s.burnPower = ay;
    s.propane -= climbBurn(s.z) * ay * dt;
  } else if (hasGas) {
    s.propane -= hoverBurn(s.z) * dt;
  }
  if (s.propane < 0) s.propane = 0;
  if (!s.launched && s.z <= 0 && target < 0) target = 0;
  s.vz += (target - s.vz) * Math.min(1, 5 * dt);
  s.z += s.vz * dt;
  if (s.z > ZMAX) {
    s.z = ZMAX;
    s.vz = Math.min(0, s.vz);
  }
  if (s.propane <= 0 && s.launched && s.note !== EMPTY_NOTE) say(s, EMPTY_NOTE, 5);

  // --- the wind and the steering
  const w = wind(s.x, s.y, s.z, s.t);
  s.windU = w.u;
  s.windV = w.v;
  const k = Math.min(1, 1.2 * dt);
  s.vx += (w.u - s.vx) * k;
  s.vy += (w.v - s.vy) * k;
  const steer = ax;
  s.x = Math.max(0, s.x + s.vx * dt);
  s.y = Math.max(YMIN, Math.min(YMAX, s.y + (s.vy + steer * STEER) * dt));
  if (!s.launched && s.z > 4) s.launched = true;
  if (!s.launched) {
    s.x = Math.min(s.x, 28);
    s.vx = 0;
  }

  // --- skyscrapers
  if (s.y < -BEACH_HALF + 14) {
    for (const b of s.buildings) {
      if (Math.abs(b.x - s.x) > b.w / 2 + 5 || Math.abs(b.y - s.y) > b.d / 2 + 5) continue;
      if (s.z < b.h - 1 && s.launched) {
        if (!hasGas) {
          s.flashes.push({ kind: "crash", t: s.t });
          finish(s, "city", "With the tank empty, you could not clear the roofs.");
          return;
        }
        if (s.hitCd <= 0) {
          s.hitCd = 1.2;
          s.basket -= 1;
          s.vz = 24;
          s.vx = -14;
          s.flashes.push({ kind: "crash", t: s.t });
          say(s, "The basket scrapes a skyscraper!");
        }
      }
    }
  }

  // --- sharks
  for (const sh of s.sharks) {
    sh.t += dt;
    const near = Math.abs(sh.x - s.x) < 30 && Math.abs(sh.y - s.y) < 16 && s.z < 22 && terrainAt(s.y) === "sea";
    if (sh.state === "idle" && near) {
      sh.state = "warn";
      sh.t = 0;
      sh.bit = false;
    } else if (sh.state === "warn" && sh.t > 0.8) {
      sh.state = "jump";
      sh.t = 0;
    } else if (sh.state === "jump") {
      const arc = Math.sin(Math.min(1, sh.t / 0.8) * Math.PI) * 26;
      if (!sh.bit && Math.hypot(sh.x - s.x, sh.y - s.y) < 8 && Math.abs(arc - s.z) < 9 && s.hitCd <= 0) {
        sh.bit = true;
        s.hitCd = 1.2;
        s.basket -= 1;
        s.flashes.push({ kind: "bite", t: s.t });
        say(s, "A shark takes a bite out of the basket!");
      }
      if (sh.t > 0.8) {
        sh.state = "cool";
        sh.t = 0;
      }
    } else if (sh.state === "cool" && sh.t > 5) sh.state = "idle";
  }

  // --- seagulls with crabs
  s.gullTimer -= dt;
  if (s.gullTimer <= 0) {
    if (s.launched && s.gulls.filter((g) => g.state === "fly").length < 3) {
      s.gullTimer = 8 + s.rnd() * 5;
      s.gulls.push({
        id: s.nextId++,
        x: s.x + 190,
        y: s.y + (s.rnd() - 0.5) * 30,
        z: Math.max(8, Math.min(ZMAX - 6, s.z + (s.rnd() - 0.5) * 50)),
        aimY: s.y,
        aimZ: s.z + 7,
        aimT: 0,
        state: "fly",
        vz: 0,
        t: 0,
      });
    } else s.gullTimer = 2;
  }
  for (const g of s.gulls) {
    g.t += dt;
    if (g.state === "dead") {
      g.vz -= 60 * dt;
      g.z += g.vz * dt;
      g.x -= 6 * dt;
      continue;
    }
    if (g.state === "fly") {
      g.aimT -= dt;
      if (g.aimT <= 0) {
        g.aimT = 0.4;
        g.aimY = s.y;
        g.aimZ = s.z + 7;
      }
      g.x -= 34 * dt;
      g.y += Math.max(-16, Math.min(16, (g.aimY - g.y) * 2.2)) * dt;
      g.vz = Math.max(-26, Math.min(26, (g.aimZ - g.z) * 3));
      g.z += g.vz * dt;
      if (s.launched) {
        const dh = Math.hypot(g.x - s.x, g.y - s.y);
        const dz = g.z - s.z;
        if (dh < 9 && dz > -6 && dz < 32) {
          if (dz < 3) {
            g.state = "dead";
            g.vz = 0;
            s.flashes.push({ kind: "smash", t: s.t });
            say(s, "A gull flies into the basket and tumbles away.");
          } else if (dz <= 11) {
            g.state = "flee";
            s.ropes -= 1;
            s.flashes.push({ kind: "snip", t: s.t });
            say(s, s.ropes > 0 ? "A crab snips a rope!" : "The last rope is cut!");
          } else {
            g.state = "dead";
            g.vz = 0;
            s.flashes.push({ kind: "smash", t: s.t });
            say(s, "A gull bounces off the balloon.");
          }
        }
      }
    } else {
      g.x -= 20 * dt;
      g.z += 22 * dt;
      g.y += (g.y > s.y ? 8 : -8) * dt;
    }
  }
  s.gulls = s.gulls.filter((g) => g.x > s.x - 70 && g.z > -5 && g.z < ZMAX + 40 && g.t < 40);

  // --- the floating spells
  for (const o of s.orbs) {
    if (o.state === "got" || o.state === "gone") continue;
    o.t += dt;
    if (o.state === "fall") {
      o.vz -= 70 * dt;
      o.z += o.vz * dt;
      if (o.z <= 0) o.state = "gone";
      continue;
    }
    if (o.state === "bounced") {
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.z += o.vz * dt;
      const d = Math.max(0, 1 - 1.4 * dt);
      o.vx *= d;
      o.vy *= d;
      o.vz *= d;
      o.z = Math.max(6, Math.min(ZMAX + 5, o.z));
      if (o.t > 0.9) o.state = "air";
      continue;
    }
    const dh = Math.hypot(o.x - s.x, o.y - s.y);
    const dz = o.z - s.z;
    if (dz >= -4 && dz < 3 && dh < 6) {
      o.state = "fall";
      o.vz = -10;
      s.flashes.push({ kind: "drop", t: s.t });
      say(s, "The basket knocked a spell out of the sky.");
    } else if (dz > 11 && dz <= 30 && dh < 12) {
      const dx = o.x - s.x;
      const dy = o.y - s.y;
      const n = Math.max(0.01, Math.hypot(dx, dy));
      o.state = "bounced";
      o.t = 0;
      o.vx = (dx / n) * 34 + s.vx * 0.5;
      o.vy = (dy / n) * 34;
      o.vz = 14;
      s.flashes.push({ kind: "bounce", t: s.t });
      say(s, "The balloon bounced a spell away.");
    }
  }

  stepRival(s, dt);

  // --- the ending
  if (s.ropes <= 0 || s.basket <= 0) {
    const why = s.ropes <= 0 ? "With every rope cut, the basket fell." : "The basket broke apart.";
    const ter = terrainAt(s.y);
    if (ter === "beach") finish(s, "missed", `${why} It dropped onto the beach.`);
    else finish(s, ter, why);
    return;
  }
  if (s.launched && s.z <= 0) {
    s.z = 0;
    touchdown(s);
    return;
  }
  if (s.x >= XEND) finish(s, "missed", "The wind carried you far past the landing area.");
}

const EMPTY_NOTE = "The tank is empty. Steer and glide down.";

// ---------------------------------------------------------------- Jalca Unchained's balloon

/** Where along the course (the player's x) Jalca Unchained's balloon can be glimpsed in the distance. */
const GLIMPSES: [number, number][] = [
  [380, 560],
  [1000, 1180],
];

const ease = (u: number) => u * u * (3 - 2 * u);

function stepRival(s: BalloonState, dt: number) {
  const r = s.rival;
  if (r.phase === "gone") return;
  if (r.phase === "away" || r.phase === "glimpse") {
    if (s.x >= s.zoneC - 700) {
      // It is time: it comes out of the clouds high above the beach and starts to descend towards the landing area.
      r.phase = "descend";
      r.t = 0;
      r.x = s.zoneC - 180;
      r.y = 0;
      r.z = 78;
      r.alpha = 0;
      say(s, "Far ahead, a balloon is coming down.", 6);
      return;
    }
    let inside = -1;
    for (let i = 0; i < GLIMPSES.length; i++) if (s.x >= GLIMPSES[i][0] && s.x <= GLIMPSES[i][1]) inside = i;
    if (inside >= 0) {
      r.phase = "glimpse";
      r.t += dt;
      r.x = s.x + 480;
      r.y = 60 * Math.sin(r.t * 0.35 + inside * 2);
      r.z = 74 + 8 * Math.sin(r.t * 0.5);
      const [a, b] = GLIMPSES[inside];
      const edge = Math.min(s.x - a, b - s.x) / 50;
      r.alpha = Math.max(0, Math.min(0.9, edge));
      if (r.seen <= inside && r.alpha > 0.5) {
        r.seen = inside + 1;
        say(s, inside === 0 ? "A balloon in the distance. Jalca Unchained?" : "There it is again, far ahead.", 5);
      }
    } else {
      r.phase = "away";
      r.alpha = Math.max(0, r.alpha - dt);
    }
    return;
  }
  r.t += dt;
  if (r.phase === "descend") {
    r.alpha = Math.min(1, r.t / 1.5);
    const u = Math.min(1, r.t / 11);
    r.x = s.zoneC - 180 + 180 * ease(u);
    r.z = 78 * (1 - ease(u) * 0.97) * (1 - u * 0.0);
    if (u >= 1) {
      r.phase = "landed";
      r.t = 0;
      r.z = 0;
      r.x = s.zoneC;
    }
  } else if (r.phase === "landed") {
    r.z = 0;
    if (r.t > 4) r.phase = "gone";
  }
}

// ---------------------------------------------------------------- grabbing a spell with the hand

/** The most the hand can reach, sideways and ahead, and how high or low. */
export const REACH_MIN = 3;
export const REACH_MAX = 26;

/**
 * The player taps a spell. If it is close enough, the hand grabs it. Returns "got", "far" (an empty swipe: not close
 * enough) or "busy" (the hand is still on its way back).
 */
export function tryGrab(s: BalloonState, o: Orb | null): "got" | "far" | "busy" {
  if (s.phase !== "play" || s.grabCd > 0) return "busy";
  s.grabCd = 0.7;
  if (o && (o.state === "air" || o.state === "bounced")) {
    const dx = o.x - s.x;
    const dh = Math.hypot(dx, o.y - s.y);
    const dz = o.z - s.z;
    if (dx >= -4 && dh >= REACH_MIN && dh <= REACH_MAX && dz >= -4 && dz <= 16) {
      o.state = "got";
      s.caught.push(o.tier);
      s.flashes.push({ kind: "caught", t: s.t });
      say(s, `You grabbed a ${TIER_LABEL[o.tier]} spell!`);
      return "got";
    }
  }
  say(s, "Your hand closes on empty air.", 1.6);
  return "far";
}
