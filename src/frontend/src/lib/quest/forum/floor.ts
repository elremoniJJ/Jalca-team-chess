/**
 * The canyon floor: a dark cave at the bottom of the wall. A torch lights a small circle around the hero;
 * skeletons, goblins and wraiths live in it; and somewhere far inside, a faint pink glow and a voice
 * belong to Henry's Waifu. Walks like the town (tap to go), and a tap on a monster beside you swings the hammer.
 */
import { drawSorted } from "./dance";
import { LOOKS, drawPerson, hash, mk, vnoise, type Cvs } from "./art";
import { drawCourageAura } from "./courage";
import { VIEW_H, VIEW_W } from "./scene";
import { TS } from "./world";

export const FLW = 56;
export const FLH = 44;
/** The same ten hit points he has on the wall, so what he arrives with carries straight over. */
export const HERO_MAX_HP = 10;
export const SWING_COOLDOWN = 0.5;
export const REACH = 1.5;
export const WALK = 3.2;
/** Seconds without a hit before the hero gets a hit point back. */
export const CATCH_BREATH = 22;

export const SPAWN = { r: 5, c: 4 };
export const WAIFU_AT = { r: 39, c: 49 };

type Rect = [number, number, number, number]; // r0, c0, r1, c1 inclusive

/** Rooms and the passages between them. */
const ROOMS: Rect[] = [
  [3, 2, 9, 10], // A: where the wall comes down
  [6, 11, 7, 21], // A to B
  [2, 22, 13, 35], // B: the skeleton hall
  [14, 33, 19, 34], // B to C
  [20, 24, 29, 40], // C: the goblin cave
  [24, 12, 25, 23], // C to D
  [18, 2, 32, 11], // D: the wraith hall
  [33, 5, 36, 6], // D to E
  [37, 4, 43, 22], // E: all of them together
  [40, 23, 41, 34], // E to F
  [34, 35, 43, 52], // F: her cave
  [7, 36, 8, 42], // a side passage from B...
  [4, 43, 11, 48], // ...to a dead end
  [30, 30, 31, 31], // a side passage from C...
  [32, 27, 36, 33], // ...to another dead end
];
/** Pillars of rock standing in the rooms, for cover. */
const PILLARS: [number, number][] = [
  [5, 28], [9, 24], [9, 33], [7, 26], [23, 32], [26, 30], [25, 38], [22, 7], [27, 5], [27, 9],
  [40, 8], [41, 13], [39, 18], [38, 39], [41, 48], [36, 45]
];

export interface FloorMap {
  floor: Uint8Array;
}

export function buildFloor(): FloorMap {
  const floor = new Uint8Array(FLW * FLH);
  for (const [r0, c0, r1, c1] of ROOMS) for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) floor[r * FLW + c] = 1;
  for (const [r, c] of PILLARS) floor[r * FLW + c] = 0;
  return { floor };
}

export function floorPath(m: FloorMap, a: { r: number; c: number }, b: { r: number; c: number }): { r: number; c: number }[] {
  const key = (r: number, c: number) => r * FLW + c;
  if (b.r < 0 || b.c < 0 || b.r >= FLH || b.c >= FLW || !m.floor[key(b.r, b.c)]) return [];
  const prev = new Map<number, number>([[key(a.r, a.c), -1]]);
  const q = [{ r: a.r, c: a.c }];
  for (let i = 0; i < q.length; i++) {
    const p = q[i];
    if (p.r === b.r && p.c === b.c) break;
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const r = p.r + dr, c = p.c + dc;
      if (r < 0 || c < 0 || r >= FLH || c >= FLW) continue;
      const k = key(r, c);
      if (prev.has(k) || !m.floor[k]) continue;
      prev.set(k, key(p.r, p.c));
      q.push({ r, c });
    }
  }
  if (!prev.has(key(b.r, b.c))) return [];
  const out: { r: number; c: number }[] = [];
  let k = key(b.r, b.c);
  while (k !== key(a.r, a.c)) {
    out.push({ r: Math.floor(k / FLW), c: k % FLW });
    k = prev.get(k) as number;
  }
  return out.reverse();
}

/** Steps (tiles) from every tile to the target, through floor only. 9999 = unreachable. */
export function distanceField(m: FloorMap, r: number, c: number): Int16Array {
  const d = new Int16Array(FLW * FLH).fill(9999);
  const q: number[] = [];
  d[r * FLW + c] = 0;
  q.push(r * FLW + c);
  for (let i = 0; i < q.length; i++) {
    const k = q[i];
    const kr = Math.floor(k / FLW), kc = k % FLW;
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const rr = kr + dr, cc = kc + dc;
      if (rr < 0 || cc < 0 || rr >= FLH || cc >= FLW) continue;
      const n = rr * FLW + cc;
      if (!m.floor[n] || d[n] !== 9999) continue;
      d[n] = d[k] + 1;
      q.push(n);
    }
  }
  return d;
}

// ------------------------------------------------------------------ monsters

export type Kind = "skeleton" | "goblin" | "wraith";
export interface Monster {
  kind: Kind;
  x: number;
  y: number;
  hp: number;
  /** Seconds the hero has stood beside it. */
  adj: number;
  /** chase, flee, idle */
  mode: "idle" | "chase" | "flee";
  modeT: number;
  tx: number;
  ty: number;
  /** Wraiths: seconds into their appear/vanish cycle. */
  cyc: number;
  hurt: number;
  dying: number;
  face: number;
  raise: number;
  seed: number;
}

