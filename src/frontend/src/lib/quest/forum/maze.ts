/**
 * The mazes beyond the junction. A tile maze much bigger than the screen, with the camera following the hero.
 * There are no dead ends: where a corridor would end, there is a deep pit with spikes at the bottom, covered with
 * leaves so that it hardly shows against the dirt. Trampolines carry the hero over a stretch of wall (but the walls
 * have spikes on top, so the landing must be on the floor). A ball rolls about, slower than the hero and not
 * homing; if it rolls over the hero, everything carried is lost. Each maze has one distraction lying in it.
 */
import { LOOKS, drawPerson, hash, vnoise } from "./art";

export const CS = 32;
/** Wall thickness: much thinner than the corridors (CS - WT wide). */
const WT = 6;
/** How far a wall's front face shows below its top. */
const RISE = 6;
export const VIEW_W = 320;
export const VIEW_H = 180;
const HERO_SPEED = 66;
const HERO_R = 4.5;
const JUMP_RANGE = 3.3 * CS;
const PAD = WT / 2 + 1;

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

export interface MazeHud {
  banner: string;
  aim: boolean;
  dead: "" | "pit" | "ball" | "spikes";
  cleared: boolean;
  holding: boolean;
  /** The ball is close (a warning rumble). */
  near: boolean;
  /** The hero walked back out through the entrance (it is open until the money is picked up). */
  left: boolean;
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


interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export class MazeScene {
  readonly id: MazeId;
  readonly theme: MazeTheme;
  readonly CW = 24;
  readonly CH = 12;
  /** Which walls stand: wallH[cy * CW + cx] is the top edge of cell (cx, cy) (cy up to CH); wallV[cy * (CW + 1) + cx] its left edge. */
  private wallH: Uint8Array;
  private wallV: Uint8Array;
  private pit: Uint8Array;
  private tramp: Uint8Array;
  private rects: Rect[] = [];
  readonly worldW: number;
  readonly worldH: number;
  hx = 0;
  hy = 0;
  face: 1 | -1 = 1;
  clock = 0;
  moving = false;
  paused = false;
  dead: "" | "pit" | "ball" | "spikes" = "";
  deadT = 0;
  cleared = false;
  /** The way back to the junction is open until the money is picked up; then a great money ball plugs it. */
  entranceOpen = true;
  left = false;
  private plugT = -1;
  money: { x: number; y: number } | null = null;
  holding = false;
  justPicked = false;
  ball = { x: 0, y: 0, tx: 0, ty: 0, pc: -1, roll: 0 };
  banner = "";
  private bannerT = 0;
  dir = { x: 0, y: 0 };
  aim = false;
  private onTramp = false;
  private jump: { sx: number; sy: number; ex: number; ey: number; t: number } | null = null;
  cam = { x: 0, y: 0 };
  private floorLayer: HTMLCanvasElement | null = null;
  private wallLayer: HTMLCanvasElement | null = null;
  private vignette: HTMLCanvasElement | null = null;
  readonly startCell: [number, number];
  readonly exitCell: [number, number];

  constructor(id: MazeId, seed = Math.floor(Math.random() * 1e9)) {
    this.id = id;
    this.theme = THEMES[id];
    const { CW, CH } = this;
    this.worldW = CW * CS + PAD * 2;
    this.worldH = CH * CS + PAD * 2 + RISE;
    this.wallH = new Uint8Array(CW * (CH + 1)).fill(1);
    this.wallV = new Uint8Array((CW + 1) * CH).fill(1);
    this.pit = new Uint8Array(CW * CH);
    this.tramp = new Uint8Array(CW * CH);
    const r = rng(seed);
    this.generate(r);
    const sr = Math.floor(r() * CH);
    const er = Math.floor(r() * CH);
    this.startCell = [0, sr];
    this.exitCell = [CW - 1, er];
    // The way out is open on the right; the way back, on the left, stays open until the money is picked up.
    this.wallV[er * (CW + 1) + CW] = 0;
    this.wallV[sr * (CW + 1)] = 0;
    this.makePits();
    this.makeTrampolines(r);
    this.placeMoney(r);
    this.placeBall(r);
    this.buildRects();
    const [sx, sy] = this.centre(0, sr);
    this.hx = sx;
    this.hy = sy;
    this.cam.x = this.clampX(this.hx - VIEW_W / 2);
    this.cam.y = this.clampY(this.hy - VIEW_H / 2);
    this.setBanner("Use the d-pad to find the way out. The way back stays open until you pick something up.");
  }

  private centre(cx: number, cy: number): [number, number] {
    return [PAD + cx * CS + CS / 2, PAD + cy * CS + CS / 2 + 4];
  }

  /** Whether a passage is open between two neighbouring cells. */
  private open(cx: number, cy: number, dx: number, dy: number): boolean {
    const nx = cx + dx;
    const ny = cy + dy;
    if (nx < 0 || ny < 0 || nx >= this.CW || ny >= this.CH) return false;
    if (dx === 1) return !this.wallV[cy * (this.CW + 1) + cx + 1];
    if (dx === -1) return !this.wallV[cy * (this.CW + 1) + cx];
    if (dy === 1) return !this.wallH[(cy + 1) * this.CW + cx];
    return !this.wallH[cy * this.CW + cx];
  }

  private exits(cx: number, cy: number): [number, number][] {
    const out: [number, number][] = [];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][]) if (this.open(cx, cy, dx, dy)) out.push([cx + dx, cy + dy]);
    return out;
  }

  private generate(r: () => number) {
    const { CW, CH } = this;
    const seen = new Uint8Array(CW * CH);
    const stack: [number, number][] = [[0, 0]];
    seen[0] = 1;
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
      const [dx, dy] = opts[Math.floor(r() * opts.length)];
      const nx = cx + dx;
      const ny = cy + dy;
      seen[ny * CW + nx] = 1;
      if (dx === 1) this.wallV[cy * (CW + 1) + cx + 1] = 0;
      else if (dx === -1) this.wallV[cy * (CW + 1) + cx] = 0;
      else if (dy === 1) this.wallH[(cy + 1) * CW + cx] = 0;
      else this.wallH[cy * CW + cx] = 0;
      stack.push([nx, ny]);
    }
  }

  /** Where a corridor would end, there is a pit instead (except at the start and the way out). */
  private makePits() {
    for (let cy = 0; cy < this.CH; cy++) {
      for (let cx = 0; cx < this.CW; cx++) {
        const isExit = cx === this.exitCell[0] && cy === this.exitCell[1];
        const isStart = cx === this.startCell[0] && cy === this.startCell[1];
        if (isExit || isStart) continue;
        if (this.exits(cx, cy).length === 1) this.pit[cy * this.CW + cx] = 1;
      }
    }
  }

  private dist(from: [number, number]): Int16Array {
    const d = new Int16Array(this.CW * this.CH).fill(-1);
    const q: [number, number][] = [from];
    d[from[1] * this.CW + from[0]] = 0;
    for (let i = 0; i < q.length; i++) {
      const [x, y] = q[i];
      for (const [nx, ny] of this.exits(x, y)) {
        if (d[ny * this.CW + nx] >= 0) continue;
        d[ny * this.CW + nx] = d[y * this.CW + x] + 1;
        q.push([nx, ny]);
      }
    }
    return d;
  }

  private makeTrampolines(r: () => number) {
    const placed: [number, number][] = [];
    for (let tries = 0; tries < 400 && placed.length < 7; tries++) {
      const ax = Math.floor(r() * this.CW);
      const ay = Math.floor(r() * this.CH);
      const k = ay * this.CW + ax;
      if (this.pit[k] || this.tramp[k]) continue;
      if (Math.hypot(ax - this.startCell[0], ay - this.startCell[1]) < 4) continue;
      if (placed.some(([x, y]) => Math.hypot(x - ax, y - ay) < 5)) continue;
      const d = this.dist([ax, ay]);
      let ok = false;
      for (let dy = -2; dy <= 2 && !ok; dy++) {
        for (let dx = -2; dx <= 2 && !ok; dx++) {
          const bx = ax + dx;
          const by = ay + dy;
          if ((dx === 0 && dy === 0) || bx < 0 || by < 0 || bx >= this.CW || by >= this.CH || Math.hypot(dx, dy) > 2.4) continue;
          if (!this.pit[by * this.CW + bx] && d[by * this.CW + bx] >= 10) ok = true;
        }
      }
      if (!ok) continue;
      this.tramp[k] = 1;
      placed.push([ax, ay]);
    }
  }

  private placeMoney(r: () => number) {
    const d = this.dist(this.startCell);
    let max = 0;
    for (const v of d) max = Math.max(max, v);
    const spots: [number, number][] = [];
    for (let cy = 0; cy < this.CH; cy++) {
      for (let cx = 0; cx < this.CW; cx++) {
        const k = cy * this.CW + cx;
        if (this.pit[k] || d[k] < max * 0.35 || (cx === this.exitCell[0] && cy === this.exitCell[1])) continue;
        spots.push([cx, cy]);
      }
    }
    const [cx, cy] = spots[Math.floor(r() * spots.length)] ?? this.exitCell;
    const [x, y] = this.centre(cx, cy);
    this.money = { x, y };
  }

  private placeBall(r: () => number) {
    const d = this.dist(this.startCell);
    const spots: [number, number][] = [];
    for (let cy = 0; cy < this.CH; cy++) for (let cx = 0; cx < this.CW; cx++) if (!this.pit[cy * this.CW + cx] && d[cy * this.CW + cx] >= 16) spots.push([cx, cy]);
    const [cx, cy] = spots[Math.floor(r() * spots.length)] ?? [this.CW - 3, 2];
    const [x, y] = this.centre(cx, cy);
    this.ball.x = this.ball.tx = x;
    this.ball.y = this.ball.ty = y;
    this.ball.pc = cy * this.CW + cx;
  }

  /** The walls as rectangles, for bumping into. Horizontal walls include their front face. */
  private buildRects() {
    const { CW, CH } = this;
    const out: Rect[] = [];
    for (let cy = 0; cy <= CH; cy++) {
      for (let cx = 0; cx < CW; cx++) {
        if (!this.wallH[cy * CW + cx]) continue;
        const y = PAD + cy * CS;
        out.push({ x: PAD + cx * CS - WT / 2, y: y - WT / 2, w: CS + WT, h: WT + RISE });
      }
    }
    for (let cy = 0; cy < CH; cy++) {
      for (let cx = 0; cx <= CW; cx++) {
        if (!this.wallV[cy * (CW + 1) + cx]) continue;
        const x = PAD + cx * CS;
        out.push({ x: x - WT / 2, y: PAD + cy * CS - WT / 2, w: WT, h: CS + WT });
      }
    }
    this.rects = out;
  }

  // ---- Playing ----

  setBanner(text: string) {
    this.banner = text;
    this.bannerT = 4.5;
  }

  hud(): MazeHud {
    const near = Math.hypot(this.ball.x - this.hx, this.ball.y - this.hy) < 90;
    return { banner: this.bannerT > 0 ? this.banner : "", aim: this.aim, dead: this.dead, cleared: this.cleared, holding: this.holding, near, left: this.left };
  }

  private hits(x: number, y: number, rad: number): boolean {
    const l = x - rad;
    const rr = x + rad;
    const t = y - 2;
    const b = y + 1;
    for (const w of this.rects) {
      if (rr > w.x && l < w.x + w.w && b > w.y && t < w.y + w.h) return true;
    }
    return false;
  }

  /** Whether the feet at this spot are in a wall (the hero cannot stand there). Past the right edge is open ground. */
  private solid(x: number, y: number): boolean {
    const sy = PAD + this.startCell[1] * CS;
    const inDoor = this.entranceOpen && y > sy + 3 && y < sy + CS + 3;
    if (x - HERO_R < PAD - WT / 2 - (inDoor ? 40 : 0)) return true;
    if (y < PAD || y > this.worldH) return true;
    return this.hits(x, y, HERO_R);
  }

  /** Tapping the picture only matters while aiming off a trampoline: it says where to land. Walking is for the d-pad. */
  tap(wx: number, wy: number) {
    if (this.paused || this.dead || this.cleared || this.jump || !this.aim) return;
    const dx = wx - this.hx;
    const dy = wy - this.hy;
    const d = Math.hypot(dx, dy);
    if (d < 8) {
      this.aim = false;
      return;
    }
    const k = Math.min(1, JUMP_RANGE / d);
    this.jump = { sx: this.hx, sy: this.hy, ex: this.hx + dx * k, ey: this.hy + dy * k, t: 0 };
    this.aim = false;
  }

  setDir(x: number, y: number) {
    this.dir.x = x;
    this.dir.y = y;
    if ((x || y) && this.aim) this.aim = false;
  }

  private die(how: "pit" | "ball" | "spikes") {
    if (this.dead) return;
    this.dead = how;
    this.deadT = 0;
    this.dir.x = this.dir.y = 0;
  }

  private cellAt(x: number, y: number): [number, number] {
    return [Math.max(0, Math.min(this.CW - 1, Math.floor((x - PAD) / CS))), Math.max(0, Math.min(this.CH - 1, Math.floor((y - PAD - 4) / CS)))];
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
        const [cx, cy] = this.cellAt(this.hx, this.hy);
        const [ccx, ccy] = this.centre(cx, cy);
        if (this.hx > this.worldW - PAD) {
          // out over the right edge: only the real way out counts
          if (!this.open(this.CW - 1, cy, 1, 0) || cy !== this.exitCell[1]) this.die("spikes");
        } else if (this.solid(this.hx, this.hy)) this.die("spikes");
        else if (this.pit[cy * this.CW + cx] && Math.hypot(this.hx - ccx, this.hy - ccy) < 10) this.die("pit");
        else this.onTramp = !!this.tramp[cy * this.CW + cx];
      }
    } else this.walk(dt);

    if (this.money && !this.holding && Math.hypot(this.money.x - this.hx, this.money.y - this.hy) < 11) {
      this.holding = true;
      this.justPicked = true;
      this.money = null;
      this.plug();
      this.setBanner("200 Yoxa coins! The ball rolls faster now, and a great ball of money has rolled into the entrance behind you. There is no way back.");
    }

    this.rollBall(dt);
    if (!this.jump && Math.hypot(this.ball.x - this.hx, this.ball.y - this.hy) < 12) this.die("ball");

    if (this.plugT >= 0 && this.plugT < 1.4) this.plugT += dt;
    if (this.hx < PAD - WT / 2 - 14) {
      this.left = true;
      return;
    }
    if (this.hx > this.worldW - PAD + 6) {
      this.cleared = true;
      return;
    }
    const tx = this.clampX(this.hx - VIEW_W / 2);
    const ty = this.clampY(this.hy - VIEW_H / 2);
    this.cam.x += (tx - this.cam.x) * Math.min(1, dt * 6);
    this.cam.y += (ty - this.cam.y) * Math.min(1, dt * 6);
  }

  private clampX = (v: number) => Math.max(0, Math.min(this.worldW - VIEW_W, v));
  private clampY = (v: number) => Math.max(0, Math.min(this.worldH - VIEW_H, v));

  private walk(dt: number) {
    const mx = this.dir.x;
    const my = this.dir.y;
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
    const [cx, cy] = this.cellAt(this.hx, this.hy);
    const [ccx, ccy] = this.centre(cx, cy);
    const k = cy * this.CW + cx;
    const near = Math.hypot(this.hx - ccx, this.hy - ccy) < 7;
    if (this.pit[k] && near) this.die("pit");
    else if (this.tramp[k]) {
      if (near && !this.onTramp) {
        this.onTramp = true;
        this.aim = true;
        this.dir.x = this.dir.y = 0;
        this.setBanner("A trampoline! Tap where you want to land. The walls have spikes on top: keep off them.");
      }
    } else this.onTramp = false;
  }

  /** A great ball of money plugs the entrance: the way back is shut. */
  private plug() {
    if (!this.entranceOpen) return;
    this.entranceOpen = false;
    this.wallV[this.startCell[1] * (this.CW + 1)] = 1;
    this.buildRects();
    this.plugT = 0;
    this.floorLayer = null;
    this.wallLayer = null;
  }

  /** The ball rolls along the corridors from cell to cell, turning at random, never back unless it must. */
  private rollBall(dt: number) {
    const b = this.ball;
    let left = (this.holding ? 52 : 34) * dt;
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
      const cx = Math.round((b.x - PAD - CS / 2) / CS);
      const cy = Math.round((b.y - 4 - PAD - CS / 2) / CS);
      const here = cy * this.CW + cx;
      const opts = this.exits(cx, cy).filter(([x, y]) => !this.pit[y * this.CW + x]);
      const fresh = opts.filter(([x, y]) => y * this.CW + x !== b.pc);
      const from = fresh.length ? fresh : opts;
      if (!from.length) return;
      const [nx, ny] = from[Math.floor(hash(Math.floor(this.clock * 7), here * 13 + 5, 5) * from.length) % from.length];
      b.pc = here;
      [b.tx, b.ty] = this.centre(nx, ny);
    }
  }

  // ---- Drawing ----

  private buildLayers() {
    const th = this.theme;
    const W = Math.ceil(this.worldW);
    const H = Math.ceil(this.worldH) + 4;
    const fl = document.createElement("canvas");
    fl.width = W;
    fl.height = H;
    const wl = document.createElement("canvas");
    wl.width = W;
    wl.height = H;
    const g = fl.getContext("2d") as CanvasRenderingContext2D;
    const w = wl.getContext("2d") as CanvasRenderingContext2D;
    g.imageSmoothingEnabled = false;
    // The ground: layered noise for broad patches, fine grain on top, then pebbles, twigs, tufts and a lot of leaf litter.
    for (let y = 0; y < H; y += 2) {
      for (let x = 0; x < W; x += 2) {
        const n = vnoise(x / 46, y / 46, 3) * 0.45 + vnoise(x / 13, y / 13, 8) * 0.3 + hash(x, y, 7) * 0.25;
        g.fillStyle = th.dirt[Math.min(th.dirt.length - 1, Math.floor(n * th.dirt.length))];
        g.fillRect(x, y, 2, 2);
      }
    }
    // Darker, damp patches and lighter dry ones.
    for (let i = 0; i < 90; i++) {
      const x = hash(i, 1, 51) * W;
      const y = hash(i, 2, 51) * H;
      const r = 8 + hash(i, 3, 51) * 22;
      g.fillStyle = i % 3 === 0 ? "rgba(255,240,200,0.045)" : "rgba(10,6,2,0.09)";
      g.beginPath();
      g.ellipse(x, y, r, r * 0.6, hash(i, 4, 51) * 3, 0, Math.PI * 2);
      g.fill();
    }
    // Pebbles, each with a little shadow and a lit edge.
    for (let i = 0; i < 700; i++) {
      const x = hash(i, 5, 52) * W;
      const y = hash(i, 6, 52) * H;
      const rr = 1 + hash(i, 7, 52) * 1.8;
      g.fillStyle = "rgba(0,0,0,0.28)";
      g.beginPath();
      g.ellipse(x + 0.8, y + 1, rr + 0.4, rr * 0.7, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = hash(i, 8, 52) < 0.5 ? "#8a8272" : "#6c6658";
      g.beginPath();
      g.ellipse(x, y, rr, rr * 0.75, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "rgba(255,255,255,0.25)";
      g.fillRect(Math.round(x - rr * 0.4), Math.round(y - rr * 0.5), 1, 1);
    }
    // Twigs and cracks in the dirt.
    g.lineWidth = 1;
    for (let i = 0; i < 260; i++) {
      const x = hash(i, 9, 53) * W;
      const y = hash(i, 10, 53) * H;
      const len = 3 + hash(i, 11, 53) * 7;
      const a2 = hash(i, 12, 53) * Math.PI;
      g.strokeStyle = i % 4 === 0 ? "rgba(20,12,4,0.45)" : "rgba(70,48,24,0.8)";
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a2) * len, y + Math.sin(a2) * len);
      if (i % 3 === 0) g.lineTo(x + Math.cos(a2) * len + 2, y + Math.sin(a2) * len - 2);
      g.stroke();
    }
    // Tufts of dry grass and moss here and there.
    for (let i = 0; i < 230; i++) {
      const x = hash(i, 13, 54) * W;
      const y = hash(i, 14, 54) * H;
      for (let k = 0; k < 4; k++) {
        g.fillStyle = k % 2 ? "#6e7a3a" : "#8a8a48";
        g.fillRect(Math.round(x + k - 2), Math.round(y - 2 - (k % 2) - hash(i, k, 55) * 2), 1, 3 + (k % 2));
      }
    }
    // One leaf: a small pointed oval with a vein, turned any way, in an autumn colour.
    const leaf = (x: number, y: number, k: number, sz = 1) => {
      const ang = hash(x, y, k) * Math.PI * 2;
      const col = th.leaf[Math.floor(hash(x, y, k + 3) * th.leaf.length)];
      const len = (3.2 + hash(x, y, k + 5) * 2.2) * sz;
      g.save();
      g.translate(x, y);
      g.rotate(ang);
      g.fillStyle = "rgba(0,0,0,0.28)";
      g.beginPath();
      g.ellipse(0.8, 1.1, len, len * 0.46, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(-len, 0);
      g.quadraticCurveTo(0, -len * 0.62, len, 0);
      g.quadraticCurveTo(0, len * 0.62, -len, 0);
      g.fill();
      g.strokeStyle = "rgba(40,24,6,0.55)";
      g.beginPath();
      g.moveTo(-len, 0);
      g.lineTo(len * 0.8, 0);
      g.stroke();
      g.restore();
    };
    // A drift of leaves: heaped thick in the middle and thinning out at the edges. A pit is covered with one.
    const drift = (x: number, y: number, r: number, n: number, seed: number) => {
      for (let i = 0; i < n; i++) {
        const a2 = hash(seed, i, 61) * Math.PI * 2;
        const d = Math.sqrt(hash(seed, i, 62)) * r;
        leaf(x + Math.cos(a2) * d, y + Math.sin(a2) * d * 0.85, seed * 7 + i);
      }
    };
    // Loose leaves everywhere, more of them along the walls where they pile up.
    for (let i = 0; i < Math.floor((W * H) / 220); i++) leaf(hash(i, 15, 56) * W, hash(i, 16, 56) * H, i);
    for (let cy = 0; cy < this.CH; cy++) {
      for (let cx = 0; cx < this.CW; cx++) {
        const k = cy * this.CW + cx;
        const x0 = PAD + cx * CS;
        const y0 = PAD + cy * CS;
        if (this.pit[k]) {
          // The pit is covered with a drift just like any other. Nothing else shows.
          drift(x0 + CS / 2 + (hash(cx, cy, 71) - 0.5) * 4, y0 + CS / 2 + 4 + (hash(cx, cy, 72) - 0.5) * 4, 13, 34, k);
        } else if (hash(cx, cy, 73) < 0.42) {
          // Plenty of ordinary drifts, of the same size, in the middle of corridors too.
          drift(x0 + CS / 2 + (hash(cx, cy, 74) - 0.5) * 12, y0 + CS / 2 + 4 + (hash(cx, cy, 75) - 0.5) * 8, 10 + hash(cx, cy, 76) * 5, 24 + Math.floor(hash(cx, cy, 77) * 12), k + 900);
        }
        if (this.tramp[k]) this.drawTramp(g, x0 + CS / 2, y0 + CS / 2 + 4);
      }
    }
    // Walls: slim stone slabs with iron spikes along the top, running both across and up and down.
    const slab = (x: number, y: number, ww: number, hh: number) => {
      w.fillStyle = th.wallTop;
      w.fillRect(x, y, ww, hh);
      for (let i = 0; i < ww * hh * 0.06; i++) {
        w.fillStyle = hash(x + i, y, 91) < 0.5 ? th.wallFace : th.wallTop;
        w.fillRect(Math.round(x + hash(x, i, 92) * (ww - 2)), Math.round(y + hash(y, i, 93) * (hh - 1)), 2, 1);
      }
      w.fillStyle = "rgba(255,255,255,0.14)";
      w.fillRect(x, y, ww, 1);
    };
    const spike = (x: number, y: number) => {
      // a small iron spike seen from the front and above: a pointed triangle with a lit edge
      w.fillStyle = "#6a6e78";
      w.beginPath();
      w.moveTo(x - 2.2, y + 2);
      w.lineTo(x, y - 5);
      w.lineTo(x + 2.2, y + 2);
      w.fill();
      w.fillStyle = "#d4d8e0";
      w.beginPath();
      w.moveTo(x - 2.2, y + 2);
      w.lineTo(x, y - 5);
      w.lineTo(x - 0.2, y + 2);
      w.fill();
    };
    for (let cy = 0; cy <= this.CH; cy++) {
      for (let cx = 0; cx < this.CW; cx++) {
        if (!this.wallH[cy * this.CW + cx]) continue;
        const x = PAD + cx * CS - WT / 2;
        const y = PAD + cy * CS - WT / 2;
        slab(x, y, CS + WT, WT);
        w.fillStyle = th.wallFace;
        w.fillRect(x, y + WT, CS + WT, RISE);
        w.fillStyle = th.wallDark;
        w.fillRect(x, y + WT + RISE - 2, CS + WT, 2);
        for (let sx = x + 3; sx < x + CS + WT - 1; sx += 5) spike(sx, y + 3);
      }
    }
    for (let cy = 0; cy < this.CH; cy++) {
      for (let cx = 0; cx <= this.CW; cx++) {
        if (!this.wallV[cy * (this.CW + 1) + cx]) continue;
        const x = PAD + cx * CS - WT / 2;
        const y = PAD + cy * CS - WT / 2;
        slab(x, y, WT, CS + WT);
        w.fillStyle = th.wallDark;
        w.fillRect(x, y, 1, CS + WT);
        // The spikes run up and down the slab, each a little lower than the one before in the picture.
        for (let sy = y + 5; sy < y + CS + WT; sy += 6) spike(x + WT / 2, sy);
      }
    }
    this.floorLayer = fl;
    this.wallLayer = wl;
  }

  /** An above-ground trampoline: a round frame on little legs, a taut mat with a lit edge, and springs around the rim. */
  private drawTramp(g: CanvasRenderingContext2D, cx: number, cy: number) {
    const lift = 5;
    // Shadow on the ground.
    g.fillStyle = "rgba(0,0,0,0.32)";
    g.beginPath();
    g.ellipse(cx + 1, cy + 5, 12, 5.5, 0, 0, Math.PI * 2);
    g.fill();
    // Legs.
    g.strokeStyle = "#3a3a44";
    g.lineWidth = 2;
    for (const lx of [-9, -3, 3, 9]) {
      g.beginPath();
      g.moveTo(cx + lx, cy - lift + 2);
      g.lineTo(cx + lx * 1.05, cy + 4);
      g.stroke();
    }
    // The frame (a red ring), the mat inside it.
    g.fillStyle = "#b02a2a";
    g.beginPath();
    g.ellipse(cx, cy - lift, 12, 6.8, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#1c2a58";
    g.beginPath();
    g.ellipse(cx, cy - lift, 10, 5.4, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#2c4a96";
    g.beginPath();
    g.ellipse(cx, cy - lift - 0.6, 8.8, 4.4, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.22)";
    g.beginPath();
    g.ellipse(cx - 2, cy - lift - 1.6, 4, 1.4, -0.2, 0, Math.PI * 2);
    g.fill();
    // Springs round the rim.
    g.strokeStyle = "#c8ccd4";
    g.lineWidth = 1;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const rx = cx + Math.cos(a) * 10.4;
      const ry = cy - lift + Math.sin(a) * 5.8;
      g.beginPath();
      g.moveTo(rx, ry);
      g.lineTo(cx + Math.cos(a) * 8.2, cy - lift + Math.sin(a) * 4.5);
      g.stroke();
    }
    // The red frame's lit top edge.
    g.strokeStyle = "rgba(255,170,150,0.55)";
    g.beginPath();
    g.ellipse(cx, cy - lift, 12, 6.8, 0, Math.PI * 1.05, Math.PI * 1.95);
    g.stroke();
  }

  private getVignette(): HTMLCanvasElement {
    if (this.vignette) return this.vignette;
    const v = document.createElement("canvas");
    v.width = VIEW_W;
    v.height = VIEW_H;
    const g = v.getContext("2d") as CanvasRenderingContext2D;
    const grad = g.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.35, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.62);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(5,3,2,0.55)");
    g.fillStyle = grad;
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    this.vignette = v;
    return v;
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
    // The way out on the right: a soft light in the opening.
    const [ex, ey] = this.exitCell;
    const [ox, oy] = this.centre(ex, ey);
    const pulse = 0.5 + Math.sin(this.clock * 4) * 0.3;
    g.fillStyle = `rgba(255,230,140,${0.2 + pulse * 0.3})`;
    g.fillRect(ox + CS / 2 - 4, oy - 14, CS, 26);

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
        if (this.jump) {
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
    ents.push({ y: this.ball.y, draw: () => this.drawBall(g, undefined) });
    if (this.plugT >= 0) {
      // The great ball rolls in from the left and settles in the entrance.
      const k = Math.min(1, this.plugT / 1.2);
      const py = PAD + this.startCell[1] * CS + CS / 2 + 4;
      const px = -30 + (PAD + 2 + 30) * (1 - (1 - k) * (1 - k));
      ents.push({ y: py + 4, draw: () => this.drawBall(g, { x: px, y: py + 8, roll: px * 1.2, R: 13 }) });
    }
    ents.sort((a, b) => a.y - b.y);
    // The walls in strips from the top down; whoever stands further down is drawn after the strips above, so he is in front.
    const STRIP = 6;
    const y0 = Math.max(0, Math.floor(cy / STRIP) * STRIP);
    let ei = 0;
    while (ei < ents.length && ents[ei].y < y0) ents[ei++].draw();
    for (let y = y0; y < cy + VIEW_H + STRIP; y += STRIP) {
      if (y < wl.height) g.drawImage(wl, cx, y, VIEW_W, Math.min(STRIP, wl.height - y), cx, y, VIEW_W, Math.min(STRIP, wl.height - y));
      while (ei < ents.length && ents[ei].y < y + STRIP) ents[ei++].draw();
    }
    while (ei < ents.length) ents[ei++].draw();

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
    g.drawImage(this.getVignette(), 0, 0);
  }

  /** The 200 Yoxa coins: a small sack tied at the neck, with coins that have spilled out beside it. */
  private drawCoins(g: CanvasRenderingContext2D, x: number, y: number) {
    const glint = Math.sin(this.clock * 5) > 0.7;
    const coin = (cx: number, cy: number, flat = 1) => {
      g.fillStyle = "#8a6414";
      g.beginPath();
      g.ellipse(cx, cy + 1, 3.6, 2 * flat, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#f0c040";
      g.beginPath();
      g.ellipse(cx, cy, 3.6, 2 * flat, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#ffe890";
      g.fillRect(Math.round(cx) - 2, Math.round(cy) - 1, 2, 1);
    };
    // Shadow.
    g.fillStyle = "rgba(0,0,0,0.32)";
    g.beginPath();
    g.ellipse(x + 3, y + 2, 14, 4.5, 0, 0, Math.PI * 2);
    g.fill();
    // Spilled coins, some flat, some stacked, one standing on its edge.
    coin(x + 9, y - 0.5);
    coin(x + 14, y + 1);
    coin(x + 11, y + 2);
    coin(x + 11, y + 0.2);
    coin(x + 16, y - 1.5);
    coin(x + 6, y + 3);
    g.fillStyle = "#c89a20";
    g.fillRect(Math.round(x + 17), Math.round(y - 5), 2, 6);
    g.fillStyle = "#ffe890";
    g.fillRect(Math.round(x + 17), Math.round(y - 5), 1, 6);
    // The sack: a round brown bag, fat at the bottom, tied at the neck with a cord.
    g.fillStyle = "#6a4a28";
    g.beginPath();
    g.moveTo(x - 3, y - 12);
    g.quadraticCurveTo(x - 10, y - 4, x - 7, y + 2);
    g.quadraticCurveTo(x - 1, y + 5, x + 5, y + 2);
    g.quadraticCurveTo(x + 8, y - 4, x + 1, y - 12);
    g.closePath();
    g.fill();
    g.fillStyle = "#8a6638";
    g.beginPath();
    g.moveTo(x - 3, y - 11);
    g.quadraticCurveTo(x - 8, y - 4, x - 6, y + 1);
    g.quadraticCurveTo(x - 4, y - 5, x - 1, y - 11);
    g.fill();
    // The mouth, ruffled, and the cord.
    g.fillStyle = "#7a5830";
    g.fillRect(Math.round(x - 5), Math.round(y - 15), 9, 4);
    g.fillStyle = "#4a3018";
    g.fillRect(Math.round(x - 4), Math.round(y - 15), 1, 3);
    g.fillRect(Math.round(x - 1), Math.round(y - 15), 1, 3);
    g.fillRect(Math.round(x + 2), Math.round(y - 15), 1, 3);
    g.fillStyle = "#d8c07a";
    g.fillRect(Math.round(x - 4), Math.round(y - 11), 7, 1);
    // A sign painted on the sack.
    g.fillStyle = "#e8c860";
    g.fillRect(Math.round(x - 3), Math.round(y - 6), 4, 1);
    g.fillRect(Math.round(x - 3), Math.round(y - 3), 4, 1);
    g.fillRect(Math.round(x - 3), Math.round(y - 5), 1, 2);
    g.fillRect(Math.round(x), Math.round(y - 5), 1, 2);
    // A coin peeping from the mouth.
    coin(x - 1, y - 16, 0.8);
    if (glint) {
      g.fillStyle = "#fff";
      g.fillRect(Math.round(x + 12), Math.round(y - 8), 1, 4);
      g.fillRect(Math.round(x + 10.5), Math.round(y - 6.5), 4, 1);
    }
  }

  private drawBall(g: CanvasRenderingContext2D, at?: { x: number; y: number; roll: number; R: number }) {
    const { x, y, roll } = at ?? this.ball;
    const R = at?.R ?? 9;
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
    // A gold coin with a bitcoin sign set in the ball, turning and gyrating as it rolls.
    if (kind === "money") {
      const spin = Math.cos(roll / 7);
      const tilt = Math.sin(roll / 11) * 0.35;
      g.save();
      g.translate(bx, by + 0.5);
      g.rotate(tilt);
      g.scale(Math.max(0.18, Math.abs(spin)), 1);
      const back = spin < 0;
      g.fillStyle = "#6a4a08";
      g.beginPath();
      g.arc(0, 0, R * 0.74, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = back ? "#d8a028" : "#f6cc48";
      g.beginPath();
      g.arc(0, 0, R * 0.66, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "#a87818";
      g.lineWidth = 0.8;
      g.beginPath();
      g.arc(0, 0, R * 0.54, 0, Math.PI * 2);
      g.stroke();
      // the sign: a B with two strokes through it, top and bottom
      const s2 = R / 9;
      g.strokeStyle = "#6a4a08";
      g.lineWidth = Math.max(1, 1.5 * s2);
      g.lineJoin = "round";
      if (back) g.scale(-1, 1);
      g.beginPath();
      g.moveTo(-2.4 * s2, -4 * s2);
      g.lineTo(-2.4 * s2, 4 * s2);
      g.moveTo(-2.4 * s2, -4 * s2);
      g.lineTo(1.4 * s2, -4 * s2);
      g.quadraticCurveTo(4 * s2, -3.8 * s2, 3.6 * s2, -1.8 * s2);
      g.quadraticCurveTo(3.2 * s2, -0.2 * s2, 1.2 * s2, -0.2 * s2);
      g.lineTo(-2.4 * s2, -0.2 * s2);
      g.moveTo(1.2 * s2, -0.2 * s2);
      g.quadraticCurveTo(4.6 * s2, 0, 4.2 * s2, 2.2 * s2);
      g.quadraticCurveTo(3.8 * s2, 4 * s2, 1.2 * s2, 4 * s2);
      g.lineTo(-2.4 * s2, 4 * s2);
      g.moveTo(-0.6 * s2, -5.8 * s2);
      g.lineTo(-0.6 * s2, -4 * s2);
      g.moveTo(1.4 * s2, -5.8 * s2);
      g.lineTo(1.4 * s2, -4 * s2);
      g.moveTo(-0.6 * s2, 4 * s2);
      g.lineTo(-0.6 * s2, 5.8 * s2);
      g.moveTo(1.4 * s2, 4 * s2);
      g.lineTo(1.4 * s2, 5.8 * s2);
      g.stroke();
      g.restore();
    }
    g.restore();
    g.strokeStyle = "rgba(0,0,0,0.5)";
    g.lineWidth = 1;
    g.beginPath();
    g.arc(bx, by, R, 0, Math.PI * 2);
    g.stroke();
  }
}
