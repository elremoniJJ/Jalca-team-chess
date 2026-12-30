/**
 * The canyon road: the map past the west edge of the ghost town. A path lined with dead trees runs
 * from the town (east edge) west to a crossroads in the middle of the map. West and north are dead
 * ends; the left turn (south) winds down to the edge of the massive canyon at the bottom of the map.
 * The look and the way of walking are the same as in the town.
 */
import { drawSorted } from "./dance";
import { LOOKS, drawPerson, hash, makeFog, makeTree, mk, vnoise, type Cvs } from "./art";
import { TONES, VIEW_H, VIEW_W, type TimeOfDay, timeOfDayAt } from "./scene";
import { TS } from "./world";
import { drawGroundItem, drawItem } from "../inventory-art";
import { drawCourageAura } from "./courage";
import { Robot, drawRobot } from "./hero-power";
import { drawPal } from "./companions";
import type { ItemId } from "../inventory";

export const RW = 40;
export const RH = 34;
/** The row where the cliff edge begins: everything from here down is the canyon. */
export const CLIFF = 30;
/** The crossroads, top-left tile of its 2x2 centre. */
export const CROSS = { r: 11, c: 19 };
/** Where the hero comes in from the town, and the tile that leads back to it. */
export const ROAD_SPAWN = { r: 11, c: 37 };
/** The signpost beside the crossroads (on a tree tile), and the path tile where you stand to read it. */
export const SIGN_SPOT = { r: 10, c: 21 };
export const SIGN_STAND = { r: 11, c: 21 };

/** Column of the south arm at a row: a gentle winding, two tiles wide. */
export const southCol = (r: number) => 19 + Math.round(2 * Math.sin((r - 13) / 4.2)) - (r > 22 ? 0 : 0);

export interface RoadMap {
  /** 0 trees/blocked, 1 path, 2 canyon. */
  kind: Uint8Array;
  walkable: Uint8Array;
  trees: { r: number; c: number; variant: number; dx?: number; dy?: number }[];
}

export function buildRoad(): RoadMap {
  const kind = new Uint8Array(RW * RH);
  const set = (r: number, c: number, v: number) => {
    if (r >= 0 && c >= 0 && r < RH && c < RW) kind[r * RW + c] = v;
  };
  // East arm, from the town to the crossroads (two tiles wide).
  for (let c = CROSS.c; c < RW; c++) for (const r of [11, 12]) set(r, c, 1);
  // West arm: a dead end at a fallen tree.
  for (let c = 7; c <= CROSS.c; c++) for (const r of [11, 12]) set(r, c, 1);
  // North arm: leads up to the Snake Plain.
  for (let r = 0; r <= CROSS.r; r++) for (const c of [19, 20]) set(r, c, 1);
  // South arm: winds down to the edge of the canyon.
  for (let r = 12; r < CLIFF; r++) {
    const c0 = r === 12 ? 19 : southCol(r);
    set(r, c0, 1);
    set(r, c0 + 1, 1);
    // Keep the bends connected.
    const cp = southCol(r - 1);
    for (let c = Math.min(c0, cp); c <= Math.max(c0, cp) + 1; c++) set(r, c, 1);
  }
  for (let r = CLIFF; r < RH; r++) for (let c = 0; c < RW; c++) set(r, c, 2);
  const walkable = new Uint8Array(RW * RH);
  for (let i = 0; i < kind.length; i++) walkable[i] = kind[i] === 1 ? 1 : 0;
  // Trees on every tile that is not path or canyon, a little thinner far from the path.
  const trees: RoadMap["trees"] = [];
  const near = (r: number, c: number, d: number) => {
    for (let a = -d; a <= d; a++) for (let b = -d; b <= d; b++) {
      const rr2 = r + a, cc = c + b;
      if (rr2 >= 0 && cc >= 0 && rr2 < RH && cc < RW && kind[rr2 * RW + cc] === 1) return true;
    }
    return false;
  };
  for (let r = 0; r < CLIFF; r++) {
    for (let c = 0; c < RW; c++) {
      if (kind[r * RW + c] !== 0) continue;
      const p = near(r, c, 1) ? 0.97 : near(r, c, 3) ? 0.7 : 0.5;
      if (hash(r, c, 71) < p) {
        const v = Math.floor(hash(r, c, 72) * 4);
        trees.push({ r, c, variant: v });
        // A second, smaller-offset tree in the thicket beside the path.
        if (near(r, c, 3) && hash(r, c, 73) < 0.4) trees.push({ r, c, variant: (v + 1 + Math.floor(hash(r, c, 74) * 3)) % 4, dx: Math.floor(hash(r, c, 75) * 12) - 6, dy: -Math.floor(hash(r, c, 76) * 7) });
      }
    }
  }
  return { kind, walkable, trees: trees.filter((t) => !(t.r === SIGN_SPOT.r && t.c === SIGN_SPOT.c)) };
}