const SPECS: Record<Kind, { hp: number; speed: number; sight: number; hitAfter: number; flee: number; fleeSpeed: number }> = {
  skeleton: { hp: 2, speed: 1.7, sight: 9, hitAfter: 1.0, flee: 0, fleeSpeed: 0 },
  goblin: { hp: 1, speed: 3.6, sight: 11, hitAfter: 1.0, flee: 2.4, fleeSpeed: 4.6 },
  wraith: { hp: 1, speed: 2.1, sight: 10, hitAfter: 0.8, flee: 1.0, fleeSpeed: 2.6 },
};
/** A wraith is there for this long, then gone for this long. */
export const WRAITH_SHOWN = 2.8;
export const WRAITH_GONE = 1.7;

const SPAWNS: [Kind, number, number][] = [
  ["skeleton", 6, 16],
  ["skeleton", 4, 25], ["skeleton", 8, 30], ["skeleton", 11, 26], ["skeleton", 5, 33],
  ["goblin", 22, 28], ["goblin", 26, 36], ["goblin", 23, 38], ["goblin", 27, 27],
  ["wraith", 21, 5], ["wraith", 25, 8], ["wraith", 29, 4], ["wraith", 23, 10],
  ["skeleton", 39, 9], ["skeleton", 41, 17], ["goblin", 40, 12], ["goblin", 38, 20], ["wraith", 42, 14], ["wraith", 39, 16],
  ["goblin", 40, 28],
  ["skeleton", 37, 42], ["skeleton", 41, 44], ["wraith", 36, 40],
];

export function makeMonsters(): Monster[] {
  return SPAWNS.map(([kind, r, c], i) => ({
    kind, x: c + 0.5, y: r + 0.5, hp: SPECS[kind].hp, adj: 0, mode: "idle", modeT: 0, tx: c, ty: r, cyc: (i * 1.3) % (WRAITH_SHOWN + WRAITH_GONE),
    hurt: 0, dying: 0, face: i % 2 ? 1 : -1, raise: 0, seed: i,
  }));
}

export const wraithShown = (m: Monster) => m.kind !== "wraith" || m.cyc < WRAITH_SHOWN;

// ------------------------------------------------------------------ scene

export type FloorPhase = "play" | "talk" | "dead";

