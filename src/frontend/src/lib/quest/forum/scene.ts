import { drawSorted } from "./dance";
import { SHOUTS } from "./phasma";
import { drawPersonRaw } from "./art";
import { Robot, drawRobot } from "./hero-power";
import {
  LOOKS, drawPerson, makeBuilding, makeDecor, makeFog, makeGround, makeTree,
  type BuildingArt, type Cvs, type DecorArt, type Light,
} from "./art";
import { isPlace, makePlace } from "./art-places";
import { drawBike, drawPal, drawSeatedHero } from "./companions";
import { BIKE_SPEED, BIKE_WALK_BROKEN } from "./fud";
import { drawGroundItem, drawItem } from "../inventory-art";
import { drawCourageAura } from "./courage";
import type { ItemId } from "../inventory";
import { drawCrocRiver } from "./croc-art";
import { BEACH_EXIT, JERRY_HOME, NORTH_EXIT, PHASMA_DOOR, PHASMA_WINDOW, BUILDINGS, DECOR, EXITS, FH, FW, NPCS, SIGNS, SPAWN, TS, buildWorld, findPath, riverLeft, type Npc, type Sign, type World } from "./world";

export const VIEW_W = 15 * TS;
export const VIEW_H = 11 * TS;

interface Drawable {
  dance?: boolean;
  y: number;
  draw: (g: CanvasRenderingContext2D) => void;
}

export type TimeOfDay = "dawn" | "midday" | "dusk" | "night";
export const TIMES_OF_DAY: TimeOfDay[] = ["dawn", "midday", "dusk", "night"];
export const TIME_LABEL: Record<TimeOfDay, string> = { dawn: "Dawn", midday: "Midday", dusk: "Dusk", night: "Night" };

/** The time of day on the player's device: dawn 5-9, midday 9-16, dusk 16-19, night 19-5. */
export function timeOfDayAt(d: Date): TimeOfDay {
  const h = d.getHours();
  if (h >= 5 && h < 9) return "dawn";
  if (h >= 9 && h < 16) return "midday";
  if (h >= 16 && h < 19) return "dusk";
  return "night";
}

/** How each time of day looks: colour veils over the town, how strongly the lamps glow, fog and vignette. */
export interface Tone {
  veils: string[];
  /** Light added on top of the art (brightens daytime), as an opaque colour. */
  lift?: string;
  glow: number;
  fog: number;
  vignette: string;
}
export const TONES: Record<TimeOfDay, Tone> = {
  night: { veils: ["rgba(16,20,44,0.40)"], glow: 1, fog: 0.55, vignette: "rgba(4,6,14,0.7)" },
  dawn: { veils: ["rgba(255,168,150,0.14)", "rgba(110,140,205,0.14)"], lift: "rgb(30,24,30)", glow: 0.5, fog: 0.7, vignette: "rgba(40,30,56,0.42)" },
  midday: { veils: ["rgba(255,244,200,0.06)"], lift: "rgb(58,54,30)", glow: 0.1, fog: 0.16, vignette: "rgba(0,0,0,0.28)" },
  dusk: { veils: ["rgba(200,90,40,0.18)", "rgba(60,24,90,0.18)"], lift: "rgb(30,14,4)", glow: 0.85, fog: 0.5, vignette: "rgba(26,8,14,0.6)" },
};