export function roadPath(m: RoadMap, a: { r: number; c: number }, b: { r: number; c: number }): { r: number; c: number }[] {
  const key = (r: number, c: number) => r * RW + c;
  if (!m.walkable[key(b.r, b.c)]) return [];
  const prev = new Map<number, number>([[key(a.r, a.c), -1]]);
  const q = [{ r: a.r, c: a.c }];
  for (let i = 0; i < q.length; i++) {
    const p = q[i];
    if (p.r === b.r && p.c === b.c) break;
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const r = p.r + dr, c = p.c + dc;
      if (r < 0 || c < 0 || r >= RH || c >= RW) continue;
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
    out.push({ r: Math.floor(k / RW), c: k % RW });
    k = prev.get(k) as number;
  }
  return out.reverse();
}

const GRASS = [[34, 38, 28], [30, 34, 25], [38, 42, 29], [27, 31, 23]];
const DIRT = [[104, 88, 66], [94, 78, 57], [114, 96, 72], [84, 70, 50]];

/** The ground of the whole map: dark leaf-litter, the dirt path, and the canyon with its cliff edge. */
function makeRoadGround(m: RoadMap): Cvs {
  const W = RW * TS, H = RH * TS;
  const { cv, g } = mk(W, H);
  const img = g.createImageData(W, H);
  const d = img.data;
  const K = (tx: number, ty: number) => m.kind[Math.max(0, Math.min(RH - 1, ty)) * RW + Math.max(0, Math.min(RW - 1, tx))];
  const edgeY = (x: number) => CLIFF * TS + Math.floor((vnoise(x / 9, 3, 41) - 0.5) * 10 + (hash(x >> 1, 7, 42) - 0.5) * 3);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const nx = (vnoise(x / 5, y / 5, 21) - 0.5) * 5 + (hash(x, y, 3) - 0.5) * 1.4;
      const ny = (vnoise(x / 5, y / 5, 22) - 0.5) * 5 + (hash(x, y, 4) - 0.5) * 1.4;
      let k = K(Math.floor((x + nx) / TS), Math.floor((y + ny) / TS));
      const ey = edgeY(x);
      let col: number[];
      if (y >= ey) {
        // The canyon: rock strata in dark bands, darker with depth.
        const depth = Math.min(1, (y - ey) / (H - ey));
        const band = vnoise(x / 6, y / 3.2, 43) * 0.6 + hash(x >> 1, y >> 1, 44) * 0.25;
        const lit = (1 - depth) * (0.55 + band * 0.9);
        const wall = y - ey < 22 ? 1.2 : 1;
        col = [Math.floor((92 + band * 36) * lit * wall * 0.8), Math.floor((78 + band * 28) * lit * wall * 0.8), Math.floor((64 + band * 22) * lit * wall * 0.8)];
        if (y - ey < 2) col = [150, 132, 104];
        else if (y - ey < 4) col = [60, 50, 40];
      } else if (k === 1) {
        const patch = vnoise(x / 7, y / 7, 5) * 0.7 + hash(x, y, 1) * 0.3;
        col = DIRT[Math.min(3, Math.floor(patch * 4))];
        if (hash(x, y, 7) < 0.015) col = [130, 118, 98];
        // Wheel ruts.
        if (hash(Math.floor(x / 4), 0, 8) < 0.0 && y > 0) col = DIRT[3];
      } else {
        const patch = vnoise(x / 7, y / 7, 6) * 0.7 + hash(x, y, 2) * 0.3;
        col = GRASS[Math.min(3, Math.floor(patch * 4))].map((v) => Math.floor(v * 0.62));
        const h = hash(x, y, 13);
        if (h < 0.03) col = [20, 22, 16];
        else if (h < 0.05) col = [70, 62, 40];
        else if (h < 0.06) col = [88, 56, 30];
      }
      // Grass creeps right up to the cliff edge.
      if (k === 2 && y < ey) k = 0;
      const i = (y * W + x) * 4;
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // Stones along the lip of the cliff.
  for (let x = 2; x < W; x += 5) {
    const h = hash(x, 5, 50);
    if (h < 0.5) continue;
    const y = edgeY(x) - 2 - Math.floor(h * 3);
    g.fillStyle = "#6a6258";
    g.fillRect(x, y, 3, 2);
    g.fillStyle = "#3a352e";
    g.fillRect(x, y + 2, 3, 1);
  }
  return cv;
}

