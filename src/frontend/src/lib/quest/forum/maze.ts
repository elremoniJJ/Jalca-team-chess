/**
 * The mazes beyond the junction. A tile maze much bigger than the screen, with the camera following the hero.
 * There are no dead ends: where a corridor would end, there is a deep pit with spikes at the bottom, covered with
 * leaves so that it hardly shows against the dirt. Trampolines carry the hero over a stretch of wall (but the walls
 * have spikes on top, so the landing must be on the floor). A ball rolls about, slower than the hero and not
 * homing; if it rolls over the hero, everything carried is lost. Each maze has one distraction lying in it.
 */
import { LOOKS, drawPerson, hash } from "./art";

export const T = 24;
export const VIEW_W = 320;
export const VIEW_H = 180;
/** How far above its tile a wall stands (the wall is drawn raised, with spikes on top). */
const RISE = 7;
const HERO_SPEED = 66;
const HERO_R = 4.5;
const JUMP_RANGE = 4.6 * T;

export type MazeId = "money" | "lust" | "dopamine" | "sloth" | "rage";

export interface MazeTheme {
  name: string;
  /** Stone, dirt, leaf colours. */
  wallTop: string;
  wallFace: string;
  wallDark: string;
  dirt: string[];
  leaf: string[];
  /** The ball. */
  ball: "money" | "lust" | "dopamine" | "sloth" | "rage";
}

export const THEMES: Record<MazeId, MazeTheme> = {
  money: {
    name: "The Money Maze",
    wallTop: "#8a8060",
    wallFace: "#5c553f",
    wallDark: "#3b3627",
    dirt: ["#6b5a44", "#5f5039", "#74634b", "#54462f"],
    leaf: ["#7a8a3a", "#a06a2a", "#8c5a24", "#5e7a2e", "#b08a30"],
    ball: "money",
  },
  lust: { name: "The Lust Maze", wallTop: "#8a6070", wallFace: "#5c3f4c", wallDark: "#3b2630", dirt: ["#6b4a54", "#5f3f49", "#745560", "#54353f"], leaf: ["#a03a5a", "#c05a7a", "#80304a"], ball: "lust" },
  dopamine: { name: "The Dopamine Maze", wallTop: "#60708a", wallFace: "#3f4c5c", wallDark: "#26303b", dirt: ["#44546b", "#3c4a5f", "#4e5e74", "#34404f"], leaf: ["#3ab0a0", "#e0b030", "#c050c0"], ball: "dopamine" },
  sloth: { name: "The Sloth Maze", wallTop: "#7a8a60", wallFace: "#4f5c3f", wallDark: "#313b26", dirt: ["#5c6b44", "#505f39", "#68744b", "#46542f"], leaf: ["#6a8a3a", "#8a9a50", "#4a6a2a"], ball: "sloth" },
  rage: { name: "The Rage Maze", wallTop: "#8a5a50", wallFace: "#5c3a33", wallDark: "#3b2420", dirt: ["#6b3f35", "#5f352d", "#74483d", "#542b24"], leaf: ["#c0402a", "#e07030", "#802a1a"], ball: "rage" },
};

/** Tile kinds. */
const WALL = 0;
const FLOOR = 1;
const PIT = 2;
const TRAMP = 3;

export interface MazeHud {
  banner: string;
  aim: boolean;
  dead: "" | "pit" | "ball";
  cleared: boolean;
  holding: boolean;
  /** The ball is close (a warning rumble). */
  near: boolean;
}

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