export class FloorScene {
  map = buildFloor();
  ground: Cvs;
  dark: Cvs;
  hx = SPAWN.c + 0.5;
  hy = SPAWN.r + 0.5;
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
    this.cam.x = Math.max(0, Math.min(FLW * TS - VIEW_W, this.cam.x + dx));
    this.cam.y = Math.max(0, Math.min(FLH * TS - VIEW_H, this.cam.y + dy));
  }
  hp = HERO_MAX_HP;
  invuln = 0;
  cool = 0;
  swing = 0;
  swingDir = 1;
  phase: FloorPhase = "play";
  monsters = makeMonsters();
  dist: Int16Array = new Int16Array(FLW * FLH).fill(9999);
  distT = 0;
  clock = 0;
  voice = "";
  voiceT = 3;
  /** Total seconds spent playing, for the pace of the level. */
  played = 0;
  killed = 0;
  /** Set once when the hero reaches her. */
  reached = false;
  hitFlash = 0;
  /** Seconds since the hero was last hurt. */
  calm = 0;
  /** Steps from every tile to her. */
  wdist: Int16Array;

  constructor() {
    this.wdist = distanceField(this.map, WAIFU_AT.r, WAIFU_AT.c);
    this.ground = makeFloorGround(this.map);
    this.dark = mk(VIEW_W, VIEW_H).cv;
    this.snapCamera();
  }

  tile() {
    return { r: Math.floor(this.hy), c: Math.floor(this.hx) };
  }

  walkTo(r: number, c: number): boolean {
    const p = floorPath(this.map, this.tile(), { r, c });
    if (!p.length) return false;
    this.path = p;
    return true;
  }

  /** A tap at a world position (pixels). Returns what it did. */
  tap(wx: number, wy: number): "swing" | "walk" | "chase" | "none" {
    if (this.phase !== "play") return "none";
    // The nearest shown monster to the tap.
    let best: Monster | null = null;
    let bd = 20;
    for (const m of this.monsters) {
      if (m.dying > 0 || !wraithShown(m)) continue;
      const d = Math.hypot(m.x * TS - wx, m.y * TS - 6 - wy);
      if (d < bd) {
        bd = d;
        best = m;
      }
    }
    if (best) {
      const gap = Math.hypot(best.x - this.hx, best.y - this.hy);
      if (gap <= REACH) {
        this.swingAt(best);
        return "swing";
      }
      // Walk toward it: the tile on its side nearest the hero.
      const bt = { r: Math.floor(best.y), c: Math.floor(best.x) };
      const opts = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => ({ r: bt.r + a, c: bt.c + b }));
      let pick: { r: number; c: number }[] = [];
      for (const o of opts) {
        const p = floorPath(this.map, this.tile(), o);
        if (p.length && (!pick.length || p.length < pick.length)) pick = p;
      }
      if (pick.length) {
        this.path = pick;
        return "chase";
      }
      return "none";
    }
    return this.walkTo(Math.floor(wy / TS), Math.floor(wx / TS)) ? "walk" : "none";
  }

  /** Swing the hammer: hurts one monster within reach. */
  swingAt(m: Monster | null): boolean {
    if (this.cool > 0 || this.phase !== "play") return false;
    this.cool = SWING_COOLDOWN;
    this.swing = 0.25;
    if (m) {
      this.swingDir = m.x < this.hx ? -1 : 1;
      this.face = this.swingDir;
      this.path = [];
      m.hp -= 1;
      m.hurt = 0.25;
      // Knocked back a little.
      const dx = m.x - this.hx, dy = m.y - this.hy, d = Math.hypot(dx, dy) || 1;
      const nx = m.x + (dx / d) * 0.5, ny = m.y + (dy / d) * 0.5;
      if (this.map.floor[Math.floor(ny) * FLW + Math.floor(nx)]) {
        m.x = nx;
        m.y = ny;
      }
      if (m.hp <= 0) {
        m.dying = 0.5;
        this.killed++;
      }
    }
    return true;
  }

  private hurtHero() {
    if (this.invuln > 0) return;
    this.hp -= 1;
    this.invuln = 0.6;
    this.hitFlash = 0.35;
    this.calm = 0;
    if (this.hp <= 0) {
      this.hp = 0;
      this.phase = "dead";
      this.path = [];
    }
  }

  private canStand(x: number, y: number) {
    const c = Math.floor(x), r = Math.floor(y);
    return r >= 0 && c >= 0 && r < FLH && c < FLW && this.map.floor[r * FLW + c] === 1;
  }

  private moveMonster(m: Monster, speed: number, dt: number, away: boolean) {
    const mt = { r: Math.floor(m.y), c: Math.floor(m.x) };
    const here = this.dist[mt.r * FLW + mt.c];
    // Close to the hero: go straight at them (or straight away along the best open tile).
    if (!away && here <= 1) {
      const dx = this.hx - m.x, dy = this.hy - m.y, d = Math.hypot(dx, dy);
      if (d > 0.85) this.slide(m, (dx / d) * speed * dt, (dy / d) * speed * dt);
      return;
    }
    // Pick the next tile when the last one is reached.
    const cx = m.tx + 0.5, cy = m.ty + 0.5;
    if (Math.hypot(cx - m.x, cy - m.y) < 0.12 || this.dist[m.ty * FLW + m.tx] === undefined) {
      let bestD = away ? -1 : 99999;
      let best = { r: mt.r, c: mt.c };
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const r = mt.r + dr, c = mt.c + dc;
        if (r < 0 || c < 0 || r >= FLH || c >= FLW || !this.map.floor[r * FLW + c]) continue;
        const d = this.dist[r * FLW + c];
        if (d >= 9999) continue;
        if (away ? d > bestD : d < bestD) {
          bestD = d;
          best = { r, c };
        }
      }
      m.tx = best.c;
      m.ty = best.r;
    }
    const dx = m.tx + 0.5 - m.x, dy = m.ty + 0.5 - m.y, d = Math.hypot(dx, dy);
    if (d > 0.01) {
      m.face = dx < -0.01 ? -1 : dx > 0.01 ? 1 : m.face;
      this.slide(m, (dx / d) * Math.min(d, speed * dt), (dy / d) * Math.min(d, speed * dt));
    }
  }

  private slide(m: Monster, dx: number, dy: number) {
    const sep = (x: number, y: number) => {
      for (const o of this.monsters) {
        if (o === m || o.dying > 0) continue;
        if (Math.hypot(o.x - x, o.y - y) < 0.55) return false;
      }
      return true;
    };
    if (this.canStand(m.x + dx, m.y) && sep(m.x + dx, m.y)) m.x += dx;
    if (this.canStand(m.x, m.y + dy) && sep(m.x, m.y + dy)) m.y += dy;
  }

  update(dt: number) {
    this.clock += dt;
    if (this.phase === "play") this.played += dt;
    this.cool = Math.max(0, this.cool - dt);
    this.swing = Math.max(0, this.swing - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    this.moving = false;

    if (this.phase === "play") {
      // The hero walks.
      const next = this.path[0];
      if (next) {
        const tx = next.c + 0.5, ty = next.r + 0.5;
        const dx = tx - this.hx, dy = ty - this.hy;
        const dist = Math.hypot(dx, dy);
        const step = WALK * dt;
        if (dx) this.face = dx < 0 ? -1 : 1;
        this.moving = true;
        this.walkClock += dt;
        if (dist <= step) {
          this.hx = tx;
          this.hy = ty;
          this.path.shift();
        } else {
          this.hx += (dx / dist) * step;
          this.hy += (dy / dist) * step;
        }
      }
      // The monsters.
      this.calm += dt;
      if (this.calm >= CATCH_BREATH && this.hp < HERO_MAX_HP) {
        this.hp += 1;
        this.calm = 0;
      }
      this.distT -= dt;
      if (this.distT <= 0) {
        this.distT = 0.2;
        const t = this.tile();
        this.dist = distanceField(this.map, t.r, t.c);
      }
      for (const m of this.monsters) this.updateMonster(m, dt);
      this.monsters = this.monsters.filter((m) => m.hp > 0 || m.dying > 0);
      // The Waifu.
      if (Math.hypot(this.hx - (WAIFU_AT.c + 0.5), this.hy - (WAIFU_AT.r + 0.5)) < 2.2 && !this.reached) {
        this.reached = true;
        this.phase = "talk";
        this.path = [];
      }
      // Her voice.
      this.voiceT -= dt;
      if (this.voiceT <= 0) {
        this.voiceT = 7;
        this.voice = this.voiceLine();
      }
    }
    if (this.free) {
      this.freeT -= dt;
      if (this.freeT <= 0) this.free = false;
      return;
    }
    // The camera.
    const tx = Math.max(0, Math.min(FLW * TS - VIEW_W, this.hx * TS - VIEW_W / 2));
    const ty = Math.max(0, Math.min(FLH * TS - VIEW_H, this.hy * TS - VIEW_H / 2));
    this.cam.x += (tx - this.cam.x) * Math.min(1, dt * 6);
    this.cam.y += (ty - this.cam.y) * Math.min(1, dt * 6);
  }

  private updateMonster(m: Monster, dt: number) {
    if (m.dying > 0) {
      m.dying -= dt;
      return;
    }
    m.hurt = Math.max(0, m.hurt - dt);
    const sp = SPECS[m.kind];
    if (m.kind === "wraith") m.cyc = (m.cyc + dt) % (WRAITH_SHOWN + WRAITH_GONE);
    const mt = { r: Math.floor(m.y), c: Math.floor(m.x) };
    const steps = this.dist[mt.r * FLW + mt.c];
    const euclid = Math.hypot(m.x - this.hx, m.y - this.hy);
    if (m.mode === "flee") {
      m.modeT -= dt;
      this.moveMonster(m, sp.fleeSpeed, dt, true);
      if (m.modeT <= 0) m.mode = "chase";
      return;
    }
    if (steps > sp.sight) {
      m.mode = "idle";
      m.adj = 0;
      return;
    }
    m.mode = "chase";
    // A wraith that has faded cannot hurt, and moves only a little.
    const shown = wraithShown(m);
    const speed = m.kind === "wraith" && !shown ? sp.speed * 0.7 : sp.speed;
    if (euclid > 1.05) {
      m.adj = Math.max(0, m.adj - dt * 2);
      this.moveMonster(m, speed, dt, false);
    } else {
      this.moveMonster(m, speed, dt, false);
      if (shown) {
        m.adj += dt;
        m.raise = Math.min(1, m.adj / sp.hitAfter);
        if (m.adj >= sp.hitAfter) {
          this.hurtHero();
          m.adj = 0;
          m.raise = 0;
          if (sp.flee > 0) {
            m.mode = "flee";
            m.modeT = sp.flee;
          }
        }
      }
    }
    if (euclid > 1.05) m.raise = 0;
  }

  /** Where her voice seems to come from: the echo follows the passages, so it points along the way. */
  voiceLine(): string {
    const t = this.tile();
    const steps = this.wdist[t.r * FLW + t.c];
    // Walk six tiles along the way to her, and say which way that lies.
    let r = t.r, c = t.c;
    for (let i = 0; i < 6 && this.wdist[r * FLW + c] > 0; i++) {
      let best = { r, c };
      let bd = this.wdist[r * FLW + c];
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const rr = r + dr, cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= FLH || cc >= FLW) continue;
        const d = this.wdist[rr * FLW + cc];
        if (d < bd) {
          bd = d;
          best = { r: rr, c: cc };
        }
      }
      r = best.r;
      c = best.c;
    }
    const dx = c - t.c, dy = r - t.r;
    const ang = Math.atan2(-dy, dx);
    const names = ["east", "north-east", "north", "north-west", "west", "south-west", "south", "south-east"];
    const dir = names[((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8];
    if (steps < 10) return "\"I can see your light! I am so close...\"";
    if (steps < 35) return `"Over here! The sound is coming along the passage, to the ${dir}."`;
    if (steps < 80) return `"Is somebody there? Please... it echoes from the ${dir}."`;
    return "\"Hello? Is anybody up there? It is so dark...\"";
  }

  snapCamera() {
    this.cam.x = Math.max(0, Math.min(FLW * TS - VIEW_W, this.hx * TS - VIEW_W / 2));
    this.cam.y = Math.max(0, Math.min(FLH * TS - VIEW_H, this.hy * TS - VIEW_H / 2));
  }

  /** Back on her feet with full hit points at the very start of the floor (used if the player retries in place). */
  /** Arrive with the hit points he had at the end of the descent. */
  arriveWith(hp: number) {
    this.hp = Math.max(1, Math.min(HERO_MAX_HP, Math.round(hp)));
  }

  reset() {
    this.hp = HERO_MAX_HP;
    this.hx = SPAWN.c + 0.5;
    this.hy = SPAWN.r + 0.5;
    this.path = [];
    this.monsters = makeMonsters();
    this.phase = "play";
    this.invuln = 0;
    this.reached = false;
    this.snapCamera();
  }

  // ---------------------------------------------------------------- drawing

  draw(g: CanvasRenderingContext2D, t: number) {
    g.imageSmoothingEnabled = false;
    const cx = Math.round(this.cam.x), cy = Math.round(this.cam.y);
    g.save();
    g.clearRect(0, 0, VIEW_W, VIEW_H);
    g.translate(-cx, -cy);
    g.drawImage(this.ground, 0, 0);
    const list: { y: number; dance?: boolean; draw: (g: CanvasRenderingContext2D) => void }[] = [];
    // Her, on a flat stone.
    list.push({ dance: true, y: (WAIFU_AT.r + 0.5) * TS + 6, draw: (gg) => drawWaifu(gg, (WAIFU_AT.c + 0.5) * TS, (WAIFU_AT.r + 0.5) * TS + 8, t, this.phase === "talk") });
    for (const m of this.monsters) {
      const sx = m.x * TS, sy = m.y * TS + 6;
      if (sx < cx - 20 || sx > cx + VIEW_W + 20 || sy < cy - 20 || sy > cy + VIEW_H + 30) continue;
      list.push({ dance: true, y: sy, draw: (gg) => drawMonster(gg, m, t) });
    }
    const step = this.moving ? (Math.floor(this.walkClock * 8) % 2 === 0 ? 1 : 2) : 0;
    list.push({ dance: true,
      y: this.hy * TS + 7,
      draw: (gg) => {
        const blink = this.invuln > 0 && Math.floor(t * 14) % 2 === 0;
        if (blink) gg.globalAlpha = 0.45;
        drawCourageAura(gg, this.hx * TS, this.hy * TS + 7, t);
        drawPerson(gg, LOOKS.hero, this.hx * TS, this.hy * TS + 7, this.face, step, this.moving && step === 1 ? -1 : 0);
        gg.globalAlpha = 1;
        drawHeroKit(gg, this.hx * TS, this.hy * TS + 7, this.face, this.swing, this.swingDir, t);
      },
    });
    drawSorted(g, list);
    g.restore();

    // The dark: everything outside the torchlight is nearly black.
    const dk = this.dark.getContext("2d") as CanvasRenderingContext2D;
    dk.globalCompositeOperation = "source-over";
    dk.clearRect(0, 0, VIEW_W, VIEW_H);
    dk.fillStyle = "rgba(2,3,8,0.965)";
    dk.fillRect(0, 0, VIEW_W, VIEW_H);
    dk.globalCompositeOperation = "destination-out";
    const lx = this.hx * TS + this.face * 5 - cx, ly = this.hy * TS - 6 - cy;
    const flick = 0.94 + 0.06 * Math.sin(t * 9) + 0.03 * Math.sin(t * 23);
    const R = 74 * flick;
    const gr = dk.createRadialGradient(lx, ly, 6, lx, ly, R);
    gr.addColorStop(0, "rgba(0,0,0,1)");
    gr.addColorStop(0.55, "rgba(0,0,0,0.88)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    dk.fillStyle = gr;
    dk.fillRect(lx - R, ly - R, R * 2, R * 2);
    g.drawImage(this.dark, 0, 0);

    // A warm cast on the torchlit ground.
    g.save();
    g.globalCompositeOperation = "lighter";
    const wg = g.createRadialGradient(lx, ly, 2, lx, ly, R * 0.8);
    wg.addColorStop(0, "rgba(255,170,80,0.28)");
    wg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = wg;
    g.fillRect(lx - R, ly - R, R * 2, R * 2);
    // Her glow, faint and pink, seen from far away through the dark.
    const wxp = (WAIFU_AT.c + 0.5) * TS - cx, wyp = (WAIFU_AT.r + 0.5) * TS - cy;
    const wd = Math.hypot(this.hx - (WAIFU_AT.c + 0.5), this.hy - (WAIFU_AT.r + 0.5));
    if (wd < 30) {
      const a = Math.max(0.1, Math.min(0.55, 0.62 - wd / 48)) * (0.85 + 0.15 * Math.sin(t * 2.2));
      const pg = g.createRadialGradient(wxp, wyp, 2, wxp, wyp, 26 + 10 * Math.sin(t * 2.2));
      pg.addColorStop(0, `rgba(255,140,200,${a})`);
      pg.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = pg;
      g.fillRect(wxp - 40, wyp - 40, 80, 80);
    }
    g.restore();
    // Eyes in the dark: wraiths and skeletons are seen by their glow before their shape.
    for (const m of this.monsters) {
      if (m.dying > 0 || !wraithShown(m)) continue;
      const ex = m.x * TS - cx, ey = m.y * TS - 6 - cy;
      if (ex < -10 || ex > VIEW_W + 10 || ey < -10 || ey > VIEW_H + 10) continue;
      if (Math.hypot(ex - lx, ey - ly) < R * 0.8) continue;
      if (Math.hypot(m.x - this.hx, m.y - this.hy) > 8 || m.mode === "idle") continue;
      g.fillStyle = m.kind === "goblin" ? "#e8d23a" : m.kind === "wraith" ? "#bfe6ff" : "#e0402a";
      g.fillRect(Math.round(ex - 2), Math.round(ey - 2), 1, 1);
      g.fillRect(Math.round(ex + 1), Math.round(ey - 2), 1, 1);
    }
    // A flash of red when she is hurt.
    if (this.hitFlash > 0) {
      g.fillStyle = `rgba(200,20,20,${this.hitFlash * 0.7})`;
      g.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    const vg = g.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.4, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.62);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.5)");
    g.fillStyle = vg;
    g.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

// ------------------------------------------------------------------ art

const FLOOR_COL = [[64, 56, 50], [58, 51, 46], [70, 62, 55], [52, 46, 42]];

function makeFloorGround(map: FloorMap): Cvs {
  const W = FLW * TS, H = FLH * TS;
  const { cv, g } = mk(W, H);
  const img = g.createImageData(W, H);
  const d = img.data;
  const K = (tx: number, ty: number) => (tx < 0 || ty < 0 || tx >= FLW || ty >= FLH ? 0 : map.floor[ty * FLW + tx]);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const nx = (vnoise(x / 5, y / 5, 61) - 0.5) * 6 + (hash(x, y, 3) - 0.5) * 1.4;
      const ny = (vnoise(x / 5, y / 5, 62) - 0.5) * 6 + (hash(x, y, 4) - 0.5) * 1.4;
      const k = K(Math.floor((x + nx) / TS), Math.floor((y + ny) / TS));
      let col: number[];
      if (k === 1) {
        const patch = vnoise(x / 6, y / 6, 7) * 0.7 + hash(x, y, 1) * 0.3;
        col = FLOOR_COL[Math.min(3, Math.floor(patch * 4))];
        if (hash(x, y, 9) < 0.012) col = [96, 86, 76];
        else if (hash(x, y, 10) < 0.01) col = [40, 35, 32];
      } else {
        // Rock. The face of a wall (rock with floor just below it) is lighter.
        const below = K(Math.floor((x + nx) / TS), Math.floor((y + ny + 7) / TS)) === 1;
        const band = vnoise(x / 8, y / 4, 11);
        if (below) col = [Math.floor(86 + band * 24), Math.floor(76 + band * 20), Math.floor(66 + band * 18)];
        else col = [Math.floor(26 + band * 12), Math.floor(23 + band * 10), Math.floor(22 + band * 9)];
        if (below && hash(x, y, 12) < 0.05) col = [52, 46, 40];
      }
      const i = (y * W + x) * 4;
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // Scatter: stones, bones, and the odd stalagmite along the wall.
  for (let r = 0; r < FLH; r++) {
    for (let c = 0; c < FLW; c++) {
      if (!map.floor[r * FLW + c]) continue;
      const h = hash(r, c, 80);
      const px = c * TS, py = r * TS;
      if (h < 0.05) {
        g.fillStyle = "#7a7064";
        g.fillRect(px + 3 + Math.floor(hash(r, c, 81) * 8), py + 4 + Math.floor(hash(r, c, 82) * 8), 3, 2);
        g.fillStyle = "#2a2622";
        g.fillRect(px + 3 + Math.floor(hash(r, c, 81) * 8), py + 6 + Math.floor(hash(r, c, 82) * 8), 3, 1);
      } else if (h < 0.075) {
        // A bone.
        const bx = px + 2 + Math.floor(hash(r, c, 83) * 9), by = py + 3 + Math.floor(hash(r, c, 84) * 9);
        g.fillStyle = "#cfc8b4";
        g.fillRect(bx, by, 5, 1);
        g.fillRect(bx - 1, by - 1, 1, 3);
        g.fillRect(bx + 5, by - 1, 1, 3);
      } else if (h < 0.095 && !map.floor[(r - 1) * FLW + c]) {
        // A stalagmite against the wall.
        g.fillStyle = "#4a423a";
        g.fillRect(px + 5, py + 4, 5, 5);
        g.fillRect(px + 6, py + 1, 3, 3);
        g.fillStyle = "#6a6054";
        g.fillRect(px + 6, py + 2, 1, 6);
      }
    }
  }
  return cv;
}

function blit(g: CanvasRenderingContext2D, rows: string[], pal: Record<string, string>, x: number, y: number, face: number) {
  const w = rows[0].length;
  for (let j = 0; j < rows.length; j++) {
    for (let i = 0; i < w; i++) {
      const ch = rows[j][face < 0 ? w - 1 - i : i];
      if (ch === ".") continue;
      g.fillStyle = pal[ch] ?? "#f0f";
      g.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1);
    }
  }
}

const SKEL = [
  "..wwww..",
  ".wwwwww.",
  ".wkwwkw.",
  ".wwwwww.",
  "..wkkw..",
  "w.wwww.w",
  "w.wdwdw.",
  "..wwww..",
  "..wdwd..",
  "..w..w..",
  ".ww..ww.",
];
const GOB = [
  "g......g",
  "gg.gg.gg",
  ".gyggyg.",
  ".gggggg.",
  "..gmmg..",
  ".dggggd.",
  "dd.gg.dd",
  "..g..g..",
  ".dd..dd.",
];
const WRA = [
  "...hhhh...",
  "..hhhhhh..",
  ".hhkkkkhh.",
  ".hhkwwkhh.",
  ".hhkkkkhh.",
  "..hhhhhh..",
  ".hhhhhhhh.",
  "hhhhhhhhhh",
  "hhhhhhhhhh",
  ".hhhhhhhh.",
  ".hh.hh.hh.",
  "..h..h..h.",
];

function drawMonster(g: CanvasRenderingContext2D, m: Monster, t: number) {
  const fade = m.dying > 0 ? m.dying / 0.5 : 1;
  const bob = m.mode === "idle" ? 0 : Math.floor(t * 8 + m.seed) % 2;
  const x = m.x * TS, y = m.y * TS + 6;
  g.save();
  g.globalAlpha = fade;
  // The ground shadow.
  g.fillStyle = "rgba(0,0,0,0.35)";
  g.fillRect(Math.round(x) - 4, Math.round(y) - 1, 8, 2);
  const flash = m.hurt > 0;
  if (m.kind === "skeleton") {
    const pal = { w: flash ? "#fff" : "#d8d4c4", d: "#8f8b7a", k: "#14100e" };
    blit(g, SKEL, pal, x - 4, y - 11 + bob, m.face);
    if (m.raise > 0.55) {
      // An arm raised to strike.
      g.fillStyle = flash ? "#fff" : "#d8d4c4";
      g.fillRect(Math.round(x) - 5, Math.round(y) - 15, 1, 5);
      g.fillRect(Math.round(x) + 4, Math.round(y) - 15, 1, 5);
      g.fillStyle = "#8a8a94";
      g.fillRect(Math.round(x + m.face * 5), Math.round(y) - 18, 1, 8);
    }
    g.fillStyle = "#e0402a";
    g.fillRect(Math.round(x) - 2, Math.round(y) - 9 + bob, 1, 1);
    g.fillRect(Math.round(x) + 1, Math.round(y) - 9 + bob, 1, 1);
  } else if (m.kind === "goblin") {
    const pal = { g: flash ? "#fff" : "#5a8a3a", d: "#3a5a26", y: "#f0d83a", m: "#2a1410" };
    blit(g, GOB, pal, x - 4, y - 9 + bob, m.face);
    if (m.raise > 0.4 || m.mode === "flee") {
      g.fillStyle = "#b8b8c4";
      g.fillRect(Math.round(x + m.face * 5), Math.round(y) - 8, 1, 4);
      g.fillStyle = "#6a4a28";
      g.fillRect(Math.round(x + m.face * 5), Math.round(y) - 4, 1, 2);
    }
  } else {
    const wob = Math.round(Math.sin(t * 3 + m.seed) * 1);
    const shown = wraithShown(m);
    // Fading in and out: half-seen near the edges of its time.
    const edge = Math.min(m.cyc, WRAITH_SHOWN - m.cyc, 0.5) / 0.5;
    g.globalAlpha = fade * (shown ? 0.45 + 0.4 * Math.max(0, Math.min(1, edge)) : 0.07);
    const pal = { h: flash ? "#fff" : "#7d8fb4", k: "#0c0e18", w: "#e8f4ff" };
    blit(g, WRA, pal, x - 5 + wob, y - 14 + bob, m.face);
    if (m.raise > 0.5 && shown) {
      g.fillStyle = "#cfe0ff";
      g.fillRect(Math.round(x) - 7, Math.round(y) - 11, 2, 5);
      g.fillRect(Math.round(x) + 5, Math.round(y) - 11, 2, 5);
    }
  }
  g.restore();
}

function drawHeroKit(g: CanvasRenderingContext2D, x: number, y: number, face: number, swing: number, swingDir: number, t: number) {
  // The torch, in the hand on the facing side.
  const tx = Math.round(x + face * 5), ty = Math.round(y - 11);
  g.fillStyle = "#6a4a28";
  g.fillRect(tx, ty, 1, 5);
  const fl = Math.floor(t * 12) % 2;
  g.fillStyle = "#ffb040";
  g.fillRect(tx - 1, ty - 3 - fl, 3, 3);
  g.fillStyle = "#fff0a0";
  g.fillRect(tx, ty - 2, 1, 1);
  // The hammer, on the other side; raised and swung when hitting.
  const dir = swing > 0 ? swingDir : -face;
  const k = swing > 0 ? 1 - swing / 0.25 : 0;
  const hx = Math.round(x + dir * (swing > 0 ? 3 + 7 * k : 5));
  const hy = Math.round(y - (swing > 0 ? 13 - 7 * k : 8));
  g.fillStyle = "#6a4a28";
  g.fillRect(hx, hy, 1, swing > 0 ? 6 : 5);
  g.fillStyle = "#9a9aa6";
  g.fillRect(hx - 2, hy - 2, 5, 3);
  g.fillStyle = "#c8c8d4";
  g.fillRect(hx - 2, hy - 2, 5, 1);
  if (swing > 0 && k > 0.55) {
    g.fillStyle = "rgba(255,240,200,0.7)";
    g.fillRect(hx + dir * 3, hy + 2, 3, 1);
  }
}

/** A pillow with an anime girl printed on it, lying on a flat stone: faded, crumpled and coming unstitched. */
function drawWaifu(g: CanvasRenderingContext2D, x: number, y: number, t: number, talking: boolean) {
  const px = Math.round(x) - 11, py = Math.round(y) - 28;
  g.fillStyle = "rgba(0,0,0,0.4)";
  g.fillRect(px - 2, py + 27, 28, 3);
  // The stone: flat, chipped, with a crack.
  g.fillStyle = "#4a423a";
  g.fillRect(px - 1, py + 24, 24, 5);
  g.fillStyle = "#6a6054";
  g.fillRect(px - 1, py + 24, 24, 1);
  g.fillStyle = "#2a2622";
  g.fillRect(px + 15, py + 25, 1, 3);
  g.fillRect(px + 16, py + 27, 2, 1);
  const bob = Math.round(Math.sin(t * 2.2) * 0.6);
  const y0 = py + bob;
  // The pillow: plump in the middle, pinched at the corners, a little flat on its left side.
  g.fillStyle = "#e9dfca";
  g.fillRect(px + 2, y0 + 1, 18, 23);
  g.fillRect(px + 1, y0 + 3, 20, 19);
  g.fillRect(px, y0 + 6, 22, 13);
  // Shading: a dirty, damp lower left, a lit upper right.
  g.fillStyle = "#cfc4aa";
  g.fillRect(px + 2, y0 + 23, 18, 1);
  g.fillRect(px + 21, y0 + 6, 1, 13);
  g.fillStyle = "#bdb092";
  g.fillRect(px, y0 + 15, 4, 5);
  g.fillRect(px + 2, y0 + 19, 7, 3);
  g.fillStyle = "#f6efe0";
  g.fillRect(px + 14, y0 + 2, 5, 1);
  g.fillRect(px + 18, y0 + 3, 2, 3);
  // Creases from the fall.
  g.fillStyle = "#cdc1a6";
  g.fillRect(px + 3, y0 + 4, 4, 1);
  g.fillRect(px + 17, y0 + 20, 4, 1);
  g.fillRect(px + 10, y0 + 22, 1, 2);
  // Stitched edge: short dashes, and a corner where the stitches have given way.
  g.fillStyle = "#b3a78a";
  for (let i = 3; i < 19; i += 3) {
    g.fillRect(px + i, y0 + 2, 1, 1);
    g.fillRect(px + i, y0 + 22, 1, 1);
  }
  for (let j = 7; j < 18; j += 3) {
    g.fillRect(px + 1, y0 + j, 1, 1);
    g.fillRect(px + 20, y0 + j, 1, 1);
  }
  // The loose corner: a gap and a thread hanging out of it.
  g.fillStyle = "#6a6050";
  g.fillRect(px + 19, y0 + 21, 3, 1);
  g.fillStyle = "#e8dcc0";
  g.fillRect(px + 22, y0 + 22, 1, 3);
  g.fillRect(px + 23, y0 + 24, 1, 1);
  // Tassels at the corners (the lower right one is gone).
  g.fillStyle = "#e8b8c8";
  g.fillRect(px, y0 + 1, 2, 3);
  g.fillRect(px + 20, y0 + 1, 2, 3);
  g.fillRect(px, y0 + 21, 2, 3);
  g.fillStyle = "#c98aa0";
  g.fillRect(px, y0 + 3, 2, 1);
  g.fillRect(px + 20, y0 + 3, 2, 1);
  // The printed girl, a little faded: long pink hair, a pale face, big blue eyes.
  g.fillStyle = "#e88fb0";
  g.fillRect(px + 5, y0 + 4, 12, 16);
  g.fillRect(px + 4, y0 + 7, 14, 12);
  g.fillStyle = "#d4739a";
  g.fillRect(px + 4, y0 + 15, 3, 5);
  g.fillRect(px + 15, y0 + 15, 3, 5);
  // Two long locks of hair and a bow.
  g.fillStyle = "#f4a8c4";
  g.fillRect(px + 6, y0 + 5, 2, 12);
  g.fillRect(px + 14, y0 + 5, 2, 12);
  g.fillStyle = "#fff4a0";
  g.fillRect(px + 14, y0 + 5, 3, 2);
  g.fillRect(px + 15, y0 + 4, 1, 4);
  // The face.
  g.fillStyle = "#fbe4d4";
  g.fillRect(px + 7, y0 + 7, 8, 9);
  g.fillStyle = "#e88fb0";
  g.fillRect(px + 7, y0 + 6, 8, 2);
  g.fillRect(px + 10, y0 + 8, 2, 1);
  g.fillRect(px + 7, y0 + 8, 1, 3);
  g.fillRect(px + 14, y0 + 8, 1, 3);
  // Big eyes with lashes and a shine.
  g.fillStyle = "#3a2a4a";
  g.fillRect(px + 8, y0 + 9, 2, 1);
  g.fillRect(px + 12, y0 + 9, 2, 1);
  g.fillStyle = "#3a78e0";
  g.fillRect(px + 8, y0 + 10, 2, 3);
  g.fillRect(px + 12, y0 + 10, 2, 3);
  g.fillStyle = "#1a2a5a";
  g.fillRect(px + 9, y0 + 11, 1, 2);
  g.fillRect(px + 13, y0 + 11, 1, 2);
  g.fillStyle = "#ffffff";
  g.fillRect(px + 8, y0 + 10, 1, 1);
  g.fillRect(px + 12, y0 + 10, 1, 1);
  // Blush, and the mouth, which moves when she talks.
  g.fillStyle = "#f4a0a8";
  g.fillRect(px + 7, y0 + 13, 2, 1);
  g.fillRect(px + 13, y0 + 13, 2, 1);
  g.fillStyle = "#c04a5a";
  if (talking && Math.floor(t * 7) % 2 === 0) {
    g.fillRect(px + 10, y0 + 14, 2, 2);
    g.fillStyle = "#6a1a2a";
    g.fillRect(px + 10, y0 + 15, 2, 1);
  } else {
    g.fillRect(px + 10, y0 + 14, 2, 1);
  }
  // A damp stain across the print, where the water got in.
  g.fillStyle = "rgba(120,104,70,0.35)";
  g.fillRect(px + 3, y0 + 17, 9, 4);
  g.fillRect(px + 5, y0 + 15, 3, 2);
  // Dust, and a sparkle now and then.
  g.fillStyle = "rgba(200,190,170,0.5)";
  g.fillRect(px + 12, y0 + 19, 1, 1);
  g.fillRect(px + 16, y0 + 12, 1, 1);
  if (Math.floor(t * 2) % 3 === 0) {
    g.fillStyle = "#fff";
    g.fillRect(px + 19, y0 + 5, 1, 3);
    g.fillRect(px + 18, y0 + 6, 3, 1);
  }
}