export class RoadScene {
  tod: TimeOfDay = timeOfDayAt(new Date());
  map: RoadMap;
  ground: Cvs;
  fog: Cvs;
  trees: { cv: Cvs; ox: number; oy: number }[];
  hx = ROAD_SPAWN.c + 0.5;
  hy = ROAD_SPAWN.r + 0.5;
  face = -1;
  path: { r: number; c: number }[] = [];
  walkClock = 0;
  moving = false;
  cam = { x: 0, y: 0 };
  /** Things lying on the ground (put down by the player). */
  dropped: { id: ItemId; r: number; c: number }[] = [];
  /** The thing the hero holds (drawn beside him; the Waifu floats). */
  held: ItemId | null = null;

  constructor() {
    this.map = buildRoad();
    this.ground = makeRoadGround(this.map);
    this.fog = makeFog();
    this.trees = [0, 1, 2, 3].map((v) => makeTree(v));
    this.snapCamera();
  }

  tile() {
    return { r: Math.floor(this.hy), c: Math.floor(this.hx) };
  }

  walkTo(r: number, c: number): boolean {
    const p = roadPath(this.map, this.tile(), { r, c });
    if (!p.length) return false;
    this.path = p;
    return true;
  }

  /** The sloth-bot follows the hero. */
  robotOn = false;
  robot = new Robot();