export class MazeScene {
  readonly id: MazeId;
  readonly theme: MazeTheme;
  /** Cells across and down; the tile grid is twice that plus one. */
  readonly CW = 19;
  readonly CH = 9;
  readonly TW = 39;
  readonly TH = 19;
  readonly tiles: Uint8Array;
  hx = 0;
  hy = 0;
  face: 1 | -1 = 1;
  clock = 0;
  moving = false;
  paused = false;
  dead: "" | "pit" | "ball" = "";
  deadT = 0;
  cleared = false;
  /** The distraction lies here until it is picked up. */
  money: { x: number; y: number } | null = null;
  holding = false;
  /** Set when the distraction has just been picked up (the component records it, then clears this). */
  justPicked = false;
  ball = { x: 0, y: 0, tx: 0, ty: 0, px: -1, py: -1, roll: 0 };
  banner = "";
  private bannerT = 0;
  /** Held directions from the d-pad or the arrow keys. */
  dir = { x: 0, y: 0 };
  private route: [number, number][] = [];
  aim = false;
  private onTramp = false;
  private jump: { sx: number; sy: number; ex: number; ey: number; t: number } | null = null;
  cam = { x: 0, y: 0 };
  private floorLayer: HTMLCanvasElement | null = null;
  private wallLayer: HTMLCanvasElement | null = null;
  readonly startTile: [number, number];
  readonly exitTile: [number, number];

  constructor(id: MazeId, seed = Math.floor(Math.random() * 1e9)) {
    this.id = id;
    this.theme = THEMES[id];
    this.tiles = new Uint8Array(this.TW * this.TH);
    const r = rng(seed);
    this.generate(r);
    const sr = Math.floor(r() * this.CH);
    const er = Math.floor(r() * this.CH);
    this.startTile = [1, 2 * sr + 1];
    this.exitTile = [this.TW - 2, 2 * er + 1];
    // Open the right wall at the exit row. (The way back, on the left, has caved in: it is never open.)
    this.tiles[(2 * er + 1) * this.TW + (this.TW - 1)] = FLOOR;
    this.hx = this.startTile[0] * T + T / 2;
    this.hy = this.startTile[1] * T + T / 2 + 4;
    this.makePits();
    this.makeTrampolines(r);
    this.placeMoney(r);
    this.placeBall(r);
    this.cam.x = this.clampCamX(this.hx - VIEW_W / 2);
    this.cam.y = this.clampCamY(this.hy - VIEW_H / 2);
    this.setBanner("The way back has caved in. The only way is on.");
  }

  // ---- The maze ----

  private at(tx: number, ty: number): number {
    return tx < 0 || ty < 0 || tx >= this.TW || ty >= this.TH ? WALL : this.tiles[ty * this.TW + tx];
  }