/** The ICP ghost town: world, art caches, the hero and the drawing of one frame. */
export class ForumScene {
  /** The time of day shown (the device clock, unless the player has chosen another). */
  tod: TimeOfDay = timeOfDayAt(new Date());
  world: World;
  ground: Cvs;
  fog: Cvs;
  trees: { cv: Cvs; ox: number; oy: number }[];
  buildings: { art: BuildingArt }[];
  decor: DecorArt[];
  lights: Light[] = [];
  /** Hero position in tiles (centre of the tile he stands on). */
  hx = SPAWN.c + 0.5;
  hy = SPAWN.r + 0.5;
  face = 1;
  path: { r: number; c: number }[] = [];
  /** The sloth-bot: follows the hero, or (while controlled) stands where it was sent. Positions in pixels, feet. */
  robotOn = false;
  robotControl = false;
  robot = new Robot();
  private robotPath: { x: number; y: number }[] = [];
  walkClock = 0;
  moving = false;
  cam = { x: 0, y: 0 };
  /** True while the player is looking around by dragging (camera stops following). */
  free = false;
  /** NPCs that have been talked to: no "!" above them. */
  met = new Set<string>();
  /** People with something new to say (a golden arrow shows above them even after they have been met). */
  news = new Set<string>();
  /** ZackDS's errand: the bank tile where an arrow points; stepping on it makes the hero jump in. */
  diveSpot: { r: number; c: number } | null = null;
  /** Seconds into the jump (negative: not jumping). */
  jump = -1;
  /** Faint writing over Phasma's house, for the sounds that come from inside. */
  shoutsOn = false;
  /** Phasma out in the town (for the talk on the map): where he is (tiles) and the way he is going. */
  phasmaAct: { x: number; y: number; face: number; path: { x: number; y: number }[] } | null = null;
  /** He appears at his door and runs to a tile. */
  phasmaRun(to: { r: number; c: number }, fromDoor = true) {
    if (fromDoor || !this.phasmaAct) this.phasmaAct = { x: 8.5, y: 29.5, face: 1, path: [] };
    const a = this.phasmaAct;
    const from = { r: Math.floor(a.y), c: Math.floor(a.x) };
    const p = findPath(this.world, from, to);
    a.path = p.map((q) => ({ x: q.c + 0.5, y: q.r + 0.5 }));
  }
  phasmaIdle() {
    return !this.phasmaAct || this.phasmaAct.path.length === 0;
  }
  /** A start back from a fright: seconds into the hop (negative: not hopping), and where from and to (in tiles). */
  recoil = -1;
  private rc = { x0: 0, y0: 0, x1: 0, y1: 0 };
  /** The hero hops backwards, away from the point (tile coordinates), as far as the ground allows (up to 1.4 tiles). */
  startRecoil(fromX: number, fromY: number) {
    let dx = this.hx - fromX, dy = this.hy - fromY;
    const m = Math.hypot(dx, dy) || 1;
    dx /= m;
    dy /= m;
    let d = 1.4;
    while (d > 0.2) {
      const tx = this.hx + dx * d, ty = this.hy + dy * d;
      if (this.world.walkable[Math.floor(ty) * FW + Math.floor(tx)]) break;
      d -= 0.2;
    }
    if (d <= 0.2) return;
    this.path = [];
    this.rc = { x0: this.hx, y0: this.hy, x1: this.hx + dx * d, y1: this.hy + dy * d };
    this.recoil = 0;
  }
  private jumpX0 = 0;
  jumpDone = false;
  startJump() {
    this.jump = 0;
    this.jumpDone = false;
    this.jumpX0 = this.hx;
    this.face = 1;
    this.path = [];
  }
  /** The Dionysus quest is done: cowlevel and Spoon stand in town, and the dummies are gone. */
  freed = false;
  /** The big crocodile lives in the river (ZackDS's quest is done). */
  croc = false;
  /** Signs whose note has been read. */
  read = new Set<string>();
  /** The lane west is open (the player has a reason to take it): it shows a pulsing arrow. */
  exitOpen = false;
  /** Sitting on Henry's folding chair. */
  sitting = false;
  /** The road east to the beach is open (Lorimer has asked for help). */
  beachOpen = false;
  /** The road north to the Bear Hills is open (the hero has agreed to help Jerry). */
  hillsOpen = false;
  /** Utregg: "run" (crying for help), "post" (waiting by the north road) or "calm" (after the rescue). */
  utreggMode: "run" | "post" | "calm" = "run";
  /** Utregg in tiles (row, column), his walk, and a short stop when the hero comes to talk. */
  runner = { r: 14, c: 12, path: [] as { r: number; c: number }[], wait: 1, hold: 0, face: 1, say: 0, saidAt: 2 };
  /** Jerry stands by the forge once he has been brought home. */
  jerryHome = false;
  /** Riding the dual-cycle: twice the speed. */
  riding = false;
  /** Walking a broken dual-cycle: slower than walking. */
  bikeSlow = false;
  /** Tiles ridden since the dual-cycle was last mended. */
  ridden = 0;
  /** The Waifu is with the hero. */
  pal = false;
  /** Townsfolk who have joined the hero's party (Henn's egging): they walk behind him, in this order. */
  party: string[] = [];
  /** Where the hero has been, newest last (tiles), for the party to follow. */
  private trail: { x: number; y: number }[] = [];
  /** Where a follower of the hero stands now (tiles, feet). */
  followerPos(id: string): { x: number; y: number } | null {
    const i = this.party.indexOf(id);
    if (i < 0) return null;
    const k = this.trail.length - 1 - (i + 1) * 5;
    return k >= 0 ? this.trail[k] : { x: this.hx - this.face * (0.8 + i * 0.7), y: this.hy };
  }
  /** The follower at a point of the map (pixels), or null. */
  followerAt(wx: number, wy: number): string | null {
    for (const id of this.party) {
      const p = this.followerPos(id);
      if (p && Math.abs(wx - p.x * TS) < 9 && wy > p.y * TS - 12 && wy < p.y * TS + 9) return id;
    }
    return null;
  }
  /** The thing the hero holds (drawn beside him; the Waifu floats). */
  held: ItemId | null = null;
  /** Things lying on the ground (put down by the player). */
  dropped: { id: ItemId; r: number; c: number }[] = [];

