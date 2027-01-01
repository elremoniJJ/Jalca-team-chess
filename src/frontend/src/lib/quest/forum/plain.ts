/**
 * The Snake Plain: the map north of the canyon road's crossroads. A wide grey plain cut by long ridges of rock, so
 * the hero must wind his way from the south edge to a locked box the size of a house at the far end. Flying snakes
 * hunt him on the way: first their shadows circle him, then one dives.
 *
 * Fear freezes the hero. The Orc horn (used from the bag) gives a minute of courage. With courage and a weapon in
 * hand he can strike the diving snake; otherwise it bites. At one hit point he runs back to the crossroads.
 */
import { drawSorted } from "./dance";
import { COURAGE_SECONDS, courageLeft, drawCourageAura, giveCourage } from "./courage";
import { LOOKS, drawPerson, hash, makeFog, mk, vnoise, type Cvs, type Look } from "./art";
import { TONES, VIEW_H, VIEW_W, type TimeOfDay, timeOfDayAt } from "./scene";
import { TS } from "./world";
import { drawItem } from "../inventory-art";
import { drawPal } from "./companions";
import { Robot, drawRobot } from "./hero-power";
import { invulnerable, lethalRadius, partyActive } from "../powers";
import type { ItemId } from "../inventory";

export const PW = 30;
export const PH = 100;
export const PLAIN_START = { r: PH - 2, c: 15 };
/** The box: tiles it covers, and the tile in front of it. */
export const BOX = { r0: 4, r1: 8, c0: 12, c1: 18 };
export const BOX_DOOR = { r: 9, c: 15 };
export const HERO_MAX = 7;
export const COURAGE_TIME = COURAGE_SECONDS;
/** What can be swung at a diving snake. */
export const WEAPONS: ItemId[] = ["hammer", "torch", "lantern", "chair", "waifu"];
const SHADOW_TIME = 2.6;
const DIVE_TIME = 0.95;
const WAIFU_SHOUTS = ["Take that, snake!", "Got you!", "Stay away from us!"];

/** The opening of the box: the locks drop off one by one, the lid lifts, cowlevel and Spoon speak, climb out and talk to the hero. */
interface RelStep {
  k: "locks" | "lid" | "say" | "climb" | "leave";
  dur?: number;
  who?: "cow" | "spoon";
  text?: string;
}
const LOCK_GAP = 0.8;
const LOCK_FALL = 0.9;
const REL_STEPS: RelStep[] = [
  { k: "locks", dur: 4 * LOCK_GAP + LOCK_FALL + 0.6 },
  { k: "lid", dur: 1.4 },
  { k: "say", who: "cow", text: "Oh, Spoon! It really is you! I thought you was own-Lee in my image-nation!" },
  { k: "say", who: "spoon", text: "That's okay. I think we've been freed. Let's climb out." },
  { k: "climb", dur: 3.8 },
  { k: "say", who: "cow", text: "I'm hungry." },
  { k: "say", who: "spoon", text: "Let's first thank our adventuring player, then get back to town." },
  { k: "say", who: "cow", text: "Thanks advent churner!" },
  { k: "say", who: "spoon", text: "Thanks for your help! Hope to see you around town, soon!" },
  { k: "say", who: "cow", text: "He's my flavor-right advent-churner, but you know what, Spoon? You're still my flavor-right fry-end." },
  { k: "leave", dur: 2.4 },
];

export interface PlainMap {
  /** 0 rock, 1 open ground. */
  kind: Uint8Array;
  walkable: Uint8Array;
}

/** A few rock outcrops scattered over the open plain. There are no paths: the hero walks round them wherever he likes. */
export const OUTCROPS: { r: number; c: number; rad: number }[] = (() => {
  const out: { r: number; c: number; rad: number }[] = [];
  for (let r = 17; r < PH - 9; r += 6) {
    for (const k of [0, 1]) {
      out.push({
        r: r + Math.floor(hash(r, k, 113) * 3) - 1,
        c: 3 + Math.floor(hash(r, k, 111) * 24),
        rad: 1.1 + hash(r, k, 112) * 1.3,
      });
    }
  }
  return out;
})();

export function buildPlain(): PlainMap {
  const kind = new Uint8Array(PW * PH).fill(1);
  const set = (r: number, c: number, v: number) => {
    if (r >= 0 && c >= 0 && r < PH && c < PW) kind[r * PW + c] = v;
  };
  for (let r = 0; r < PH; r++) {
    set(r, 0, 0);
    set(r, PW - 1, 0);
  }
  for (let c = 0; c < PW; c++) set(0, c, 0);
  for (let c = 0; c < PW; c++) if (c < 13 || c > 17) set(PH - 1, c, 0);
  for (const o of OUTCROPS) {
    for (let r = o.r - 4; r <= o.r + 4; r++) {
      for (let c = o.c - 4; c <= o.c + 4; c++) {
        const d = Math.hypot(r - o.r, (c - o.c) * 0.8);
        if (d < o.rad * (0.7 + 0.6 * hash(r, c, 91))) set(r, c, 0);
      }
    }
  }
  // The box.
  for (let r = BOX.r0; r <= BOX.r1; r++) for (let c = BOX.c0; c <= BOX.c1; c++) set(r, c, 0);
  // A few single boulders, never near the start or the box.
  for (let r = BOX.r1 + 4; r < PLAIN_START.r - 2; r++) {
    for (let c = 2; c < PW - 2; c++) {
      if (kind[r * PW + c] === 1 && hash(r, c, 93) > 0.985) set(r, c, 0);
    }
  }
  // Any little pocket of open ground that the hero could never walk into is filled in with rock.
  const seen = new Uint8Array(PW * PH);
  const q: number[] = [PLAIN_START.r * PW + PLAIN_START.c];
  seen[q[0]] = 1;
  for (let i = 0; i < q.length; i++) {
    const r = Math.floor(q[i] / PW), c = q[i] % PW;
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const rr = r + dr, cc = c + dc;
      if (rr < 0 || cc < 0 || rr >= PH || cc >= PW || seen[rr * PW + cc] || kind[rr * PW + cc] !== 1) continue;
      seen[rr * PW + cc] = 1;
      q.push(rr * PW + cc);
    }
  }
  for (let i = 0; i < kind.length; i++) if (kind[i] === 1 && !seen[i]) kind[i] = 0;
  const walkable = new Uint8Array(PW * PH);
  for (let i = 0; i < kind.length; i++) walkable[i] = kind[i];
  return { kind, walkable };
}

export function plainPath(m: PlainMap, a: { r: number; c: number }, b: { r: number; c: number }): { r: number; c: number }[] {
  const key = (r: number, c: number) => r * PW + c;
  if (b.r < 0 || b.c < 0 || b.r >= PH || b.c >= PW || !m.walkable[key(b.r, b.c)]) return [];
  const prev = new Map<number, number>([[key(a.r, a.c), -1]]);
  const q = [{ r: a.r, c: a.c }];
  for (let i = 0; i < q.length; i++) {
    const p = q[i];
    if (p.r === b.r && p.c === b.c) break;
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const r = p.r + dr, c = p.c + dc;
      if (r < 0 || c < 0 || r >= PH || c >= PW) continue;
      const k = key(r, c);
      if (prev.has(k) || !m.walkable[k]) continue;
      prev.set(k, key(p.r, p.c));
      q.push({ r, c });
    }
  }
  if (!prev.has(key(b.r, b.c))) return [];
  const out: { r: number; c: number }[] = [];
  let k = key(b.r, b.c);
  while (k !== key(a.r, a.c)) {
    out.push({ r: Math.floor(k / PW), c: k % PW });
    k = prev.get(k) as number;
  }
  return out.reverse();
}