  update(dt: number): boolean {
    let arrived = false;
    this.moving = false;
    if (this.robotOn) this.robot.update(dt, this.hx * TS, this.hy * TS + 7, 62, 15);
    const next = this.path[0];
    if (next) {
      const tx = next.c + 0.5, ty = next.r + 0.5;
      const dx = tx - this.hx, dy = ty - this.hy;
      const dist = Math.hypot(dx, dy);
      const step = 4.4 * dt;
      if (dx) this.face = dx < 0 ? -1 : 1;
      this.moving = true;
      this.walkClock += dt;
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
    const tx = Math.max(0, Math.min(RW * TS - VIEW_W, this.hx * TS - VIEW_W / 2));
    const ty = Math.max(0, Math.min(RH * TS - VIEW_H, this.hy * TS - VIEW_H / 2));
    this.cam.x += (tx - this.cam.x) * Math.min(1, dt * 6);
    this.cam.y += (ty - this.cam.y) * Math.min(1, dt * 6);
    return arrived;
  }

  snapCamera() {
    this.cam.x = Math.max(0, Math.min(RW * TS - VIEW_W, this.hx * TS - VIEW_W / 2));
    this.cam.y = Math.max(0, Math.min(RH * TS - VIEW_H, this.hy * TS - VIEW_H / 2));
  }

  draw(g: CanvasRenderingContext2D, t: number) {
    g.imageSmoothingEnabled = false;
    const cx = Math.round(this.cam.x), cy = Math.round(this.cam.y);
    g.save();
    g.clearRect(0, 0, VIEW_W, VIEW_H);
    g.translate(-cx, -cy);
    g.drawImage(this.ground, 0, 0);
    const list: { y: number; dance?: boolean; draw: (g: CanvasRenderingContext2D) => void }[] = [];
    for (const tr of this.map.trees) {
      const px = tr.c * TS, py = tr.r * TS;
      if (px + 40 < cx || px - 24 > cx + VIEW_W || py + 24 < cy || py - 60 > cy + VIEW_H) continue;
      const art = this.trees[tr.variant];
      const sway = Math.round(Math.sin(t * 0.8 + tr.r * 3 + tr.c) * 0.4);
      list.push({ y: (tr.r + 1) * TS - 1 + (tr.dy ?? 0), draw: (gg) => gg.drawImage(art.cv, tr.c * TS + 8 - art.ox + sway + (tr.dx ?? 0), (tr.r + 1) * TS - 2 - art.oy + (tr.dy ?? 0)) });
    }
    // The signpost at the crossroads.
    list.push({ y: (SIGN_SPOT.r + 1) * TS, draw: (gg) => this.signpost(gg, SIGN_SPOT.c * TS, SIGN_SPOT.r * TS, t) });
    // The dead end to the west: a fallen tree.
    list.push({ y: 12 * TS + 14, draw: (gg) => this.log(gg, 6 * TS, 11 * TS + 2) });
    for (const gi of this.dropped) list.push({ y: (gi.r + 1) * TS - 1, draw: (gg) => drawGroundItem(gg, gi.id, gi.r, gi.c, t) });
    const step = this.moving ? (Math.floor(this.walkClock * 8) % 2 === 0 ? 1 : 2) : 0;
    if (this.robotOn && this.robot.isPlaced) list.push({ y: this.robot.y, draw: (gg) => drawRobot(gg, this.robot.x, this.robot.y, this.robot.face, t, false) });
    list.push({ dance: true,
      y: this.hy * TS + 7,
      draw: (gg) => {
        const hx = this.hx * TS, hy = this.hy * TS + 7;
        drawCourageAura(gg, hx, hy, t);
        drawPerson(gg, LOOKS.hero, hx, hy, this.face, step, this.moving && step === 1 ? -1 : 0);
        if (this.held === "waifu") drawPal(gg, hx - this.face * 10, hy - 2, t);
        else if (this.held) drawItem(gg, this.held, Math.round(hx + this.face * 7 - 6), Math.round(hy - 14 + (this.moving && step === 1 ? -1 : 0)), 1);
      },
    });
    drawSorted(g, list);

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
    // The glow of the torch the hero carries.
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = Math.max(0.35, tone.glow);
    const lx = this.hx * TS + this.face * 5, ly = this.hy * TS - 4;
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
  }

  private signpost(g: CanvasRenderingContext2D, x: number, y: number, t: number) {
    g.fillStyle = "rgba(0,0,0,0.3)";
    g.fillRect(x + 2, y + 14, 14, 3);
    // The post.
    g.fillStyle = "#3a2a1c";
    g.fillRect(x + 7, y - 6, 3, 21);
    g.fillStyle = "#5a4630";
    g.fillRect(x + 7, y - 6, 1, 21);
    // Four boards, one pointing each way: east, north, south, west.
    const board = (bx: number, by: number, w: number, dir: number) => {
      g.fillStyle = "#6a5236";
      g.fillRect(bx, by, w, 4);
      g.fillStyle = "#8a6c48";
      g.fillRect(bx, by, w, 1);
      g.fillStyle = "#2a1c12";
      g.fillRect(bx + (dir > 0 ? w : -1), by + 1, 1, 2);
      g.fillRect(bx + 2, by + 2, w - 4, 1);
    };
    board(x + 10, y - 6, 8, 1);
    board(x - 1, y - 1, 8, -1);
    board(x + 10, y + 4, 8, 1);
    board(x - 1, y + 8, 8, -1);
    // A small glint so the sign is easy to see in the dark.
    g.fillStyle = `rgba(255,220,140,${0.35 + 0.25 * Math.sin(t * 3)})`;
    g.fillRect(x + 8, y - 8, 1, 1);
  }

  private log(g: CanvasRenderingContext2D, x: number, y: number) {
    g.fillStyle = "rgba(0,0,0,0.3)";
    g.fillRect(x - 2, y + 28, 22, 3);
    g.fillStyle = "#3a2a1c";
    g.fillRect(x + 2, y + 2, 14, 28);
    g.fillStyle = "#5a4630";
    g.fillRect(x + 4, y + 2, 4, 28);
    g.fillStyle = "#2a1c12";
    g.fillRect(x + 12, y + 2, 4, 28);
    g.fillStyle = "#6a5236";
    g.fillRect(x + 2, y, 14, 3);
    g.fillStyle = "#3a2a1c";
    g.fillRect(x + 6, y + 1, 6, 1);
  }

  private wagon(g: CanvasRenderingContext2D, x: number, y: number) {
    g.fillStyle = "rgba(0,0,0,0.3)";
    g.fillRect(x - 2, y + 26, 34, 3);
    g.fillStyle = "#4a3624";
    g.fillRect(x + 2, y + 10, 26, 12);
    g.fillStyle = "#6a5034";
    g.fillRect(x + 2, y + 10, 26, 2);
    g.fillStyle = "#2a1c12";
    for (let i = 0; i < 5; i++) g.fillRect(x + 5 + i * 5, y + 12, 1, 10);
    // A broken wheel and a tilted axle.
    g.fillStyle = "#2a1c12";
    g.fillRect(x + 4, y + 20, 8, 8);
    g.fillStyle = "#4a3624";
    g.fillRect(x + 6, y + 22, 4, 4);
    g.fillStyle = "#2a1c12";
    g.fillRect(x + 20, y + 22, 8, 3);
    g.fillRect(x + 26, y + 16, 3, 10);
    g.fillStyle = "#6a5034";
    g.fillRect(x + 28, y + 4, 2, 10);
  }
}