  constructor() {
    this.world = buildWorld();
    this.ground = makeGround(this.world);
    this.fog = makeFog();
    this.trees = [0, 1, 2, 3].map((v) => makeTree(v));
    this.buildings = BUILDINGS.map((b) => ({ art: isPlace(b.kind) ? makePlace(b) : makeBuilding(b) }));
    this.decor = DECOR.map((d) => makeDecor(d));
    for (const b of this.buildings) this.lights.push(...b.art.lights.map((l) => ({ ...l, x: l.x + b.art.gx, y: l.y + b.art.gy })));
    for (const d of DECOR) if (d.kind === "post") this.lights.push({ x: d.c * TS + 13, y: d.r * TS - 8, r: 30, color: "rgba(255,190,90,0.45)" });
    this.snapCamera();
  }

  tile(): { r: number; c: number } {
    return { r: Math.floor(this.hy), c: Math.floor(this.hx) };
  }

  setPath(p: { r: number; c: number }[]) {
    this.path = p;
  }

  /** Send the robot to a tile (it walks round buildings). */
  sendRobot(r: number, c: number): boolean {
    const R = this.robot;
    const from = { r: Math.floor((R.y - 7) / TS), c: Math.floor(R.x / TS) };
    const p = findPath(this.world, from, { r, c });
    if (!p.length && !(from.r === r && from.c === c)) return false;
    this.robotPath = p.map((n) => ({ x: n.c * TS + TS / 2, y: n.r * TS + TS / 2 + 7 }));
    R.goal = null;
    return true;
  }

  walkTo(r: number, c: number): boolean {
    const p = findPath(this.world, this.tile(), { r, c });
    if (!p.length && !(this.tile().r === r && this.tile().c === c)) return false;
    this.path = p;
    return true;
  }