  private generate(r: () => number) {
    const { CW, CH, TW } = this;
    const seen = new Uint8Array(CW * CH);
    const stack: [number, number][] = [[0, 0]];
    seen[0] = 1;
    this.tiles[1 * TW + 1] = FLOOR;
    while (stack.length) {
      const [cx, cy] = stack[stack.length - 1];
      const opts: [number, number][] = [];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][]) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx >= 0 && ny >= 0 && nx < CW && ny < CH && !seen[ny * CW + nx]) opts.push([dx, dy]);
      }
      if (!opts.length) {
        stack.pop();
        continue;
      }
      // Favour going straight on a little, so the corridors run long.
      const [dx, dy] = opts[Math.floor(r() * opts.length)];
      const nx = cx + dx;
      const ny = cy + dy;
      seen[ny * CW + nx] = 1;
      this.tiles[(2 * cy + 1 + dy) * TW + (2 * cx + 1 + dx)] = FLOOR;
      this.tiles[(2 * ny + 1) * TW + (2 * nx + 1)] = FLOOR;
      stack.push([nx, ny]);
    }
  }

  private neighbours(tx: number, ty: number): [number, number][] {
    const out: [number, number][] = [];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][]) if (this.at(tx + dx, ty + dy) !== WALL) out.push([tx + dx, ty + dy]);
    return out;
  }

  /** Every dead end is a pit (except the start and the way out). */
  private makePits() {
    for (let cy = 0; cy < this.CH; cy++) {
      for (let cx = 0; cx < this.CW; cx++) {
        const tx = 2 * cx + 1;
        const ty = 2 * cy + 1;
        if (this.at(tx, ty) !== FLOOR) continue;
        if (this.neighbours(tx, ty).length !== 1) continue;
        if ((tx === this.startTile[0] && ty === this.startTile[1]) || (tx === this.exitTile[0] && ty === this.exitTile[1])) continue;
        this.tiles[ty * this.TW + tx] = PIT;
      }
    }
  }

  /** How far (in tiles, walking) every tile is from one tile. Pits count as walkable here. */
  private distances(from: [number, number]): Int16Array {
    const d = new Int16Array(this.TW * this.TH).fill(-1);
    const q: [number, number][] = [from];
    d[from[1] * this.TW + from[0]] = 0;
    for (let i = 0; i < q.length; i++) {
      const [x, y] = q[i];
      for (const [nx, ny] of this.neighbours(x, y)) {
        if (nx < 0 || ny < 0 || nx >= this.TW || ny >= this.TH || d[ny * this.TW + nx] >= 0) continue;
        d[ny * this.TW + nx] = d[y * this.TW + x] + 1;
        q.push([nx, ny]);
      }
    }
    return d;
  }

  private makeTrampolines(r: () => number) {
    const placed: [number, number][] = [];
    for (let tries = 0; tries < 300 && placed.length < 6; tries++) {
      const ax = 1 + Math.floor(r() * (this.TW - 2));
      const ay = 1 + Math.floor(r() * (this.TH - 2));
      if (this.at(ax, ay) !== FLOOR) continue;
      if (Math.hypot(ax - this.startTile[0], ay - this.startTile[1]) < 5) continue;
      if (placed.some(([x, y]) => Math.hypot(x - ax, y - ay) < 6)) continue;
      const d = this.distances([ax, ay]);
      // A real shortcut: somewhere close as the crow flies, but far to walk.
      let ok = false;
      for (let dy = -4; dy <= 4 && !ok; dy++) {
        for (let dx = -4; dx <= 4 && !ok; dx++) {
          const bx = ax + dx;
          const by = ay + dy;
          if (Math.hypot(dx, dy) < 2 || Math.hypot(dx, dy) > 4.2 || this.at(bx, by) !== FLOOR) continue;
          if (d[by * this.TW + bx] >= 14) ok = true;
        }
      }
      if (!ok) continue;
      this.tiles[ay * this.TW + ax] = TRAMP;
      placed.push([ax, ay]);
    }
  }

  private placeMoney(r: () => number) {
    const d = this.distances(this.startTile);
    let max = 0;
    for (const v of d) max = Math.max(max, v);
    const spots: [number, number][] = [];
    for (let y = 1; y < this.TH - 1; y++) {
      for (let x = 1; x < this.TW - 1; x++) {
        if (this.at(x, y) !== FLOOR) continue;
        if (d[y * this.TW + x] < max * 0.35) continue;
        if (x === this.exitTile[0] && y === this.exitTile[1]) continue;
        spots.push([x, y]);
      }
    }
    const [x, y] = spots[Math.floor(r() * spots.length)] ?? this.exitTile;
    this.money = { x: x * T + T / 2, y: y * T + T / 2 + 4 };
  }

  private placeBall(r: () => number) {
    const d = this.distances(this.startTile);
    const spots: [number, number][] = [];
    for (let y = 1; y < this.TH - 1; y++) for (let x = 1; x < this.TW - 1; x++) if (this.at(x, y) === FLOOR && d[y * this.TW + x] >= 18) spots.push([x, y]);
    const [x, y] = spots[Math.floor(r() * spots.length)] ?? [this.TW - 4, 3];
    this.ball.x = this.ball.tx = x * T + T / 2;
    this.ball.y = this.ball.ty = y * T + T / 2 + 4;
    this.ball.px = x;
    this.ball.py = y;
  }

  // ---- Playing ----

  setBanner(text: string) {
    this.banner = text;
    this.bannerT = 4;
  }

  hud(): MazeHud {
    const near = Math.hypot(this.ball.x - this.hx, this.ball.y - this.hy) < 90;
    return { banner: this.bannerT > 0 ? this.banner : "", aim: this.aim, dead: this.dead, cleared: this.cleared, holding: this.holding, near };
  }

  /** Whether the hero's feet at this spot are in a wall (a wall's front face reaches RISE pixels into the tile below it). */
  private solid(x: number, y: number): boolean {
    const l = x - HERO_R;
    const rr = x + HERO_R;
    for (const [px, py] of [[l, y - 2], [rr, y - 2], [l, y + 1], [rr, y + 1]] as [number, number][]) {
      if (px < 0) return true;
      const tx = Math.floor(px / T);
      // Past the right edge the way out is open ground.
      if (tx >= this.TW) continue;
      if (this.at(tx, Math.floor(py / T)) === WALL) return true;
      if (this.at(tx, Math.floor((py - RISE) / T)) === WALL) return true;
    }
    return false;
  }

  /** A tap (in world pixels): while aiming, the landing; otherwise a place to walk to. */
  tap(wx: number, wy: number) {
    if (this.paused || this.dead || this.cleared || this.jump) return;
    if (this.aim) {
      const dx = wx - this.hx;
      const dy = wy - this.hy;
      const d = Math.hypot(dx, dy);
      if (d < 10) {
        this.aim = false;
        return;
      }
      const k = Math.min(1, JUMP_RANGE / d);
      this.jump = { sx: this.hx, sy: this.hy, ex: this.hx + dx * k, ey: this.hy + dy * k, t: 0 };
      this.aim = false;
      this.route = [];
      return;
    }
    const tx = Math.floor(wx / T);
    const ty = Math.floor(wy / T);
    this.route = this.pathTo(Math.floor(this.hx / T), Math.floor(this.hy / T), tx, ty);
    this.dir.x = this.dir.y = 0;
  }

  private pathTo(sx: number, sy: number, gx: number, gy: number): [number, number][] {
    if (this.at(gx, gy) === WALL) {
      // The nearest floor tile to the tap.
      let best: [number, number] | null = null;
      let bd = 1e9;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (this.at(gx + dx, gy + dy) !== WALL && dx * dx + dy * dy < bd) [best, bd] = [[gx + dx, gy + dy], dx * dx + dy * dy];
      if (!best) return [];
      [gx, gy] = best;
    }
    const prev = new Map<number, number>();
    const key = (x: number, y: number) => y * this.TW + x;
    const q: [number, number][] = [[sx, sy]];
    prev.set(key(sx, sy), -1);
    for (let i = 0; i < q.length; i++) {
      const [x, y] = q[i];
      if (x === gx && y === gy) break;
      for (const [nx, ny] of this.neighbours(x, y)) {
        if (nx < 0 || ny < 0 || nx >= this.TW || ny >= this.TH || prev.has(key(nx, ny))) continue;
        prev.set(key(nx, ny), key(x, y));
        q.push([nx, ny]);
      }
    }
    if (!prev.has(key(gx, gy))) return [];
    const out: [number, number][] = [];
    let k = key(gx, gy);
    while (k !== key(sx, sy)) {
      out.push([(k % this.TW) * T + T / 2, Math.floor(k / this.TW) * T + T / 2 + 4]);
      k = prev.get(k) ?? key(sx, sy);
    }
    return out.reverse();
  }

  setDir(x: number, y: number) {
    this.dir.x = x;
    this.dir.y = y;
    if (x || y) {
      this.route = [];
      if (this.aim) this.aim = false;
    }
  }

  private die(how: "pit" | "ball") {
    if (this.dead) return;
    this.dead = how;
    this.deadT = 0;
    this.route = [];
    this.dir.x = this.dir.y = 0;
  }

  update(dt: number) {
    this.clock += dt;
    if (this.bannerT > 0) this.bannerT -= dt;
    if (this.paused) return;
    if (this.dead) {
      this.deadT += dt;
      return;
    }
    if (this.cleared) return;
    this.moving = false;

    if (this.jump) {
      const j = this.jump;
      j.t += dt / 0.55;
      const k = Math.min(1, j.t);
      this.hx = j.sx + (j.ex - j.sx) * k;
      this.hy = j.sy + (j.ey - j.sy) * k;
      if (j.ex !== j.sx) this.face = j.ex < j.sx ? -1 : 1;
      if (j.t >= 1) {
        this.jump = null;
        const tx = Math.floor(this.hx / T);
        const ty = Math.floor(this.hy / T);
        const kind = this.at(tx, ty);
        if (this.solid(this.hx, this.hy)) this.die("pit");
        else {
          this.onTramp = kind === TRAMP;
          if (kind === PIT) this.die("pit");
        }
      }
    } else {
      this.walk(dt);
    }

    // The distraction.
    if (this.money && !this.holding && Math.hypot(this.money.x - this.hx, this.money.y - this.hy) < 11) {
      this.holding = true;
      this.justPicked = true;
      this.money = null;
      this.setBanner("200 Yoxa coins! The ball seems to roll faster now.");
    }

    this.rollBall(dt);
    if (!this.jump && Math.hypot(this.ball.x - this.hx, this.ball.y - this.hy) < 12) this.die("ball");

    // Out through the right.
    if (this.hx > (this.TW - 1) * T + 8) {
      this.cleared = true;
      return;
    }
    // Camera.
    const tx = this.clampCamX(this.hx - VIEW_W / 2);
    const ty = this.clampCamY(this.hy - VIEW_H / 2);
    this.cam.x += (tx - this.cam.x) * Math.min(1, dt * 6);
    this.cam.y += (ty - this.cam.y) * Math.min(1, dt * 6);
  }

  private clampCamX = (v: number) => Math.max(0, Math.min(this.TW * T - VIEW_W, v));
  private clampCamY = (v: number) => Math.max(0, Math.min(this.TH * T - VIEW_H, v));

  private walk(dt: number) {
    let mx = this.dir.x;
    let my = this.dir.y;
    if (!mx && !my && this.route.length) {
      const [rx, ry] = this.route[0];
      const dx = rx - this.hx;
      const dy = ry - this.hy;
      const d = Math.hypot(dx, dy);
      if (d < 2.5) this.route.shift();
      else {
        mx = dx / d;
        my = dy / d;
      }
    }
    if (mx || my) {
      const len = Math.hypot(mx, my);
      const step = HERO_SPEED * dt;
      const sx = (mx / len) * step;
      const sy = (my / len) * step;
      if (!this.solid(this.hx + sx, this.hy + sy)) {
        this.hx += sx;
        this.hy += sy;
      } else if (!this.solid(this.hx + sx, this.hy)) this.hx += sx;
      else if (!this.solid(this.hx, this.hy + sy)) this.hy += sy;
      this.moving = true;
      if (Math.abs(mx) > 0.2) this.face = mx < 0 ? -1 : 1;
    }
    // Underfoot.
    const tx = Math.floor(this.hx / T);
    const ty = Math.floor(this.hy / T);
    const kind = this.at(tx, ty);
    const cx = tx * T + T / 2;
    const cy = ty * T + T / 2;
    const near = Math.hypot(this.hx - cx, this.hy - 4 - cy) < 6;
    if (kind === PIT && near) this.die("pit");
    else if (kind === TRAMP) {
      if (near && !this.onTramp) {
        this.onTramp = true;
        this.aim = true;
        this.route = [];
        this.dir.x = this.dir.y = 0;
        this.setBanner("A trampoline! Tap where you want to land. Keep off the walls: they have spikes on top.");
      }
    } else this.onTramp = false;
  }

  /** The ball rolls along the corridors, from tile to tile, turning at random, never back unless it must. */
  private rollBall(dt: number) {
    const b = this.ball;
    const speed = this.holding ? 52 : 34;
    let left = speed * dt;
    b.roll += left;
    while (left > 0) {
      const dx = b.tx - b.x;
      const dy = b.ty - b.y;
      const d = Math.hypot(dx, dy);
      if (d > left) {
        b.x += (dx / d) * left;
        b.y += (dy / d) * left;
        return;
      }
      b.x = b.tx;
      b.y = b.ty;
      left -= d;
      const cx = Math.round((b.x - T / 2) / T);
      const cy = Math.round((b.y - 4 - T / 2) / T);
      const opts = this.neighbours(cx, cy).filter(([x, y]) => this.at(x, y) !== PIT && x < this.TW - 1);
      const fresh = opts.filter(([x, y]) => !(x === b.px && y === b.py));
      const pickFrom = fresh.length ? fresh : opts;
      if (!pickFrom.length) return;
      // Not homing: a pure coin toss (hashed on the clock) between the ways on.
      const [nx, ny] = pickFrom[Math.floor(hash(Math.floor(this.clock * 7), cx * 31 + cy, 5) * pickFrom.length) % pickFrom.length];
      b.px = cx;
      b.py = cy;
      b.tx = nx * T + T / 2;
      b.ty = ny * T + T / 2 + 4;
    }
  }

  // ---- Drawing ----

  private buildLayers() {
    const th = this.theme;
    const W = this.TW * T;
    const H = this.TH * T + RISE + 4;
    const fl = document.createElement("canvas");
    fl.width = W;
    fl.height = H;
    const wl = document.createElement("canvas");
    wl.width = W;
    wl.height = H + RISE;
    const g = fl.getContext("2d") as CanvasRenderingContext2D;
    const w = wl.getContext("2d") as CanvasRenderingContext2D;
    g.imageSmoothingEnabled = false;
    // The ground everywhere: speckled dirt, with leaves.
    for (let y = 0; y < H; y += 2) {
      for (let x = 0; x < W; x += 2) {
        g.fillStyle = th.dirt[Math.floor(hash(x, y, 7) * th.dirt.length)];
        g.fillRect(x, y, 2, 2);
      }
    }
    const leaf = (cx: number, cy: number, k: number) => {
      g.fillStyle = th.leaf[Math.floor(hash(cx, cy, k) * th.leaf.length)];
      const s = hash(cx, cy, k + 1) < 0.5 ? 3 : 2;
      g.fillRect(Math.round(cx), Math.round(cy), s + 1, s);
      g.fillStyle = "rgba(0,0,0,0.25)";
      g.fillRect(Math.round(cx) + 1, Math.round(cy) + s, s, 1);
    };
    for (let ty = 0; ty < this.TH; ty++) {
      for (let tx = 0; tx < this.TW; tx++) {
        const kind = this.at(tx, ty);
        if (kind === WALL) continue;
        const x0 = tx * T;
        const y0 = ty * T;
        // A few leaves on every floor tile; a pit is covered with just a few more (it hardly shows).
        const n = kind === PIT ? 11 : 4;
        for (let i = 0; i < n; i++) leaf(x0 + 1 + hash(tx, ty, 20 + i) * (T - 5), y0 + 1 + hash(tx, ty, 40 + i) * (T - 4), i);
        if (kind === PIT) {
          // A faint ring of thinner leaves, only for the sharp-eyed.
          g.fillStyle = "rgba(0,0,0,0.07)";
          g.beginPath();
          g.ellipse(x0 + T / 2, y0 + T / 2, 9, 8, 0, 0, Math.PI * 2);
          g.fill();
        }
        if (kind === TRAMP) this.drawTramp(g, x0 + T / 2, y0 + T / 2);
      }
    }
    // Walls: each tile's raised top with iron spikes, and its front face when there is floor below.
    for (let ty = 0; ty < this.TH; ty++) {
      for (let tx = 0; tx < this.TW; tx++) {
        if (this.at(tx, ty) !== WALL) continue;
        const x0 = tx * T;
        const y0 = ty * T + RISE;
        const top = y0 - RISE;
        w.fillStyle = th.wallTop;
        w.fillRect(x0, top, T, T);
        for (let i = 0; i < 12; i++) {
          w.fillStyle = hash(tx, ty, 90 + i) < 0.5 ? th.wallFace : th.wallTop;
          w.fillRect(x0 + Math.floor(hash(tx, ty, 100 + i) * (T - 4)), top + Math.floor(hash(tx, ty, 110 + i) * (T - 3)), 3, 2);
        }
        if (this.at(tx, ty + 1) !== WALL) {
          w.fillStyle = th.wallFace;
          w.fillRect(x0, top + T, T, RISE);
          w.fillStyle = th.wallDark;
          w.fillRect(x0, top + T + RISE - 2, T, 2);
        }
        if (this.at(tx - 1, ty) !== WALL) {
          w.fillStyle = th.wallDark;
          w.fillRect(x0, top, 1, T);
        }
        // Spikes on top, along the edge that faces the corridor.
        w.fillStyle = "#c8ccd4";
        for (let i = 0; i < 4; i++) {
          const sx = x0 + 3 + i * 6;
          w.beginPath();
          w.moveTo(sx - 2, top + 8);
          w.lineTo(sx, top + 1);
          w.lineTo(sx + 2, top + 8);
          w.fill();
        }
        w.fillStyle = "rgba(60,64,72,0.6)";
        for (let i = 0; i < 4; i++) w.fillRect(x0 + 3 + i * 6, top + 6, 1, 2);
      }
    }
    this.floorLayer = fl;
    this.wallLayer = wl;
  }

  private drawTramp(g: CanvasRenderingContext2D, cx: number, cy: number) {
    g.fillStyle = "rgba(0,0,0,0.3)";
    g.beginPath();
    g.ellipse(cx, cy + 3, 9, 5, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#3a5aa0";
    g.beginPath();
    g.ellipse(cx, cy, 9, 6, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#1a1a2a";
    g.beginPath();
    g.ellipse(cx, cy, 6.5, 4, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#e0c060";
    g.lineWidth = 1;
    g.beginPath();
    g.ellipse(cx, cy, 9, 6, 0, 0, Math.PI * 2);
    g.stroke();
  }

  draw(g: CanvasRenderingContext2D) {
    if (!this.floorLayer) this.buildLayers();
    const fl = this.floorLayer as HTMLCanvasElement;
    const wl = this.wallLayer as HTMLCanvasElement;
    g.imageSmoothingEnabled = false;
    g.fillStyle = "#0e0c08";
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    const cx = Math.round(this.cam.x);
    const cy = Math.round(this.cam.y);
    g.save();
    g.translate(-cx, -cy);
    g.drawImage(fl, 0, 0);
    if (this.money) this.drawCoins(g, this.money.x, this.money.y);
    // The way out on the right.
    const [ex, ey] = this.exitTile;
    const pulse = 0.5 + Math.sin(this.clock * 4) * 0.3;
    g.fillStyle = `rgba(255,230,140,${0.25 + pulse * 0.3})`;
    g.fillRect(ex * T + T, ey * T + 2, T, T - 4);

    // Everything standing in the maze, in order of depth, between the rows of wall.
    type Ent = { y: number; draw: () => void };
    const ents: Ent[] = [];
    const step = this.moving ? (Math.floor(this.clock * 8) % 2 === 0 ? 1 : 2) : 0;
    let lift = 0;
    let shrink = 1;
    if (this.jump) lift = Math.sin(Math.min(1, this.jump.t) * Math.PI) * 26;
    if (this.dead === "pit") shrink = Math.max(0, 1 - this.deadT * 2.2);
    ents.push({
      y: this.hy,
      draw: () => {
        if (this.jump || lift) {
          g.fillStyle = "rgba(0,0,0,0.3)";
          g.beginPath();
          g.ellipse(this.hx, this.hy, 5, 2, 0, 0, Math.PI * 2);
          g.fill();
        }
        if (shrink <= 0) return;
        g.save();
        g.translate(this.hx, this.hy - lift);
        g.scale(shrink, shrink);
        drawPerson(g, LOOKS.hero, 0, 0, this.face, this.jump ? 1 : step, 0);
        g.restore();
      },
    });
    ents.push({ y: this.ball.y, draw: () => this.drawBall(g) });
    ents.sort((a, b) => a.y - b.y);
    let ei = 0;
    for (let r = 0; r <= this.TH; r++) {
      // Wall row r: its raised top starts RISE above the row.
      if (r < this.TH) g.drawImage(wl, 0, r * T, this.TW * T, T + RISE, 0, r * T, this.TW * T, T + RISE);
      while (ei < ents.length && ents[ei].y < (r + 1) * T) ents[ei++].draw();
    }
    while (ei < ents.length) ents[ei++].draw();

    // The aim ring on a trampoline.
    if (this.aim) {
      g.strokeStyle = `rgba(255,230,140,${0.5 + Math.sin(this.clock * 6) * 0.3})`;
      g.lineWidth = 1.5;
      g.setLineDash([4, 4]);
      g.beginPath();
      g.arc(this.hx, this.hy - 4, JUMP_RANGE, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
    }
    g.restore();
  }

  private drawCoins(g: CanvasRenderingContext2D, x: number, y: number) {
    const glint = Math.sin(this.clock * 5) > 0.7;
    g.fillStyle = "rgba(0,0,0,0.3)";
    g.beginPath();
    g.ellipse(x, y + 2, 9, 3.5, 0, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 9; i++) {
      const cx = x - 6 + (i % 3) * 5 + (i > 5 ? 2 : 0);
      const cy = y - Math.floor(i / 3) * 2.6;
      g.fillStyle = "#8a6414";
      g.beginPath();
      g.ellipse(cx, cy + 1, 4.2, 2.1, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#f0c040";
      g.beginPath();
      g.ellipse(cx, cy, 4.2, 2.1, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#ffe890";
      g.fillRect(Math.round(cx) - 2, Math.round(cy) - 1, 2, 1);
    }
    if (glint) {
      g.fillStyle = "#fff";
      g.fillRect(Math.round(x) + 2, Math.round(y) - 9, 1, 3);
      g.fillRect(Math.round(x) + 1, Math.round(y) - 8, 3, 1);
    }
  }

  private drawBall(g: CanvasRenderingContext2D) {
    const { x, y, roll } = this.ball;
    const R = 9;
    const bx = x;
    const by = y - R + 2;
    g.fillStyle = "rgba(0,0,0,0.35)";
    g.beginPath();
    g.ellipse(x, y + 3, R * 0.9, 3, 0, 0, Math.PI * 2);
    g.fill();
    const kind = this.theme.ball;
    g.save();
    g.beginPath();
    g.arc(bx, by, R, 0, Math.PI * 2);
    g.clip();
    const grad = g.createRadialGradient(bx - 3, by - 3, 1, bx, by, R);
    if (kind === "money") {
      grad.addColorStop(0, "#fff2a0");
      grad.addColorStop(0.5, "#e0b030");
      grad.addColorStop(1, "#7a5410");
    } else if (kind === "rage") {
      grad.addColorStop(0, "#ffe080");
      grad.addColorStop(0.5, "#e05020");
      grad.addColorStop(1, "#501008");
    } else {
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.5, "#c0a0e0");
      grad.addColorStop(1, "#403060");
    }
    g.fillStyle = grad;
    g.fillRect(bx - R, by - R, R * 2, R * 2);
    // Coins pressed into the ball, turning as it rolls.
    if (kind === "money") {
      g.strokeStyle = "rgba(120,80,10,0.8)";
      g.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        const a = roll / 8 + i * 1.6;
        g.beginPath();
        g.ellipse(bx + Math.cos(a) * 3, by + Math.sin(a * 0.7) * 3, 3.5, 2, a, 0, Math.PI * 2);
        g.stroke();
      }
      g.fillStyle = "#6a4a08";
      g.font = "bold 8px sans-serif";
      g.textAlign = "center";
      g.fillText("$", bx + Math.cos(roll / 8) * 2, by + 3);
    }
    g.restore();
    g.strokeStyle = "rgba(0,0,0,0.5)";
    g.lineWidth = 1;
    g.beginPath();
    g.arc(bx, by, R, 0, Math.PI * 2);
    g.stroke();
  }
}