function makePlainGround(m: PlainMap): Cvs {
  const W = PW * TS, H = PH * TS;
  const { cv, g } = mk(W, H);
  const img = g.createImageData(W, H);
  const d = img.data;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const n = vnoise(x / 8, y / 8, 61) * 0.6 + hash(x, y, 62) * 0.4;
      const cracks = vnoise(x / 3, y / 5, 63) > 0.8 ? -10 : 0;
      const i = (y * W + x) * 4;
      d[i] = Math.floor(86 + n * 26 + cracks);
      d[i + 1] = Math.floor(80 + n * 24 + cracks);
      d[i + 2] = Math.floor(68 + n * 20 + cracks);
      d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // Bones and dry tufts, so the plain does not look empty.
  for (let r = 1; r < PH - 1; r++) {
    for (let c = 1; c < PW - 1; c++) {
      if (m.kind[r * PW + c] !== 1) continue;
      const h = hash(r, c, 64);
      const x = c * TS + Math.floor(hash(r, c, 65) * 12), y = r * TS + Math.floor(hash(r, c, 66) * 12);
      if (h < 0.05) {
        g.fillStyle = "#c9c0a8";
        g.fillRect(x, y, 5, 1);
        g.fillRect(x - 1, y - 1, 2, 3);
        g.fillRect(x + 4, y - 1, 2, 3);
      } else if (h < 0.12) {
        g.fillStyle = "#5a5238";
        g.fillRect(x, y, 1, 3);
        g.fillRect(x + 2, y + 1, 1, 2);
        g.fillRect(x - 2, y + 1, 1, 2);
      }
    }
  }
  // Rocks: lumpy, round-shouldered boulders (not tiles), shaded from the top left. Each rock tile holds one boulder, and
  // neighbouring boulders overlap into a rough outcrop. Shadows first, then the boulders row by row from the top.
  const isRock = (r: number, c: number) =>
    r >= 0 && c >= 0 && r < PH && c < PW && m.kind[r * PW + c] === 0 && !(r >= BOX.r0 && r <= BOX.r1 && c >= BOX.c0 && c <= BOX.c1);
  const blob = (cx: number, cy: number, rad: number, seed: number, sx = 1, sy = 1) => {
    g.beginPath();
    const n = 10;
    for (let k = 0; k < n; k++) {
      const ang = (k / n) * Math.PI * 2;
      const rr = rad * (0.82 + 0.3 * hash(seed, k, 94));
      const px = cx + Math.cos(ang) * rr * sx, py = cy + Math.sin(ang) * rr * sy;
      if (k === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
  };
  // Rocks inside an outcrop are big and round; those at its edge are smaller and more varied: tall, wide or squat.
  const rockSize = (r: number, c: number) => {
    const inner = [isRock(r - 1, c), isRock(r + 1, c), isRock(r, c - 1), isRock(r, c + 1)].filter(Boolean).length;
    const v = hash(r, c, 109);
    const size = inner >= 3 ? 1 + v * 0.22 : 0.62 + v * 0.62;
    const kind = hash(r, c, 110);
    const wide = kind < 0.3 ? 1.3 : kind > 0.75 ? 0.82 : 1;
    const tall = kind < 0.3 ? 0.8 : kind > 0.75 ? 1.25 : 1;
    return { size, wide, tall };
  };
  for (let r = 0; r < PH; r++) {
    for (let c = 0; c < PW; c++) {
      if (!isRock(r, c)) continue;
      g.fillStyle = "rgba(0,0,0,0.3)";
      const sh = rockSize(r, c);
      blob(c * TS + 11, r * TS + 13, 9.5 * sh.size, r * 97 + c, 1.1 * sh.wide, 0.55);
      g.fill();
    }
  }
  // Small loose stones lying about, and pebbles on the open ground (they are only scenery).
  for (let r = 1; r < PH - 1; r++) {
    for (let c = 1; c < PW - 1; c++) {
      if (m.kind[r * PW + c] !== 1) continue;
      const near = isRock(r - 1, c) || isRock(r + 1, c) || isRock(r, c - 1) || isRock(r, c + 1);
      const h = hash(r, c, 102);
      if (!(near ? h < 0.45 : h < 0.035)) continue;
      const x = c * TS + 3 + hash(r, c, 103) * 10, y = r * TS + 4 + hash(r, c, 104) * 9;
      const rad = 2 + hash(r, c, 105) * (near ? 3.2 : 2);
      g.fillStyle = "rgba(0,0,0,0.28)";
      blob(x + 1.5, y + rad * 0.7, rad, r * 17 + c, 1.2, 0.5);
      g.fill();
      const tone = 100 + Math.floor(hash(r, c, 106) * 26);
      g.fillStyle = "#2b2824";
      blob(x, y, rad + 1, r * 19 + c);
      g.fill();
      g.fillStyle = `rgb(${tone},${tone - 3},${tone - 9})`;
      blob(x, y, rad, r * 19 + c);
      g.fill();
      g.fillStyle = `rgb(${tone + 34},${tone + 30},${tone + 20})`;
      blob(x - rad * 0.3, y - rad * 0.35, rad * 0.5, r * 23 + c);
      g.fill();
    }
  }
  for (let r = 0; r < PH; r++) {
    for (let c = 0; c < PW; c++) {
      if (!isRock(r, c)) continue;
      const cx = c * TS + 8 + (hash(r, c, 95) - 0.5) * 3, cy = r * TS + 6 + (hash(r, c, 96) - 0.5) * 3;
      const seed = r * 131 + c;
      const tone = 90 + Math.floor(hash(r, c, 97) * 34);
      const warm = Math.floor((hash(r, c, 107) - 0.5) * 14);
      const sz = rockSize(r, c);
      const R = 10.5 * sz.size;
      const wide = sz.wide, tall = sz.tall;
      // Dark rim, then the body.
      g.fillStyle = "#2b2824";
      blob(cx, cy, R, seed, wide, tall);
      g.fill();
      g.fillStyle = `rgb(${tone - 8 + warm},${tone - 11},${tone - 17 - warm})`;
      blob(cx, cy + 0.5, R - 0.9, seed, wide, tall);
      g.fill();
      // The lit top-left face.
      g.fillStyle = `rgb(${tone + 28 + warm},${tone + 24},${tone + 15 - warm})`;
      blob(cx - 2.2 * sz.size, cy - 2.6 * sz.size, R * 0.6, seed + 7, wide, 0.85 * tall);
      g.fill();
      g.fillStyle = `rgb(${tone + 44 + warm},${tone + 40},${tone + 30 - warm})`;
      blob(cx - 3.4 * sz.size, cy - 4 * sz.size, R * 0.26, seed + 13);
      g.fill();
      // A second facet on some rocks, so they are not all the same lump.
      if (hash(r, c, 108) > 0.55) {
        g.fillStyle = `rgba(0,0,0,0.18)`;
        blob(cx + 3.5 * sz.size, cy + 2.5 * sz.size, R * 0.4, seed + 21, wide, tall);
        g.fill();
      }
      // A dark under-edge, a crack and a few flecks.
      g.fillStyle = "rgba(0,0,0,0.25)";
      g.fillRect(Math.round(cx - 6), Math.round(cy + 6), 12, 2);
      g.fillStyle = "#34312c";
      const kx = Math.round(cx + (hash(r, c, 98) - 0.3) * 8), ky = Math.round(cy - 1 + hash(r, c, 99) * 3);
      g.fillRect(kx, ky, 1, 3);
      g.fillRect(kx + 1, ky + 3, 1, 2);
      g.fillRect(kx - 1, ky + 5, 1, 1);
      g.fillStyle = "rgba(255,255,255,0.18)";
      g.fillRect(Math.round(cx + 2 + hash(r, c, 100) * 4), Math.round(cy + 1), 1, 1);
      g.fillRect(Math.round(cx - 5 + hash(r, c, 101) * 3), Math.round(cy + 3), 1, 1);
    }
  }
  return cv;
}

/** Freddy Longarms: an ordinary man in a green jacket, with arms that are much too long. */
const FREDDY_LOOK: Look = { skin: "#d9a67c", hair: "#7a3a1e", body: "#4f7a3a", accent: "#34562a", legs: "#3a4a6a", extra: "none", noArms: true };

interface Snake {
  phase: "shadow" | "dive" | "leave";
  t: number;
  ang: number;
  dir: 1 | -1;
  /** How it ended: bitten, hit and driven off, killed, or stunned. */
  end: "bite" | "driven" | "dead" | "stunned" | null;
  struck: boolean;
}

type FState = "chase" | "startle" | "windup" | "reach" | "swing" | "push" | "block" | "stagger" | "retreat" | "dazed" | "gloat" | "defeated";
export interface Freddy {
  x: number;
  y: number;
  hp: number;
  face: 1 | -1;
  state: FState;
  t: number;
  dur: number;
  move: "reach" | "swing";
  /** The side the swinging arm comes from. */
  side: 1 | -1;
  cool: number;
  seen: boolean;
  last: { r: number; c: number };
  path: { r: number; c: number }[];
  pathT: number;
  prevDist: number;
  /** Seconds before he can push again. */
  pushCd: number;
  /** The shove of this push has landed. */
  pushed?: boolean;
}

export const FREDDY_HP = 3;
export type PlainPhase = "play" | "flee" | "box" | "intro" | "boxed" | "release" | "dead";
export type Banner = { text: string; who: "info" | "waifu" | "bad" };

const WINDUP: Record<"reach" | "swing", number> = { reach: 0.8, swing: 0.95 };

export class PlainScene {
  tod: TimeOfDay = timeOfDayAt(new Date());
  map: PlainMap;
  ground: Cvs;
  fog: Cvs;
  hx = PLAIN_START.c + 0.5;
  hy = PLAIN_START.r + 0.5;
  face = 1;
  path: { r: number; c: number }[] = [];
  walkClock = 0;
  moving = false;
  cam = { x: 0, y: 0 };
  /** The player is looking around (dragging the picture): the camera stays where it is for a few seconds. */
  free = false;
  freeT = 0;
  /** Drag the view around, in pixels of the canvas. */
  panBy(dx: number, dy: number) {
    this.free = true;
    this.freeT = 4;
    this.cam.x = Math.max(0, Math.min(PW * TS - VIEW_W, this.cam.x + dx));
    this.cam.y = Math.max(0, Math.min(PH * TS - VIEW_H, this.cam.y + dy));
  }
  held: ItemId | null = null;
  paused = false;
  phase: PlainPhase = "play";
  hp = HERO_MAX;
  /** Seconds of courage left: it is shared across every map, so the horn can be blown anywhere. */
  get courage() {
    return courageLeft();
  }
  snake: Snake | null = null;
  wait = 3;
  corpses: { x: number; y: number }[] = [];
  banner: Banner | null = null;
  private bannerT = 0;
  flash = 0;
  /** The hero has left by the south edge. */
  exited = false;
  /** The flight back to the crossroads is over. */
  fleeDone = false;
  /** Counts the times Freddy has lifted the hero into the box, so the screen can play the carry scene each time. */
  carried = 0;
  /** Counts the times terror has seized him, so the screen can play the terror scene each time. */
  terror = 0;
  /** The game waits (a scene is playing over it). */
  hold = false;
  /** Just left the box: the box does not close round the hero again until he has walked away from it. */
  private boxLock = false;
  private fleeT = 0;
  private shout = 0;
  /** Snakes driven off or killed. */
  beaten = 0;
  /** Freddy Longarms. */
  freddy: Freddy | null = null;
  fight = false;
  freddyDone: boolean;
  boxOpen: boolean;
  /** Set when Freddy has just been beaten; the screen records it and clears it. */
  justDefeated = false;
  /** The box has been opened by its locks: the screen records the quest step and clears this. */
  justReleased = false;
  /** The five padlocks have fallen off the box. */
  locksGone: boolean;
  /** Where the opening of the box has got to: the step, and the seconds into it. */
  rel: { i: number; t: number } | null = null;
  private moveNo = 0;

  constructor(step = 0) {
    this.freddyDone = step >= 3;
    this.boxOpen = step >= 4;
    this.locksGone = step >= 4;
    this.map = buildPlain();
    this.ground = makePlainGround(this.map);
    this.fog = makeFog();
    this.snapCamera();
  }

  tile() {
    return { r: Math.floor(this.hy), c: Math.floor(this.hx) };
  }

  say(text: string, who: Banner["who"] = "info", secs = 3.2) {
    this.banner = { text, who };
    this.bannerT = secs;
  }

  walkTo(r: number, c: number): boolean {
    if (this.phase !== "play" || this.snake?.phase === "dive" || this.freddy?.state === "reach") return false;
    this.chargeF = 0;
    // Never walk onto Freddy: stop beside him instead.
    const f = this.freddy;
    if (f && Math.hypot(c + 0.5 - f.x, r + 0.5 - f.y) < 1.3) {
      const a = this.approachTile();
      if (a) {
        r = a.r;
        c = a.c;
      }
    }
    const p = plainPath(this.map, this.tile(), { r, c });
    if (!p.length) return false;
    this.path = p;
    return true;
  }

  /** Seconds left to walk up to Freddy and hit him (set when he is tapped). */
  private chargeF = 0;
  private chargeT = 0;

  /** The open tile beside Freddy that is nearest the hero. */
  private approachTile(): { r: number; c: number } | null {
    const f = this.freddy;
    if (!f) return null;
    const fr = Math.floor(f.y), fc = Math.floor(f.x);
    let best: { r: number; c: number } | null = null;
    let bd = 1e9;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const r = fr + dr, c = fc + dc;
        if (r < 0 || c < 0 || r >= PH || c >= PW || !this.map.walkable[r * PW + c]) continue;
        const d = Math.hypot(c + 0.5 - this.hx, r + 0.5 - this.hy);
        if (d < bd) {
          bd = d;
          best = { r, c };
        }
      }
    }
    return best;
  }

  /** Step away from the box, back onto the plain. */
  leaveBox() {
    if (this.phase !== "box" && this.phase !== "intro") return;
    this.phase = "play";
    this.wait = 4;
    this.boxLock = true;
    this.path = plainPath(this.map, this.tile(), { r: BOX_DOOR.r + 4, c: BOX_DOOR.c });
  }

  /** Freddy steps out from behind the box and the fight begins. */
  beginFight() {
    if (this.phase !== "intro") return;
    this.phase = "play";
    this.fight = true;
    this.snake = null;
    this.wait = 9;
    this.moveNo = 0;
    this.freddy = {
      x: BOX.c0 - 0.5, y: BOX.r0 + 1.5, hp: FREDDY_HP, face: 1, state: "chase", t: 0, dur: 0, move: "reach", side: 1,
      cool: 1.4, seen: true, last: this.tile(), path: [], pathT: 0, prevDist: 9, pushCd: 0,
    };
    this.say("Freddy Longarms steps out from behind the box.", "bad", 3);
  }

  /** The fifth lock is answered: the box opens, with cowlevel and Spoon climbing out. */
  startRelease() {
    if (this.phase !== "box" || this.boxOpen) return;
    this.phase = "release";
    this.rel = { i: 0, t: 0 };
    this.boxLock = true;
    this.hp = HERO_MAX;
    this.flash = 0;
    this.path = [];
    this.face = 1;
    this.hx = BOX_DOOR.c + 0.5;
    this.hy = BOX_DOOR.r + 1.7;
    this.say("One by one, the five locks drop off the box.", "info", 4);
  }

  /** The line being said just now: who, what, and where above the picture the speech bubble belongs (0 to 1). */
  get relBubble(): { who: "cow" | "spoon"; name: string; text: string; x: number; y: number } | null {
    const r = this.rel;
    if (!r || this.phase !== "release") return null;
    const st = REL_STEPS[r.i];
    if (st.k !== "say" || !st.who) return null;
    const a = this.relActor(st.who);
    return { who: st.who, name: st.who === "cow" ? "cowlevel" : "Spoon", text: st.text ?? "", x: (a.x - this.cam.x) / VIEW_W, y: (a.y - 22 - this.cam.y) / VIEW_H };
  }

  /** Move on from the line being said. */
  relNext() {
    const r = this.rel;
    if (!r || this.phase !== "release") return;
    if (REL_STEPS[r.i].k === "say") this.relAdvance();
  }

  private relAdvance() {
    const r = this.rel;
    if (!r) return;
    r.i++;
    r.t = 0;
    const st = REL_STEPS[r.i];
    if (st?.k === "lid") this.say("The lid creaks open.", "info", 3);
    if (r.i >= REL_STEPS.length) {
      this.rel = null;
      this.boxOpen = true;
      this.locksGone = true;
      this.freddyDone = true;
      this.fight = false;
      this.freddy = null;
      this.snake = null;
      this.wait = 6;
      this.phase = "play";
      this.justReleased = true;
    }
  }

  private updateRelease(dt: number) {
    const r = this.rel;
    if (!r) return;
    r.t += dt;
    const st = REL_STEPS[r.i];
    if (st.k !== "say" && r.t >= (st.dur ?? 1)) this.relAdvance();
    // The camera holds the box and the hero together.
    const tx = Math.max(0, Math.min(PW * TS - VIEW_W, (BOX.c0 + (BOX.c1 - BOX.c0 + 1) / 2) * TS - VIEW_W / 2));
    const ty = Math.max(0, Math.min(PH * TS - VIEW_H, BOX.r0 * TS - 28));
    this.cam.x += (tx - this.cam.x) * Math.min(1, dt * 4);
    this.cam.y += (ty - this.cam.y) * Math.min(1, dt * 4);
  }

  /** How far each part of the opening has got: locks (seconds), lid (0 to 1), climb (seconds), leaving (seconds). */
  private relTimes() {
    const r = this.rel;
    if (!r) return { locks: this.locksGone ? 99 : 0, lid: this.boxOpen ? 1 : 0, climb: 0, leave: 0, i: -1 };
    const at = (k: RelStep["k"]) => REL_STEPS.findIndex((x) => x.k === k);
    const part = (k: RelStep["k"]) => {
      const idx = at(k), dur = REL_STEPS[idx].dur ?? 1;
      return r.i < idx ? 0 : r.i === idx ? r.t : dur;
    };
    return { locks: part("locks"), lid: Math.min(1, part("lid") / (REL_STEPS[at("lid")].dur ?? 1)), climb: part("climb"), leave: part("leave"), i: r.i };
  }

  /** Where cowlevel or Spoon is just now (feet, world pixels), how he is moving, and how visible he is. */
  private relActor(who: "cow" | "spoon"): { x: number; y: number; stage: "peek" | "rise" | "jump" | "stand" | "leave"; alpha: number; face: 1 | -1 } {
    const bx = BOX.c0 * TS, by = BOX.r0 * TS, bw = (BOX.c1 - BOX.c0 + 1) * TS;
    const inX = bx + bw / 2 + (who === "cow" ? -16 : 16);
    const landX = this.hx * TS + (who === "cow" ? -24 : 24);
    const landY = this.hy * TS + 7;
    const tm = this.relTimes();
    const face = (who === "cow" ? 1 : -1) as 1 | -1;
    if (tm.climb <= 0) return { x: inX, y: by + 20, stage: "peek", alpha: 1, face };
    const start = who === "cow" ? 0 : 0.8;
    const jumpAt = start + 1 + (who === "cow" ? 0.3 : 0.5);
    const jumpDur = 0.9;
    const tt = tm.climb - start;
    if (tt < 1) return { x: inX, y: by + 20 - 8 * Math.max(0, tt), stage: "rise", alpha: 1, face };
    if (tm.climb < jumpAt) return { x: inX, y: by + 12, stage: "rise", alpha: 1, face };
    if (tm.climb < jumpAt + jumpDur) {
      const p = (tm.climb - jumpAt) / jumpDur;
      return { x: inX + (landX - inX) * p, y: by + 12 + (landY - (by + 12)) * p - Math.sin(p * Math.PI) * 30, stage: "jump", alpha: 1, face };
    }
    if (tm.leave > 0) {
      const k = Math.min(1, tm.leave / (REL_STEPS[REL_STEPS.length - 1].dur ?? 1));
      return { x: landX, y: landY + 46 * k, stage: "leave", alpha: 1 - k, face: 1 };
    }
    return { x: landX, y: landY, stage: "stand", alpha: 1, face };
  }

  /** The box is open, or the hero was rescued from inside it: he stands outside, safe, with all his hit points. */
  releaseFromBox() {
    this.boxOpen = true;
    this.freddyDone = true;
    this.fight = false;
    this.freddy = null;
    this.snake = null;
    this.hp = HERO_MAX;
    this.flash = 0;
    this.wait = 6;
    this.phase = "play";
    this.boxLock = true;
    this.hx = BOX_DOOR.c + 0.5;
    this.hy = BOX_DOOR.r + 1.5;
    this.path = [];
    this.snapCamera();
  }

  /** The horn: a minute without fear. */
  blowHorn() {
    giveCourage(COURAGE_TIME);
    this.say("You blow the Orc horn. A fine, brave sound. Your fear is gone for a minute, here and anywhere else you go.", "info", 3.5);
  }

  /** The hero is too frightened to move or fight. */
  get afraid() {
    // Godlike or spinning: no fear.
    return !invulnerable() && this.courage <= 0;
  }
  /** The sloth-bot follows the hero here. */
  robotOn = false;
  robot = new Robot();
  get hasWeapon() {
    return !!this.held && WEAPONS.includes(this.held);
  }
  /** Where Freddy's arms were drawn last (shoulder and hand, world pixels): what a tap can hit. */
  private hands: { sx: number; sy: number; x: number; y: number }[] = [];

  /** Tap Freddy, his arms or his hands, to hit him when he is open to it. */
  tapFreddy(wx: number, wy: number): boolean {
    const f = this.freddy;
    if (!f || this.phase !== "play") return false;
    const fx = f.x * TS, fy = f.y * TS - 6;
    let hit = Math.hypot(wx - fx, wy - fy) <= 16;
    for (const h of this.hands) {
      if (Math.hypot(wx - h.x, wy - h.y) <= 13) hit = true;
      // Along the arm.
      const vx = h.x - h.sx, vy = h.y - h.sy;
      const L2 = vx * vx + vy * vy || 1;
      const p = Math.max(0, Math.min(1, ((wx - h.sx) * vx + (wy - h.sy) * vy) / L2));
      if (Math.hypot(wx - (h.sx + vx * p), wy - (h.sy + vy * p)) <= 7) hit = true;
    }
    if (!hit) return false;
    if (this.strikeOpen) return this.strike();
    if (this.afraid || !this.hasWeapon) {
      this.say(this.afraid ? "You are too afraid to go near him. Blow the Orc horn." : "You have nothing in your hand to fight with.", "bad", 2.4);
      return true;
    }
    if (this.armsOut) return true;
    // Walk up beside him; the blow comes by itself if he is open to it when you get there.
    const a = this.approachTile();
    if (a && this.walkTo(a.r, a.c)) this.chargeF = 4;
    else if (a) this.chargeF = 4;
    return true;
  }
  /** Freddy can be hit right now (for the ring that shows where to tap). */
  get freddyTappable() {
    return this.strikeOpen && !!this.freddy;
  }

  private get snakeDiving() {
    return this.phase === "play" && this.snake?.phase === "dive" && !this.snake.struck;
  }
  /** Freddy's arms are coming, or are on you: they can be struck. */
  private get armsOut() {
    const f = this.freddy;
    return this.phase === "play" && !!f && (f.state === "reach" || f.state === "swing" || (f.state === "windup" && f.move === "swing"));
  }
  /** Freddy is off his guard (startled, or dazed) and close enough to hit. */
  private get freddyOpen() {
    const f = this.freddy;
    if (this.phase !== "play" || !f) return false;
    const close = Math.hypot(f.x - this.hx, f.y - this.hy) <= 1.9;
    // Startled or dazed, or simply not looking: he cannot see behind him, so a hero at his back can hit him.
    const blind = !f.seen && (f.state === "chase" || f.state === "retreat");
    return close && (f.state === "startle" || f.state === "dazed" || blind);
  }

  /**
   * A shot is fired at Freddy (no weapon shoots yet: the bow and the slingshot will call this). If he sees the hero, he
   * snaps both arms up in front of him and blocks everything, so a shot from the front can never hurt him. A shot from
   * behind, while he cannot see, is not blocked. Returns true when the shot is blocked.
   */
  blockProjectile(): boolean {
    const f = this.freddy;
    if (!f || this.phase !== "play" || !f.seen || f.state === "defeated" || f.state === "gloat") return false;
    f.state = "block";
    f.t = 0;
    f.dur = 0.9;
    f.pushed = false;
    this.say("Freddy's arms snap up and block it.", "bad", 2.4);
    return true;
  }
  /** Something is attacking now, and a strike would stop it. */
  get diving() {
    return this.snakeDiving || this.armsOut;
  }
  /** Freddy's arms are coming, or he is off his guard: the Strike button works. (Snakes are hit by tapping them.) */
  get strikeOpen() {
    return (this.armsOut || this.freddyOpen) && !this.afraid && this.hasWeapon;
  }
  /** A snake is diving and the hero could hit it, by tapping it when it is close enough. */
  get snakeReady() {
    return this.snakeDiving && !this.afraid && this.hasWeapon;
  }
  /** Where the diving snake is (world pixels), and how far its dive has got (0 to 1). */
  snakePos(): { x: number; y: number; k: number } | null {
    const s = this.snake;
    if (!s || s.phase !== "dive") return null;
    const k = Math.min(1, s.t / DIVE_TIME);
    return { x: this.hx * TS + s.dir * (9 + (1 - k) * 34), y: this.hy * TS + 7 - 12 - (1 - k * k) * 36, k };
  }

  private nextWait(n: number) {
    return (3.5 + hash(n, 7, 77) * 2) * (this.fight ? 2.3 : 1);
  }

  /** Tap the diving snake, once it is close enough, with what is in hand. */
  tapStrike(wx: number, wy: number): boolean {
    const s = this.snake;
    const p = this.snakePos();
    if (!s || !p || !this.snakeReady || p.k < 0.3 || Math.hypot(wx - p.x, wy - p.y) > 20) return false;
    const w = this.held;
    s.struck = true;
    s.phase = "leave";
    s.t = 0;
    this.beaten++;
    this.face = s.dir;
    if (w === "chair") {
      s.end = "dead";
      this.say("You smash the folding chair down on the snake. It does not get up again.", "info");
    } else if (w === "waifu") {
      s.end = "stunned";
      this.say(`Waifu: "${WAIFU_SHOUTS[this.shout++ % WAIFU_SHOUTS.length]}" The snake drops, dazed. It will be back in a few seconds.`, "waifu", 3.6);
      this.wait = 3.5;
    } else {
      s.end = "driven";
      this.say(w === "lantern" ? "You swing the lantern in its face. The snake shrieks and flies off." : w === "torch" ? "You thrust the torch in its face. The snake shrieks and flies off." : "Clang! The hammer cracks the snake across the head. It reels away.", "info");
    }
    if (s.end !== "stunned") this.wait = this.nextWait(this.beaten);
    return true;
  }

  /** Swing what is in hand at Freddy's arms, or at Freddy himself. */
  strike(): boolean {
    if (!this.strikeOpen) return false;
    const w = this.held;
    const f = this.freddy;
    if (!f) return false;
    this.face = f.x < this.hx ? -1 : 1;
    if (this.armsOut) {
      f.state = "stagger";
      f.t = 0;
      f.dur = 1.5;
      f.cool = 1.3;
      this.say(w === "waifu" ? `Waifu: "${WAIFU_SHOUTS[this.shout++ % WAIFU_SHOUTS.length]}" Freddy snatches his hands back.` : "You crack the hands away. Freddy snatches them back, shaking his stinging fingers.", w === "waifu" ? "waifu" : "info");
      return true;
    }
    // Freddy himself.
    if (w === "waifu") {
      f.state = "dazed";
      f.t = 0;
      f.dur = 3;
      this.say(`Waifu: "${WAIFU_SHOUTS[this.shout++ % WAIFU_SHOUTS.length]}" Freddy reels, and his eyes go round and round.`, "waifu", 3.4);
      return true;
    }
    f.hp -= 1;
    if (f.hp <= 0) {
      this.defeat();
    } else {
      f.state = "retreat";
      f.t = 0;
      f.dur = 3.2;
      f.cool = 1.2;
      f.path = this.farTile(f);
      this.say(`You catch Freddy by surprise. He yelps and stumbles away. ${f.hp} ${f.hp === 1 ? "hit" : "hits"} to go.`, "info", 3.4);
    }
    return true;
  }

  private defeat() {
    const f = this.freddy;
    if (!f) return;
    f.state = "defeated";
    f.t = 0;
    f.path = plainPath(this.map, { r: Math.floor(f.y), c: Math.floor(f.x) }, { r: 3, c: 3 });
    this.fight = false;
    this.freddyDone = true;
    this.justDefeated = true;
    this.say("Freddy: \"This is not over! I will be back!\" He runs off across the plain, arms flapping.", "bad", 5);
  }

  /** The farthest tile Freddy can reach in a dozen steps. */
  private farTile(f: Freddy): { r: number; c: number }[] {
    const from = { r: Math.floor(f.y), c: Math.floor(f.x) };
    const seen = new Map<number, number>([[from.r * PW + from.c, 0]]);
    const q = [from];
    let best = from;
    let bestD = -1;
    for (let i = 0; i < q.length; i++) {
      const p = q[i];
      const d = seen.get(p.r * PW + p.c) as number;
      const away = Math.hypot(p.r + 0.5 - this.hy, p.c + 0.5 - this.hx);
      if (away > bestD) {
        bestD = away;
        best = p;
      }
      if (d >= 12) continue;
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const r = p.r + dr, c = p.c + dc;
        if (r < 0 || c < 0 || r >= PH || c >= PW || !this.map.walkable[r * PW + c] || seen.has(r * PW + c)) continue;
        seen.set(r * PW + c, d + 1);
        q.push({ r, c });
      }
    }
    return plainPath(this.map, from, best);
  }

  private bite() {
    const s = this.snake;
    if (!s) return;
    s.struck = true;
    s.phase = "leave";
    s.t = 0;
    s.end = "bite";
    this.hp = Math.max(1, this.hp - 1);
    this.flash = 0.4;
    this.wait = this.nextWait(this.hp + 50);
    const why = this.afraid ? "You are frozen with fear, and cannot lift a hand." : !this.hasWeapon ? "You have nothing in your hand to fight with." : "Too slow!";
    this.say(`The snake bites you. ${why}`, "bad", 3.6);
    if (this.hp <= 1) {
      // The last bite: the snake kills him.
      this.phase = "dead";
      this.freddy = null;
      this.fight = false;
      this.path = [];
      this.say("The snake bites you once more, and the world goes dark.", "bad", 4);
    }
  }

  /** Without courage, the moment a snake comes close the hero is seized by terror and runs for the crossroads. */
  private panic() {
    // The terror scene plays first (the screen reads `terror`), and the flight begins when it is over (`hold` off).
    this.terror++;
    this.hold = true;
    this.phase = "flee";
    this.snake = null;
    this.freddy = null;
    this.fight = false;
    this.fleeT = 0;
    this.flash = 0.3;
    this.say("The snake comes close, and you are seized with terror! You scream and run!", "bad", 4);
    const p = plainPath(this.map, this.tile(), PLAIN_START);
    this.path = p.length ? p : [];
  }

  /** Shove the hero away from Freddy, as far as the open ground allows. */
  private knockBack(f: Freddy, dists: number[]) {
    const ang = Math.atan2(this.hy - f.y, this.hx - f.x);
    this.path = [];
    for (const d of dists) {
      const nx = this.hx + Math.cos(ang) * d, ny = this.hy + Math.sin(ang) * d;
      const r = Math.floor(ny), c = Math.floor(nx);
      if (r >= 0 && c >= 0 && r < PH && c < PW && this.map.walkable[r * PW + c]) {
        this.hx = nx;
        this.hy = ny;
        break;
      }
    }
  }

  /** Freddy's arms land: a heart lost and a shove back, or, at the last heart, into the box. */
  private hitHero(f: Freddy) {
    if (invulnerable()) return;
    this.hp -= 1;
    this.flash = 0.45;
    f.state = "stagger";
    f.t = 0;
    f.dur = 1.2;
    f.cool = 1.6;
    if (this.hp <= 1) {
      this.hp = 1;
      this.phase = "boxed";
      this.carried++;
      this.snake = null;
      this.flash = 0;
      this.path = [];
      f.state = "gloat";
      this.say("Freddy's arms close round you, and he drops you in the box. The lid slams shut.", "bad", 5);
      return;
    }
    this.knockBack(f, [3.2, 2.6, 2, 1.4, 0.8]);
    this.path = [];
    this.say("Freddy's arms land, and throw you backwards. You lose a heart.", "bad", 3.4);
  }

  private los(ax: number, ay: number, bx: number, by: number) {
    const d = Math.hypot(bx - ax, by - ay);
    const n = Math.max(1, Math.ceil(d / 0.3));
    for (let i = 1; i < n; i++) {
      const r = Math.floor(ay + ((by - ay) * i) / n), c = Math.floor(ax + ((bx - ax) * i) / n);
      if (r < 0 || c < 0 || r >= PH || c >= PW || this.map.kind[r * PW + c] === 0) return false;
    }
    return true;
  }

  private stepFreddy(f: Freddy, dt: number, target: { r: number; c: number }, speed: number): boolean {
    f.pathT -= dt;
    if (f.pathT <= 0 || !f.path.length) {
      f.path = plainPath(this.map, { r: Math.floor(f.y), c: Math.floor(f.x) }, target);
      f.pathT = 0.35;
    }
    return this.followPath(f, dt, speed);
  }

  private followPath(f: Freddy, dt: number, speed: number): boolean {
    const next = f.path[0];
    if (!next) return false;
    const tx = next.c + 0.5, ty = next.r + 0.5;
    const dx = tx - f.x, dy = ty - f.y;
    const dist = Math.hypot(dx, dy);
    const step = speed * dt;
    if (dx) f.face = dx < 0 ? -1 : 1;
    if (dist <= step) {
      f.x = tx;
      f.y = ty;
      f.path.shift();
    } else {
      f.x += (dx / dist) * step;
      f.y += (dy / dist) * step;
    }
    return true;
  }

  private updateFreddy(dt: number) {
    const f = this.freddy;
    if (!f || this.phase !== "play") return;
    f.t += dt;
    f.cool = Math.max(0, f.cool - dt);
    f.pushCd = Math.max(0, f.pushCd - dt);
    const dx = this.hx - f.x, dy = this.hy - f.y;
    const dist = Math.hypot(dx, dy);
    // Freddy looks the way he faces and cannot see behind him: the hero is only seen when he is in front, or level with him.
    const inFront = dx * f.face > -0.25;
    const see = dist < 15 && inFront && this.los(f.x, f.y, this.hx, this.hy);
    const snakeBusy = !!this.snake && this.snake.phase !== "leave";
    if (f.state === "defeated") {
      if (!this.followPath(f, dt, 5) || f.t > 4) this.freddy = null;
      return;
    }
    if (f.state === "gloat") return;
    if (partyActive()) {
      // A party: Freddy comes close to dance, and never pushes, grabs or hits.
      f.state = "chase";
      f.seen = false;
      if (dist > 2.4) this.stepFreddy(f, dt, this.tile(), 3);
      else f.path = [];
      return;
    }
    if (see && !f.seen && dist <= 2.6 && f.state === "chase") {
      f.state = "startle";
      f.t = 0;
      f.dur = 1.6;
      f.face = dx < 0 ? -1 : 1;
      this.say("Freddy does not see you until you are right behind him!", "info", 2.6);
    }
    f.seen = see;
    if (see) {
      f.last = this.tile();
      if (f.state === "chase" || f.state === "windup" || f.state === "reach" || f.state === "swing") f.face = dx < 0 ? -1 : 1;
    }
    const approaching = this.path.length > 0 && dist < f.prevDist - 0.01;
    f.prevDist = dist;
    switch (f.state) {
      case "chase": {
        if (see && dist <= 2.6 && (approaching || dist <= 1.9) && f.pushCd <= 0) {
          // He sees you coming at him, or standing too close, in front of him: a shove, which cannot be stopped and does no harm.
          f.state = "push";
          f.t = 0;
          f.dur = 1;
          f.face = dx < 0 ? -1 : 1;
          this.chargeF = 0;
          this.path = [];
          this.say("Freddy sees you too close, and plants his feet...", "bad", 2);
        } else if (see && dist <= 3.4 && f.cool <= 0 && !snakeBusy) {
          f.state = "windup";
          f.t = 0;
          f.move = this.moveNo++ % 2 === 0 ? "reach" : "swing";
          f.side = dx < 0 ? 1 : -1;
          f.dur = WINDUP[f.move];
          this.say(f.move === "reach" ? "Freddy's arms begin to stretch out toward you!" : "Freddy swings his arms back!", "bad", 2.2);
        } else if (!(see && dist < 2.4)) {
          this.stepFreddy(f, dt, see ? this.tile() : f.last, 2.5);
        }
        break;
      }
      case "startle":
        if (f.t >= f.dur) {
          f.state = "chase";
          f.cool = 0.3;
        }
        break;
      case "windup":
        if (f.t >= f.dur) {
          if (dist > 3.9) {
            f.state = "stagger";
            f.t = 0;
            f.dur = 0.9;
            f.cool = 1.2;
            this.say("Freddy grabs at thin air.", "info", 2);
          } else {
            f.state = f.move;
            f.t = 0;
            if (f.move === "reach") this.path = [];
          }
        }
        break;
      case "reach":
        // The hands hold on until the hero's courage runs out.
        if (f.t >= 0.45 && this.afraid) this.hitHero(f);
        break;
      case "swing":
        if (f.t >= 0.5) {
          if (dist <= 3.9) this.hitHero(f);
          else {
            f.state = "stagger";
            f.t = 0;
            f.dur = 0.9;
            f.cool = 1.2;
            this.say("The swing whistles past you.", "info", 2);
          }
        }
        break;
      case "push":
        if (f.t >= 0.5 && !f.pushed) {
          f.pushed = true;
          this.knockBack(f, [3.8, 3.2, 2.6, 2, 1.4, 0.8]);
          this.say("Freddy shoves you back with both hands! He can see you coming, so a blow from the front will never work. Get behind him!", "bad", 4);
        }
        if (f.t >= f.dur) {
          f.state = "chase";
          f.pushed = false;
          f.pushCd = 2.5;
          f.cool = Math.max(f.cool, 1.2);
        }
        break;
      case "block":
        if (f.t >= f.dur) {
          f.state = "chase";
          f.cool = Math.max(f.cool, 0.6);
        }
        break;
      case "stagger":
        if (f.t >= f.dur) {
          f.state = "chase";
          f.cool = Math.max(f.cool, 0.8);
        }
        break;
      case "retreat":
        this.followPath(f, dt, 3.4);
        if (f.t >= f.dur || !f.path.length) {
          f.state = "chase";
          f.cool = Math.max(f.cool, 1.4);
        }
        break;
      case "dazed":
        if (f.t >= f.dur) {
          f.state = "chase";
          f.cool = 1;
        }
        break;
    }
  }

  update(dt: number) {
    if (this.paused || this.hold) return;
    if (this.robotOn) this.robot.update(dt, this.hx * TS, this.hy * TS + 7, 62, 15);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt);
    if (this.bannerT > 0) {
      this.bannerT -= dt;
      if (this.bannerT <= 0) this.banner = null;
    }
    if (this.phase === "release") {
      this.moving = false;
      this.updateRelease(dt);
      return;
    }
    this.moving = false;
    if (this.chargeF > 0) {
      this.chargeF -= dt;
      this.chargeT -= dt;
      if (this.phase !== "play" || !this.freddy || this.afraid || !this.hasWeapon) this.chargeF = 0;
      else if (this.strikeOpen) {
        this.chargeF = 0;
        this.path = [];
        this.strike();
      } else if (this.chargeT <= 0 && !this.armsOut) {
        // Freddy moves, so keep walking to wherever he is now.
        this.chargeT = 0.25;
        const a = this.approachTile();
        if (a) {
          const p = plainPath(this.map, this.tile(), a);
          if (p.length) this.path = p;
        }
      }
    }
    if (this.phase === "play" || this.phase === "flee") {
      const frozen = this.phase === "play" && (this.snake?.phase === "dive" || this.freddy?.state === "reach");
      const next = frozen ? undefined : this.path[0];
      if (frozen) this.path = [];
      if (next) {
        const tx = next.c + 0.5, ty = next.r + 0.5;
        const dx = tx - this.hx, dy = ty - this.hy;
        const dist = Math.hypot(dx, dy);
        const step = (this.phase === "flee" ? 8.5 : 3.6) * dt;
        if (dx) this.face = dx < 0 ? -1 : 1;
        this.moving = true;
        this.walkClock += dt * (this.phase === "flee" ? 2 : 1);
        if (dist <= step) {
          this.hx = tx;
          this.hy = ty;
          this.path.shift();
        } else {
          this.hx += (dx / dist) * step;
          this.hy += (dy / dist) * step;
        }
      }
    }
    if (this.phase === "flee") {
      this.fleeT += dt;
      if ((!this.path.length && !this.moving) || this.fleeT > 5) this.fleeDone = true;
    }
    if (this.phase === "play") {
      const t = this.tile();
      if (t.r >= PH - 1) this.exited = true;
      if (this.boxLock && t.r > BOX_DOOR.r + 3) this.boxLock = false;
      if (!this.boxLock && t.r <= BOX_DOOR.r + 2 && t.r > BOX.r1 && t.c >= BOX.c0 - 1 && t.c <= BOX.c1 + 1 && !this.fight && !this.freddy) {
        this.snake = null;
        this.phase = this.boxOpen || this.freddyDone ? "box" : "intro";
      }
      this.updateFreddy(dt);
      this.updateSnake(dt);
    }
    if (this.free) {
      this.freeT -= dt;
      if (this.freeT <= 0) this.free = false;
      return;
    }
    const tx = Math.max(0, Math.min(PW * TS - VIEW_W, this.hx * TS - VIEW_W / 2));
    const ty = Math.max(0, Math.min(PH * TS - VIEW_H, this.hy * TS - VIEW_H / 2));
    this.cam.x += (tx - this.cam.x) * Math.min(1, dt * 6);
    this.cam.y += (ty - this.cam.y) * Math.min(1, dt * 6);
  }

  private updateSnake(dt: number) {
    const s = this.snake;
    // A party: the snakes only dance. One that was circling or diving flies off.
    if (partyActive()) {
      if (s && s.phase !== "leave") {
        s.phase = "leave";
        s.t = 0;
        s.end = "driven";
        s.struck = true;
      }
      if (!s) return;
    }
    if (!s) {
      const t = this.tile();
      if (t.r > PLAIN_START.r - 1) return; // not while he is still at the entrance
      const f = this.freddy;
      if (f && (f.state === "windup" || f.state === "reach" || f.state === "swing" || f.state === "startle" || f.state === "defeated")) return;
      this.wait -= dt;
      if (this.wait <= 0) {
        const n = this.beaten + this.hp;
        this.snake = { phase: "shadow", t: 0, ang: hash(n, 5, 79) * 6.28, dir: hash(n, 6, 80) < 0.5 ? 1 : -1, end: null, struck: false };
        this.say(this.afraid ? "A shadow slides over the ground and circles you. You are shaking. Blow the Orc horn, or you will bolt!" : "A shadow slides over the ground, and begins to circle you.", "info", 2.6);
      }
      return;
    }
    s.t += dt;
    if (s.phase === "shadow") {
      s.ang += s.dir * dt * (1.4 + 2.2 * (s.t / SHADOW_TIME));
      if (s.t >= SHADOW_TIME) {
        s.phase = "dive";
        s.t = 0;
        this.path = [];
        this.face = s.dir;
      }
    } else if (s.phase === "dive") {
      if (lethalRadius() > 0 && !s.struck) {
        // Godlike or spinning: the diving snake is cut down.
        s.struck = true;
        s.phase = "leave";
        s.t = 0;
        s.end = "dead";
        this.say("The snake dives at you, and falls from the sky in two pieces.", "info", 3);
        return;
      }
      if (this.afraid && !s.struck) {
        this.panic();
        return;
      }
      if (s.t >= DIVE_TIME && !s.struck) this.bite();
    } else if (s.t >= 1.3) {
      if (s.end === "dead") this.corpses.push({ x: this.hx * TS + s.dir * 10, y: this.hy * TS + 4 });
      if (this.corpses.length > 6) this.corpses.shift();
      this.snake = null;
    }
  }

  snapCamera() {
    this.cam.x = Math.max(0, Math.min(PW * TS - VIEW_W, this.hx * TS - VIEW_W / 2));
    this.cam.y = Math.max(0, Math.min(PH * TS - VIEW_H, this.hy * TS - VIEW_H / 2));
  }

  draw(g: CanvasRenderingContext2D, t: number) {
    g.imageSmoothingEnabled = false;
    const cx = Math.round(this.cam.x), cy = Math.round(this.cam.y);
    g.save();
    g.clearRect(0, 0, VIEW_W, VIEW_H);
    g.translate(-cx, -cy);
    g.drawImage(this.ground, 0, 0);
    const s = this.snake;
    const hx = this.hx * TS, hy = this.hy * TS + 7;
    // The shadow of the snake, on the ground, circling the hero.
    if (s && s.phase === "shadow") {
      const k = Math.min(1, s.t / SHADOW_TIME);
      const R = 78 - 70 * k * k;
      const sx = hx + Math.cos(s.ang) * R, sy = hy - 4 + Math.sin(s.ang) * R * 0.55;
      const w = 4 + k * 9;
      g.fillStyle = `rgba(0,0,0,${0.25 + 0.25 * k})`;
      g.beginPath();
      g.ellipse(sx, sy, w, w * 0.4, 0, 0, 6.28);
      g.fill();
      g.fillRect(Math.round(sx - w * 1.6), Math.round(sy - 1), Math.round(w * 3.2), 1);
    }
    for (const c of this.corpses) this.deadSnake(g, c.x, c.y);
    const list: { y: number; dance?: boolean; draw: (g: CanvasRenderingContext2D) => void }[] = [];
    list.push({ y: (BOX.r1 + 1) * TS, draw: (gg) => this.drawBox(gg, t) });
    const f = this.freddy;
    if (f) list.push({ dance: true, y: f.y * TS + 7, draw: (gg) => this.drawFreddy(gg, f, t) });
    const step = this.moving ? (Math.floor(this.walkClock * 8) % 2 === 0 ? 1 : 2) : 0;
    if (this.robotOn && this.robot.isPlaced) list.push({ y: this.robot.y, draw: (gg) => drawRobot(gg, this.robot.x, this.robot.y, this.robot.face, t, false) });
    list.push({ dance: true,
      y: hy,
      draw: (gg) => {
        const trem = (this.snake?.phase === "dive" && this.afraid && !this.snake.struck) || (this.afraid && this.diving) ? (Math.floor(t * 40) % 2 ? 1 : -1) : 0;
        const x = hx + trem;
        drawCourageAura(gg, x, hy, t);
        const hurt = this.flash > 0 && Math.floor(this.flash * 20) % 2 === 0;
        if (!hurt) drawPerson(gg, LOOKS.hero, x, hy, this.face, step, this.moving && step === 1 ? -1 : 0);
        if (this.held === "waifu") drawPal(gg, x - this.face * 10, hy - 2, t);
        else if (this.held) {
          const swing = this.snake?.struck && this.snake.t < 0.25 ? 6 : 0;
          drawItem(gg, this.held, Math.round(x + this.face * (7 + swing) - 6), Math.round(hy - 14 + (this.moving && step === 1 ? -1 : 0)), 1);
        }
      },
    });
    drawSorted(g, list);
    // The snake itself, flying above everything.
    if (s) this.flyingSnake(g, s, hx, hy, t);

    const tone = TONES[this.tod];
    for (const veil of tone.veils) {
      g.fillStyle = veil;
      g.fillRect(cx, cy, VIEW_W, VIEW_H);
    }
    if (tone.lift) {
      g.globalCompositeOperation = "lighter";
      g.fillStyle = tone.lift;
      g.fillRect(cx, cy, VIEW_W, VIEW_H);
    }
    // The torch the hero carries.
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = Math.max(0.35, tone.glow);
    const lx = hx + this.face * 5, ly = hy - 11;
    const flick = 0.9 + 0.1 * Math.sin(t * 9);
    const grad = g.createRadialGradient(lx, ly, 1, lx, ly, 46 * flick);
    grad.addColorStop(0, "rgba(255,190,100,0.55)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(lx - 48, ly - 48, 96, 96);
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    g.restore();

    g.globalAlpha = tone.fog;
    const fx = -((t * 5 + this.cam.x * 0.5) % 128);
    const fy = -((t * 1.5 + this.cam.y * 0.5) % 128);
    for (let x = fx; x < VIEW_W; x += 128) for (let y = fy; y < VIEW_H; y += 128) g.drawImage(this.fog, Math.round(x), Math.round(y));
    g.globalAlpha = 1;
    const vg = g.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.35, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.62);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, tone.vignette);
    g.fillStyle = vg;
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    if (this.flash > 0) {
      g.fillStyle = `rgba(200,20,20,${Math.min(0.4, this.flash)})`;
      g.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }

  /** Freddy and his arms. The hands are where the move says they are. */
  private drawFreddy(g: CanvasRenderingContext2D, f: Freddy, t: number) {
    this.hands = [];
    const fx = f.x * TS, fy = f.y * TS + 7;
    const hxp = this.hx * TS, hyp = this.hy * TS - 6;
    const sy = fy - 14;
    const walking = f.state === "chase" || f.state === "retreat" || f.state === "defeated";
    const step = walking ? (Math.floor(t * 7) % 2 === 0 ? 1 : 2) : 0;
    if (f.state === "dazed") {
      drawPerson(g, FREDDY_LOOK, fx + Math.sin(t * 9) * 1.5, fy, f.face, 0, 0);
      g.fillStyle = "#f4e27a";
      for (let i = 0; i < 3; i++) g.fillRect(Math.round(fx + Math.cos(t * 6 + i * 2.1) * 7), Math.round(fy - 26 + Math.sin(t * 6 + i * 2.1) * 2), 2, 2);
    } else {
      drawPerson(g, FREDDY_LOOK, fx, fy, f.face, step, 0);
    }
    const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
    const arm = (sgn: number, hx2: number, hy2: number) => {
      const sx2 = fx + sgn * 3;
      const sy2 = sy + 6;
      g.strokeStyle = FREDDY_LOOK.body;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(sx2, sy2);
      g.lineTo(hx2, hy2);
      g.stroke();
      g.strokeStyle = FREDDY_LOOK.accent;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(sx2, sy2 + 1);
      g.lineTo(hx2, hy2 + 1);
      this.hands.push({ sx: sx2, sy: sy2, x: hx2, y: hy2 });
      g.stroke();
      g.fillStyle = FREDDY_LOOK.skin;
      g.fillRect(Math.round(hx2 - 2), Math.round(hy2 - 2), 4, 4);
      g.fillRect(Math.round(hx2 - 3 + (hx2 > sx2 ? 4 : 0)), Math.round(hy2 - 3), 1, 2);
    };
    for (const sgn of [-1, 1]) {
      let ax = fx + sgn * 6, ay = sy + 16; // the long arms hang to the knees
      if (f.state === "windup" && f.move === "reach") {
        ax = fx + sgn * 8 + Math.sin(t * 40) * 0.8;
        ay = sy - 6 - (f.t / f.dur) * 5;
      } else if (f.state === "reach") {
        const p = Math.min(1, f.t / 0.45);
        ax = lerp(fx + sgn * 8, hxp + sgn * 4, p);
        ay = lerp(sy - 6, hyp - 1, p);
      } else if (f.state === "windup" && f.move === "swing") {
        if (sgn === f.side) {
          ax = fx + f.side * 22 + Math.sin(t * 40) * 0.8;
          ay = sy - 26;
        }
      } else if (f.state === "swing") {
        if (sgn === f.side) {
          const p = Math.min(1, f.t / 0.5);
          ax = lerp(fx + f.side * 22, hxp - f.side * 4, p);
          ay = lerp(sy - 26, hyp, p) - Math.sin(p * Math.PI) * 6;
        }
      } else if (f.state === "push") {
        const dir = f.face;
        if (f.t < 0.5) {
          // Both hands drawn back to the chest, shaking.
          ax = fx - dir * 3 + Math.sin(t * 40) * 0.7;
          ay = sy + 10 + sgn * 2;
        } else {
          const p = Math.min(1, (f.t - 0.5) / 0.15);
          ax = fx + dir * (4 + p * 14);
          ay = sy + 9 + sgn * 2;
        }
      } else if (f.state === "block") {
        // Both forearms crossed high in front of his face.
        ax = fx + f.face * 7;
        ay = sy - 2 + sgn * 3;
      } else if (f.state === "gloat") {
        ax = fx + sgn * 9;
        ay = sy - 14 - Math.abs(Math.sin(t * 8)) * 3;
      } else if (f.state === "retreat") {
        ax = fx + sgn * 8;
        ay = sy - 8;
      }
      arm(sgn, ax, ay);
    }
    if (f.state === "push" && f.t >= 0.5) {
      // The shove: speed lines and a burst where the hands meet the hero.
      const k = Math.min(1, (f.t - 0.5) / 0.4);
      g.strokeStyle = `rgba(255,255,255,${1 - k})`;
      g.lineWidth = 1;
      const bx = fx + f.face * 21, by = sy + 10;
      for (let i = -1; i <= 1; i++) {
        g.beginPath();
        g.moveTo(bx + f.face * 2, by + i * 4);
        g.lineTo(bx + f.face * (7 + k * 6), by + i * 6);
        g.stroke();
      }
      g.fillStyle = `rgba(255,240,160,${0.9 - k})`;
      g.fillRect(Math.round(bx - 2), Math.round(by - 2), 4, 4);
    }
    if (this.freddyTappable) {
      // A pulsing ring: tap Freddy, or his hands, now.
      g.strokeStyle = `rgba(255,220,120,${0.6 + 0.4 * Math.sin(t * 20)})`;
      g.lineWidth = 1;
      g.beginPath();
      g.arc(Math.round(fx), Math.round(fy - 6), 16, 0, 6.28);
      g.stroke();
      for (const h of this.hands) {
        g.beginPath();
        g.arc(Math.round(h.x), Math.round(h.y), 7, 0, 6.28);
        g.stroke();
      }
    }
    if (f.state === "windup") {
      g.fillStyle = "#e23a3a";
      g.fillRect(Math.round(fx - 1), Math.round(fy - 40), 3, 7);
      g.fillRect(Math.round(fx - 1), Math.round(fy - 31), 3, 3);
    }
  }

  private flyingSnake(g: CanvasRenderingContext2D, s: Snake, hx: number, hy: number, t: number) {
    if (s.phase === "shadow") {
      // Far overhead, only a speck and a flicker of wings.
      const k = Math.min(1, s.t / SHADOW_TIME);
      const R = 78 - 70 * k * k;
      const sx = hx + Math.cos(s.ang) * R, sy = hy - 4 + Math.sin(s.ang) * R * 0.55 - (46 - 30 * k);
      if (k > 0.35) this.drawSnake(g, sx, sy, t, -Math.sin(s.ang) * s.dir >= 0 ? 1 : -1, 0.6 + k * 0.4);
    } else if (s.phase === "dive") {
      const k = Math.min(1, s.t / DIVE_TIME);
      const x = hx + s.dir * (9 + (1 - k) * 34);
      const y = hy - 12 - (1 - k * k) * 36;
      this.drawSnake(g, x, y, t, s.dir, 1);
      if (this.snakeReady && k >= 0.3) {
        g.strokeStyle = `rgba(255,220,120,${0.6 + 0.4 * Math.sin(t * 20)})`;
        g.lineWidth = 1;
        g.beginPath();
        g.arc(Math.round(x), Math.round(y), 12, 0, 6.28);
        g.stroke();
      }
    } else {
      const k = Math.min(1, s.t / 1.3);
      if (s.end === "dead") {
        this.deadSnake(g, hx + s.dir * 10, hy - 3 + 3 * Math.min(1, k * 3));
      } else if (s.end === "stunned") {
        const x = hx + s.dir * 8 + Math.sin(t * 30) * (k < 0.6 ? 1.2 : 0);
        const y = k < 0.6 ? hy - 4 : hy - 4 - (k - 0.6) * 140;
        this.drawSnake(g, x, y, t, s.dir, 1, k < 0.6);
      } else {
        this.drawSnake(g, hx + s.dir * (4 + k * 90), hy - 18 - k * 70, t, s.dir, 1);
      }
    }
  }

  /** A flying snake: a wavy green body, wings, red eyes and two white fangs. dir 1 faces right. */
  private drawSnake(g: CanvasRenderingContext2D, x: number, y: number, t: number, dir: number, scale: number, limp = false) {
    const px = (v: number) => Math.round(v);
    const n = 7;
    const flap = limp ? 0 : Math.sin(t * 24);
    g.fillStyle = "rgba(160,190,150,0.8)";
    g.fillRect(px(x - dir * 4), px(y - 6 - flap * 4 * scale), 6, 1 + Math.round(3 * scale));
    g.fillRect(px(x - dir * 1), px(y - 5 + flap * 3 * scale), 5, 1 + Math.round(2 * scale));
    for (let i = n - 1; i >= 0; i--) {
      const bx = x - dir * i * 3 * scale;
      const by = y + Math.sin(t * 9 + i * 0.9) * 2 * scale + (limp ? i : 0);
      g.fillStyle = "#2f6a3a";
      g.fillRect(px(bx - 1), px(by - 1), 3, 3);
      g.fillStyle = "#c9b24a";
      g.fillRect(px(bx - 1), px(by + 1), 3, 1);
    }
    g.fillStyle = "#3a7d46";
    g.fillRect(px(x + dir * 1 - 2), px(y - 2), 5, 4);
    g.fillStyle = limp ? "#2a2a2a" : "#d83030";
    g.fillRect(px(x + dir * 2), px(y - 1), 1, 1);
    g.fillStyle = "#f4f0e0";
    g.fillRect(px(x + dir * 3), px(y + 2), 1, 2);
  }

  private deadSnake(g: CanvasRenderingContext2D, x: number, y: number) {
    g.fillStyle = "#2f6a3a";
    for (let i = 0; i < 7; i++) g.fillRect(Math.round(x - 9 + i * 3), Math.round(y + (i % 2)), 3, 2);
    g.fillStyle = "#c9b24a";
    g.fillRect(Math.round(x - 9), Math.round(y + 2), 20, 1);
    g.fillStyle = "#222";
    g.fillRect(Math.round(x + 10), Math.round(y), 1, 1);
  }

  /** The big box: as big as a house, wooden, with iron bands and five heavy padlocks across the front. Open once freed. */
  private drawBox(g: CanvasRenderingContext2D, t: number) {
    const x = BOX.c0 * TS, y = BOX.r0 * TS;
    const w = (BOX.c1 - BOX.c0 + 1) * TS, h = (BOX.r1 - BOX.r0 + 1) * TS;
    const tm = this.relTimes();
    const p = this.boxOpen ? 1 : tm.lid; // how far the lid is up (0 to 1)
    const lerp = (a: number, b2: number, k: number) => a + (b2 - a) * k;
    g.fillStyle = "rgba(0,0,0,0.35)";
    g.fillRect(x - 2, y + h - 3, w + 6, 6);
    g.fillStyle = "#5a3d24";
    g.fillRect(x, y + 12, w, h - 12);
    for (let px = x + 2; px < x + w; px += 7) {
      g.fillStyle = hash(px, 1, 95) < 0.5 ? "#6a4a2c" : "#4e341e";
      g.fillRect(px, y + 14, 5, h - 16);
    }
    if (p > 0) {
      // The dark inside, seen as the lid lifts.
      g.fillStyle = `rgba(20,16,12,${p})`;
      g.fillRect(x + 2, y + 6, w - 4, 12);
    }
    // The people in the box (heads at the opening), behind the front of the box.
    if (this.rel && p > 0.3) this.drawRelActors(g, t, "inside");
    // The lid: closed it covers the top, open it stands back above the box.
    const ly = lerp(y + 2, y - 14, p), lh = lerp(14, 8, p);
    g.fillStyle = "#7a5632";
    g.fillRect(x - 3, Math.round(ly), w + 6, Math.round(lh));
    g.fillStyle = "#8f6a40";
    g.fillRect(x - 3, Math.round(ly), w + 6, 2);
    g.fillStyle = "#3e2a18";
    g.fillRect(x - 3, Math.round(ly + lh - 1), w + 6, 2);
    // Iron bands.
    g.fillStyle = "#2c2c32";
    for (const bx of [x + 6, x + w / 2 - 3, x + w - 12]) g.fillRect(Math.round(bx), y + 16, 6, h - 18);
    g.fillRect(x, y + 36, w, 5);
    // Five padlocks: hanging, falling one by one, then lying on the ground.
    const gap = Math.round((w - 32) / 4);
    for (let i = 0; i < 5; i++) {
      const lx = x + 12 + i * gap, ly2 = y + 34;
      const tf = tm.locks - i * LOCK_GAP; // seconds since this one let go
      const down = this.locksGone || tf >= LOCK_FALL;
      if (down) {
        // Lying in the dust in front of the box.
        const gx = lx + Math.round((hash(i, 3, 96) - 0.5) * 10), gy = y + h + 3 + Math.round(hash(i, 4, 96) * 4);
        g.fillStyle = "#8a6a1a";
        g.fillRect(gx, gy + 3, 8, 2);
        g.fillStyle = "#c9962a";
        g.fillRect(gx, gy, 8, 4);
        g.fillStyle = "#9a9aa4";
        g.fillRect(gx + 5, gy - 2, 1, 2);
        g.fillRect(gx + 5, gy - 3, 4, 1);
        continue;
      }
      const fall = tf > 0 ? tf : 0;
      const oy = 0.5 * 260 * fall * fall, ox = fall * (i % 2 ? 5 : -5);
      const lyy = Math.round(ly2 + oy), lxx = Math.round(lx + ox);
      g.save();
      if (fall > 0) {
        g.translate(lxx + 4, lyy + 4);
        g.rotate(fall * (i % 2 ? 5 : -5));
        g.translate(-(lxx + 4), -(lyy + 4));
      }
      g.fillStyle = "#c9962a";
      g.fillRect(lxx, lyy, 8, 8);
      g.fillStyle = "#8a6a1a";
      g.fillRect(lxx, lyy + 6, 8, 2);
      g.fillStyle = "#3a2a0a";
      g.fillRect(lxx + 3, lyy + 3, 2, 3);
      g.fillStyle = "#9a9aa4";
      if (fall > 0) {
        g.fillRect(lxx + 6, lyy - 4, 1, 4);
        g.fillRect(lxx + 6, lyy - 5, 4, 1);
      } else {
        g.fillRect(lxx + 1, lyy - 3, 1, 3);
        g.fillRect(lxx + 6, lyy - 3, 1, 3);
        g.fillRect(lxx + 1, lyy - 4, 6, 1);
      }
      g.restore();
    }
    // Something stirs inside.
    if (!this.boxOpen && !this.rel && Math.floor(t * 0.7) % 4 === 0) {
      g.fillStyle = "rgba(0,0,0,0.5)";
      g.fillRect(x + w / 2 - 14, y + 50, 6, 2);
    }
    // cowlevel and Spoon, once they are out.
    if (this.rel) this.drawRelActors(g, t, "outside");
  }

  /** cowlevel and Spoon in the opening of the box (clipped to the top of it), or jumping and standing outside it. */
  private drawRelActors(g: CanvasRenderingContext2D, t: number, where: "inside" | "outside") {
    const y = BOX.r0 * TS;
    for (const who of ["cow", "spoon"] as const) {
      const a = this.relActor(who);
      const inBox = a.stage === "peek" || a.stage === "rise";
      if ((where === "inside") !== inBox) continue;
      g.save();
      if (inBox) {
        g.beginPath();
        g.rect(BOX.c0 * TS, y - 60, (BOX.c1 - BOX.c0 + 1) * TS, 72);
        g.clip();
      }
      g.globalAlpha = a.alpha;
      const bob = a.stage === "stand" && Math.floor(t * 2 + (who === "cow" ? 0 : 1)) % 2 ? -1 : 0;
      drawPerson(g, LOOKS[who], Math.round(a.x), Math.round(a.y), a.face, a.stage === "jump" || a.stage === "leave" ? 1 + (Math.floor(t * 8) % 2) : 0, bob);
      g.restore();
    }
  }
}