  /** Walk to a free tile next to (r, c). Returns false when there is no way. */
  walkNextToTile(tr: number, tc: number): boolean {
    let best: { r: number; c: number }[] | null = null;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const r = tr + a, c = tc + b;
      if (r < 0 || c < 0 || r >= FH || c >= FW || !this.world.walkable[r * FW + c]) continue;
      const here = this.tile();
      const p = here.r === r && here.c === c ? [] : findPath(this.world, here, { r, c });
      if (here.r !== r || here.c !== c) if (!p.length) continue;
      if (!best || p.length < best.length) best = p;
    }
    if (!best) return false;
    this.path = best;
    return true;
  }

  isNextToTile(tr: number, tc: number): boolean {
    const t = this.tile();
    return Math.abs(t.r - tr) + Math.abs(t.c - tc) === 1;
  }

  walkNextTo(n: Npc): boolean {
    return this.walkNextToTile(n.r, n.c);
  }

  isNextTo(n: Npc): boolean {
    return this.isNextToTile(n.r, n.c);
  }

  /** The sign on this tile, or the sign of the building standing on it (tall roofs and towers count too). */
  signAt(r: number, c: number, wx?: number, wy?: number): Sign | null {
    const direct = SIGNS.find((s) => s.r === r && s.c === c);
    if (direct) return direct;
    for (let i = 0; i < BUILDINGS.length; i++) {
      const b = BUILDINGS[i];
      const up = isPlace(b.kind) ? 2 : 0;
      if (r >= b.r - up && r < b.r + b.h && c >= b.c && c < b.c + b.w) {
        // Phasma's house has no sign: its door is the middle of the front, and everywhere else on it is the window.
        if (b.id === "phasma") return c === b.c + 1 ? PHASMA_DOOR : PHASMA_WINDOW;
        // Above the footprint (a chimney, a tower) only the visible pixels of the picture count as the building.
        if (r < b.r && wx !== undefined && wy !== undefined && !this.opaqueAt(i, wx, wy)) continue;
        return SIGNS.find((s) => s.place === b.id) ?? null;
      }
    }
    return null;
  }

  /** Is there a visible pixel of building number `i` at this point of the map? (True when it cannot be told.) */
  private opaqueAt(i: number, wx: number, wy: number): boolean {
    const art = this.buildings[i]?.art;
    if (!art) return true;
    const x = Math.floor(wx - art.gx), y = Math.floor(wy - art.gy);
    const cv = art.cv as HTMLCanvasElement;
    if (x < 0 || y < 0 || x >= cv.width || y >= cv.height) return false;
    try {
      const g = cv.getContext("2d");
      if (!g) return true;
      return g.getImageData(x, y, 1, 1).data[3] > 16;
    } catch {
      return true;
    }
  }

  /** Tmin answers to taps on his table, too. */
  tableNpc(r: number, c: number): Npc | null {
    const t = DECOR.find((d) => d.kind === "table");
    if (t && r >= t.r && r < t.r + t.h && c >= t.c && c < t.c + t.w) return NPCS.find((n) => n.id === "tmin") ?? null;
    return null;
  }

  npcAt(r: number, c: number): Npc | null {
    // Utregg is on the move, so a tap within a tile of him finds him; Jerry stands still by the forge.
    const u = this.runner;
    if (Math.abs(r - Math.round(u.r)) <= 1 && Math.abs(c - Math.round(u.c)) <= 1) {
      this.runner.hold = 6;
      this.runner.path = [];
      return { id: "utregg", name: "Utregg", role: "Crier", r: Math.round(u.r), c: Math.round(u.c), face: u.face < 0 ? -1 : 1 };
    }
    if (this.jerryHome && r === JERRY_HOME.r && c === JERRY_HOME.c) return { id: "jerry", name: "Jerry Banfield", role: "Reputation seeker", r: JERRY_HOME.r, c: JERRY_HOME.c, face: -1 };
    if (this.croc && r >= 16 && r <= 18 && c >= 20 && c <= 23) return NPCS.find((n) => n.id === "croc") ?? null;
    return NPCS.find((n) => n.r === r && n.c === c && (!n.freed || this.freed) && (!n.crocOnly || this.croc) && !this.party.includes(n.id)) ?? null;
  }

  /** Utregg runs about the town crying for help, until the hero has agreed to help (then he waits by the north road). */
  updateFolk(dt: number) {
    const u = this.runner;
    if (this.utreggMode === "calm") {
      u.r = 8;
      u.c = 22;
      u.path = [];
      return;
    }
    if (this.utreggMode === "post") {
      u.r = 1;
      u.c = 25;
      u.face = -1;
      u.path = [];
      return;
    }
    u.say += dt;
    if (u.hold > 0) {
      u.hold -= dt;
      return;
    }
    if (u.wait > 0) {
      u.wait -= dt;
      return;
    }
    if (!u.path.length) {
      const spots = [[11, 16], [11, 28], [12, 8], [8, 22], [16, 17], [10, 18], [23, 14], [20, 24], [11, 34], [14, 8], [18, 24], [11, 26]];
      const pick = spots[Math.floor(Math.random() * spots.length)];
      u.path = findPath(this.world, { r: Math.round(u.r), c: Math.round(u.c) }, { r: pick[0], c: pick[1] }).slice(1);
      u.wait = u.path.length ? 0 : 0.5;
      return;
    }
    const next = u.path[0];
    const dr = next.r - u.r;
    const dc = next.c - u.c;
    const d = Math.hypot(dr, dc);
    const step = 4 * dt;
    if (dc !== 0) u.face = dc < 0 ? -1 : 1;
    if (d <= step) {
      u.r = next.r;
      u.c = next.c;
      u.path.shift();
      if (!u.path.length) u.wait = 0.6 + Math.random() * 1.4;
    } else {
      u.r += (dr / d) * step;
      u.c += (dc / d) * step;
    }
  }

  /** Move the hero along the path. dt in seconds. Returns true when a path just ended. */
  update(dt: number): boolean {
    if (this.phasmaAct) {
      const a = this.phasmaAct;
      let left = 4.6 * dt;
      while (a.path.length && left > 0) {
        const n = a.path[0];
        const d = Math.hypot(n.x - a.x, n.y - a.y);
        if (d <= left) {
          a.x = n.x;
          a.y = n.y;
          a.path.shift();
          left -= d;
        } else {
          a.x += ((n.x - a.x) / d) * left;
          a.y += ((n.y - a.y) / d) * left;
          a.face = n.x < a.x ? -1 : 1;
          left = 0;
        }
      }
    }
    let arrived = false;
    this.updateFolk(dt);
    {
      const last = this.trail[this.trail.length - 1];
      if (!last || Math.hypot(last.x - this.hx, last.y - this.hy) >= 0.25) {
        this.trail.push({ x: this.hx, y: this.hy });
        if (this.trail.length > 80) this.trail.shift();
      }
    }
    this.moving = false;
    if (this.recoil >= 0) {
      this.recoil += dt;
      const k = Math.min(1, this.recoil / 0.45);
      this.hx = this.rc.x0 + (this.rc.x1 - this.rc.x0) * k;
      this.hy = this.rc.y0 + (this.rc.y1 - this.rc.y0) * k;
      if (this.recoil >= 0.45) this.recoil = -1;
      return false;
    }
    if (this.jump >= 0) {
      this.jump += dt;
      this.hx = this.jumpX0 + Math.min(1, this.jump / 0.8) * 1.4;
      if (this.jump >= 1.1) this.jumpDone = true;
      return false;
    }
    const next = this.path[0];
    if (next) {
      const tx = next.c + 0.5, ty = next.r + 0.5;
      const dx = tx - this.hx, dy = ty - this.hy;
      const dist = Math.hypot(dx, dy);
      const step = 4.4 * dt * (this.riding ? BIKE_SPEED : this.bikeSlow ? BIKE_WALK_BROKEN : 1);
      if (this.riding) this.ridden += step;
      if (dx) this.face = dx < 0 ? -1 : 1;
      this.moving = true;
      this.sitting = false;
      this.walkClock += dt * (this.riding ? 1.6 : 1);
      if (dist <= step) {
        this.hx = tx;
        this.hy = ty;
        this.path.shift();
        if (!this.path.length) arrived = true;
      } else {
        this.hx += (dx / dist) * step;
        this.hy += (dy / dist) * step;
      }
    }
    if (this.robotOn) {
      const R = this.robot;
      R.hold = this.robotControl;
      if (this.robotControl && !R.goal && this.robotPath.length) R.goal = this.robotPath.shift() ?? null;
      R.update(dt, this.hx * TS, this.hy * TS + 7, 62, 15);
    }
    // Camera follows the hero gently (unless the player is looking around).
    if (this.free) return arrived;
    const tx = Math.max(0, Math.min(FW * TS - VIEW_W, this.hx * TS - VIEW_W / 2));
    const ty = Math.max(0, Math.min(FH * TS - VIEW_H, this.hy * TS - VIEW_H / 2));
    this.cam.x += (tx - this.cam.x) * Math.min(1, dt * 6);
    this.cam.y += (ty - this.cam.y) * Math.min(1, dt * 6);
    return arrived;
  }

  /** Drag the view around, in screen pixels of the 240x176 canvas. */
  panBy(dx: number, dy: number) {
    this.free = true;
    this.cam.x = Math.max(0, Math.min(FW * TS - VIEW_W, this.cam.x + dx));
    this.cam.y = Math.max(0, Math.min(FH * TS - VIEW_H, this.cam.y + dy));
  }

  snapCamera() {
    this.cam.x = Math.max(0, Math.min(FW * TS - VIEW_W, this.hx * TS - VIEW_W / 2));
    this.cam.y = Math.max(0, Math.min(FH * TS - VIEW_H, this.hy * TS - VIEW_H / 2));
  }

  /** Faint, slanted writing on Phasma's roof, one two-line saying at a time, in a different place each time. */
  private drawShouts(g: CanvasRenderingContext2D, t: number) {
    const house = BUILDINGS.find((b) => b.id === "phasma");
    if (!house) return;
    const period = 4.2;
    const idx = Math.floor(t / period) % SHOUTS.length;
    const k = (t % period) / period;
    const alpha = Math.sin(Math.PI * k) * 0.6;
    if (alpha <= 0.02) return;
    // The roof runs from one tile above the house to the top of its front wall, and the width of the house.
    const cx = house.c * TS + (house.w * TS) / 2;
    const roofMid = house.r * TS - 2;
    const spots = [
      { dx: -4, dy: -5, a: -0.16 },
      { dx: 3, dy: 2, a: 0.12 },
      { dx: -1, dy: -1, a: -0.06 },
    ];
    const s = spots[idx % spots.length];
    const lines = SHOUTS[idx].split("\n");
    g.save();
    g.translate(Math.round(cx + s.dx), Math.round(roofMid + s.dy));
    g.rotate(s.a);
    g.globalAlpha = alpha;
    g.textAlign = "center";
    // Shrink the writing until the longest line stays on the roof.
    let px = 7;
    g.font = `italic ${px}px Georgia, serif`;
    const widest = Math.max(...lines.map((l) => g.measureText(l).width));
    const room = house.w * TS - 6;
    if (widest > room) {
      px = Math.max(4, Math.floor((px * room) / widest));
      g.font = `italic ${px}px Georgia, serif`;
    }
    lines.forEach((l, n) => {
      const y = (n - (lines.length - 1) / 2) * (px + 1);
      g.fillStyle = "#0a0a10";
      g.fillText(l, 1, y + 1);
      g.fillStyle = "#e6e6f0";
      g.fillText(l, 0, y);
    });
    g.restore();
  }

  draw(g: CanvasRenderingContext2D, t: number) {
    g.imageSmoothingEnabled = false;
    const cx = Math.round(this.cam.x), cy = Math.round(this.cam.y);
    g.save();
    g.clearRect(0, 0, VIEW_W, VIEW_H);
    g.translate(-cx, -cy);
    g.drawImage(this.ground, 0, 0);
    // River ripples.
    g.fillStyle = "rgba(150,180,200,0.28)";
    for (let r = 0; r < FH; r++) {
      const l = riverLeft(r) * TS;
      for (let k = 0; k < 3; k++) {
        const ph = (t * 0.6 + k * 0.37 + r * 0.21) % 1;
        const x = l + 2 + Math.floor(((k * 11 + r * 7) % 56));
        g.fillRect(x, r * TS + Math.floor(ph * TS), 3 + (k % 2) * 2, 1);
      }
    }
    const list: Drawable[] = [];
    if (this.diveSpot) {
      const ds = this.diveSpot;
      list.push({
        y: ds.r * TS + 20,
        draw: (gg) => {
          // A square sign with a right-pointing arrow, nudging towards the river.
          const nudge = Math.round(Math.sin(t * 4) * 1.5);
          const x = ds.c * TS + 2, y = ds.r * TS + 2;
          gg.fillStyle = "#1a1408";
          gg.fillRect(x, y, 12, 12);
          gg.fillStyle = "#f6d24a";
          gg.fillRect(x + 1, y + 1, 10, 10);
          gg.fillStyle = "#3a2a08";
          gg.fillRect(x + 2 + nudge, y + 5, 5, 2);
          gg.fillRect(x + 6 + nudge, y + 3, 1, 6);
          gg.fillRect(x + 7 + nudge, y + 4, 1, 4);
          gg.fillRect(x + 8 + nudge, y + 5, 1, 2);
        },
      });
    }
    for (const tr of this.world.trees) {
      const art = this.trees[tr.variant];
      const sway = Math.round(Math.sin(t * 0.8 + tr.r * 3 + tr.c) * 0.4);
      list.push({ y: (tr.r + 1) * TS - 1, draw: (gg) => gg.drawImage(art.cv, tr.c * TS + 8 - art.ox + sway, (tr.r + 1) * TS - 2 - art.oy) });
    }
    for (const b of this.buildings) {
      const bd = BUILDINGS[this.buildings.indexOf(b)];
      list.push({ y: (bd.r + bd.h) * TS, draw: (gg) => gg.drawImage(b.art.cv, b.art.gx, b.art.gy) });
    }
    DECOR.forEach((d, i) => {
      if (d.kind === "dummy" && this.freed) return;
      const art = this.decor[i];
      list.push({ y: (d.r + d.h) * TS - 1, draw: (gg) => gg.drawImage(art.cv, d.c * TS - art.ox, (d.r + d.h) * TS - art.oy) });
    });
    // The party walks behind the hero, each a few steps further back.  (followerPos gives the same spots.)
    this.party.forEach((id, i) => {
      const look = LOOKS[id];
      if (!look) return;
      const k = this.trail.length - 1 - (i + 1) * 5;
      const spot = k >= 0 ? this.trail[k] : { x: this.hx - this.face * (0.8 + i * 0.7), y: this.hy };
      const nxt = k >= 0 ? this.trail[Math.min(this.trail.length - 1, k + 1)] : { x: this.hx, y: this.hy };
      const face = nxt.x - spot.x < -0.01 ? -1 : nxt.x - spot.x > 0.01 ? 1 : this.face;
      const stepF = this.moving ? (Math.floor((this.walkClock + i * 0.3) * 8) % 2 === 0 ? 1 : 2) : 0;
      list.push({ dance: true,
        y: spot.y * TS + 7,
        draw: (gg) => drawPerson(gg, look, spot.x * TS, spot.y * TS + 7, face, stepF, this.moving && stepF === 1 ? -1 : 0),
      });
    });
    for (const n of NPCS) {
      if (n.freed && !this.freed) continue;
      if (n.crocOnly) {
        if (!this.croc) continue;
        list.push({ dance: true,
          y: n.r * TS + 14,
          draw: (gg) => {
            drawCrocRiver(gg, n.c * TS + 2, n.r * TS - 3, t);
            if (!this.met.has(n.id)) {
              const hop = Math.round(Math.sin(t * 4) * 1.5);
              const mx = n.c * TS + 30, my = n.r * TS - 20 + hop;
              gg.fillStyle = "#1a1408";
              gg.fillRect(mx - 1, my - 1, 3, 7);
              gg.fillRect(mx - 4, my + 4, 9, 4);
              gg.fillStyle = "#f6d24a";
              gg.fillRect(mx, my, 1, 6);
              gg.fillRect(mx - 3, my + 4, 7, 1);
              gg.fillRect(mx - 2, my + 5, 5, 1);
              gg.fillRect(mx - 1, my + 6, 3, 1);
            }
          },
        });
        continue;
      }
      if (this.party.includes(n.id)) continue;
      const look = LOOKS[n.id];
      const bob = Math.sin(t * (n.id === "roboklop" ? 4 : 1.6) + n.r) > 0.7 ? -1 : 0;
      list.push({ dance: true,
        y: n.r * TS + 14,
        draw: (gg) => {
          drawPerson(gg, look, n.c * TS + 8, n.r * TS + 14, n.face, 0, bob);
          if (!this.met.has(n.id) || this.news.has(n.id)) {
            // A thin golden arrow, pointing down at the person, bobbing a little.
            const hop = Math.round(Math.sin(t * 4 + n.c) * 1.5);
            const mx = n.c * TS + 8, my = n.r * TS - 17 + hop;
            gg.fillStyle = "#1a1408";
            gg.fillRect(mx - 1, my - 1, 3, 7);
            gg.fillRect(mx - 4, my + 4, 9, 2);
            gg.fillRect(mx - 3, my + 5, 7, 2);
            gg.fillRect(mx - 2, my + 6, 5, 2);
            gg.fillRect(mx - 1, my + 7, 3, 2);
            gg.fillStyle = "#f6d24a";
            gg.fillRect(mx, my, 1, 6);
            gg.fillRect(mx - 3, my + 4, 7, 1);
            gg.fillRect(mx - 2, my + 5, 5, 1);
            gg.fillRect(mx - 1, my + 6, 3, 1);
            gg.fillRect(mx, my + 7, 1, 1);
            gg.fillStyle = "#fff2a8";
            gg.fillRect(mx - 2, my + 4, 2, 1);
          }
        },
      });
    }
    for (const s of SIGNS) {
      if (this.read.has(s.id)) continue;
      list.push({
        y: s.r * TS + 15,
        draw: (gg) => {
          const hop = Math.round(Math.sin(t * 4 + s.c) * 1);
          const x = s.c * TS + 4, y = s.r * TS - 12 + hop;
          gg.fillStyle = "#1a1408";
          gg.fillRect(x, y, 8, 9);
          gg.fillStyle = "#e8d8a0";
          gg.fillRect(x + 1, y + 1, 6, 7);
          gg.fillStyle = "#8a6a22";
          gg.fillRect(x + 2, y + 2, 4, 1);
          gg.fillRect(x + 2, y + 4, 3, 1);
          gg.fillRect(x + 2, y + 6, 4, 1);
        },
      });
    }
    if (this.exitOpen) {
      for (const x of EXITS) {
        list.push({
          y: x.r * TS + 15,
          draw: (gg) => {
            const k = Math.round(Math.sin(t * 5) * 2);
            gg.fillStyle = "#f6d24a";
            for (let i = 0; i < 4; i++) gg.fillRect(x.c * TS + 6 - i + k, x.r * TS + 5 + i, 2, 1), gg.fillRect(x.c * TS + 6 - i + k, x.r * TS + 10 - i, 2, 1);
          },
        });
      }
    }
    {
      const u = this.runner;
      const running = this.utreggMode === "run" && u.hold <= 0 && u.path.length > 0;
      list.push({ dance: true,
        y: u.r * TS + 14,
        draw: (gg) => {
          const ux = Math.round(u.c * TS + 8);
          const uy = Math.round(u.r * TS + 14);
          const step = running ? (Math.floor(t * 9) % 2 === 0 ? 1 : 2) : 0;
          // With his arms up, the arms hanging at his sides are left out of the picture.
          drawPerson(gg, this.utreggMode === "calm" ? LOOKS.utregg : { ...LOOKS.utregg, noArms: true }, ux, uy, u.face, step, 0);
          if (this.utreggMode !== "calm") {
            // Both arms in the air, and the cry over his head.
            // The sleeves rise from his shoulders, with a hand at the end of each.
            const w = Math.round(Math.sin(t * 12) * 1);
            gg.fillStyle = LOOKS.utregg.body;
            gg.fillRect(ux - 5, uy - 17 + w, 2, 9 - w);
            gg.fillRect(ux + 3, uy - 17 - w, 2, 9 + w);
            gg.fillStyle = LOOKS.utregg.skin;
            gg.fillRect(ux - 5, uy - 19 + w, 2, 2);
            gg.fillRect(ux + 3, uy - 19 - w, 2, 2);
            if (this.utreggMode === "run" && Math.floor(u.say * 0.5) % 3 !== 2) {
              gg.font = "bold 7px sans-serif";
              gg.textAlign = "center";
              gg.lineWidth = 2;
              gg.strokeStyle = "rgba(0,0,0,0.85)";
              gg.strokeText("Help! Help!", ux, uy - 26);
              gg.fillStyle = "#ffe27a";
              gg.fillText("Help! Help!", ux, uy - 26);
              gg.textAlign = "start";
            }
          }
        },
      });
      if (this.jerryHome) {
        list.push({ dance: true,
          y: JERRY_HOME.r * TS + 14,
          draw: (gg) => {
            const jx = JERRY_HOME.c * TS + 8;
            const jy = JERRY_HOME.r * TS + 14;
            drawPerson(gg, LOOKS.jerry, jx, jy, -1, 0, Math.sin(t * 2.2) > 0.8 ? -1 : 0);
            // A fist raised: he is proud of himself.
            gg.fillStyle = LOOKS.jerry.skin;
            gg.fillRect(jx + 4, jy - 21, 2, 7);
          },
        });
      }
    }
    if (this.hillsOpen) {
      list.push({
        y: NORTH_EXIT.r * TS + 15,
        draw: (gg) => {
          const k = Math.round(Math.sin(t * 5) * 2);
          gg.fillStyle = "#f6d24a";
          for (let i = 0; i < 4; i++) gg.fillRect(NORTH_EXIT.c * TS + 4 + i * 0, NORTH_EXIT.r * TS + 3 + i + k, 2, 1), gg.fillRect(NORTH_EXIT.c * TS + 11 - i, NORTH_EXIT.r * TS + 3 + i + k, 2, 1);
        },
      });
    }
    if (this.beachOpen) {
      list.push({
        y: BEACH_EXIT.r * TS + 15,
        draw: (gg) => {
          const k = Math.round(Math.sin(t * 5) * 2);
          gg.fillStyle = "#f6d24a";
          for (let i = 0; i < 4; i++) gg.fillRect(BEACH_EXIT.c * TS + 3 + i + k, BEACH_EXIT.r * TS + 5 + i, 2, 1), gg.fillRect(BEACH_EXIT.c * TS + 3 + i + k, BEACH_EXIT.r * TS + 10 - i, 2, 1);
        },
      });
    }
    for (const gi of this.dropped) list.push({ y: (gi.r + 1) * TS - 1, draw: (gg) => drawGroundItem(gg, gi.id, gi.r, gi.c, t) });
    const step = this.moving ? (Math.floor(this.walkClock * 8) % 2 === 0 ? 1 : 2) : 0;
    list.push({ dance: true,
      y: this.hy * TS + 7,
      draw: (gg) => {
        const hx = this.hx * TS;
        let hy = this.hy * TS + 7;
        if (this.recoil >= 0) hy -= Math.sin(Math.PI * Math.min(1, this.recoil / 0.45)) * 9;
        if (this.jump >= 0) {
          const p = Math.min(1, this.jump / 0.8);
          hy -= Math.sin(Math.PI * p) * 16;
          if (this.jump > 0.7) {
            // Splash where the hero went in.
            const k = this.jump - 0.7;
            gg.fillStyle = "rgba(220,240,255,0.85)";
            for (let i = 0; i < 6; i++) {
              const a = (i / 6) * Math.PI;
              gg.fillRect(Math.round(hx + Math.cos(a) * k * 24 - 1), Math.round(this.hy * TS + 8 - Math.sin(a) * k * 26), 2, 2);
            }
          }
          if (this.jump > 0.78) return;
        }
        drawCourageAura(gg, hx, hy, t);
        if (this.sitting) drawSeatedHero(gg, LOOKS.hero, hx, hy + 1, this.face);
        else if (this.riding) {
          drawBike(gg, hx, hy, this.face, this.walkClock, this.moving, "back");
          drawPerson(gg, LOOKS.hero, hx, hy - 7, this.face, 0, 0);
          drawBike(gg, hx, hy, this.face, this.walkClock, this.moving, "front");
        } else drawPerson(gg, LOOKS.hero, hx, hy, this.face, step, this.moving && step === 1 ? -1 : 0);
        if (this.held === "waifu") drawPal(gg, hx - this.face * 10, hy - 2, t);
        if (this.bikeSlow && !this.riding && !this.sitting) drawItem(gg, "bike", Math.round(hx - this.face * 15), Math.round(hy - 11), 1);
        if (this.riding) {
          // Both hands are on the handlebars.
        } else if (this.held && this.held !== "waifu" && !this.sitting) drawItem(gg, this.held, Math.round(hx + this.face * 7 - 6), Math.round(hy - 14 + (this.moving && step === 1 ? -1 : 0)), 1);
      },
    });
    if (this.robotOn && this.robot.isPlaced) list.push({ y: this.robot.y, draw: (gg) => drawRobot(gg, this.robot.x, this.robot.y, this.robot.face, t, this.robotControl) });
    if (this.phasmaAct) {
      const a = this.phasmaAct;
      list.push({
        dance: true,
        y: a.y * TS + 7,
        draw: (gg) => {
          // Dark colours with a thin white outline, a little see-through, drifting.
          const bob = Math.round(Math.sin(t * 3));
          const x = Math.round(a.x * TS), y = Math.round(a.y * TS + 7);
          const moving = a.path.length > 0;
          const step = moving ? (Math.floor(t * 8) % 2 === 0 ? 1 : 2) : 0;
          gg.save();
          gg.globalAlpha = 0.9;
          const W = { skin: "#f4f4ff", hair: "#f4f4ff", body: "#f4f4ff", accent: "#f4f4ff", legs: "#f4f4ff", extra: "hood" as const };
          const D = { skin: "#2a2a36", hair: "#101018", body: "#17171f", accent: "#2a2a36", legs: "#101018", extra: "hood" as const };
          for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) drawPersonRaw(gg, W, x + dx, y + dy + bob, a.face, step, 0);
          drawPersonRaw(gg, D, x, y + bob, a.face, step, 0);
          gg.restore();
        },
      });
    }
    drawSorted(g, list);
    if (this.shoutsOn) this.drawShouts(g, t);

    // The colour of the time of day, then the glow of lanterns, windows and the forge.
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
    g.globalAlpha = tone.glow;
    g.globalCompositeOperation = "lighter";
    for (const l of this.lights) {
      if (l.x + l.r < cx || l.x - l.r > cx + VIEW_W || l.y + l.r < cy || l.y - l.r > cy + VIEW_H) continue;
      const flick = 0.85 + 0.15 * Math.sin(t * 7 + l.x * 0.3);
      const grad = g.createRadialGradient(l.x, l.y, 1, l.x, l.y, l.r * flick);
      grad.addColorStop(0, l.color);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grad;
      g.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
    }
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    g.restore();

    // Fog drifting over everything, then a vignette.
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
  }
}
