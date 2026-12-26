/**
 * The zipline ride home: a painted side view at 480x270, about 30 seconds long. The hero hangs from a grip and slides over
 * the Armillaria, the five mazes, the Bear Hills, the canyon and the ghost town to WebTree's shop. The sky follows the time of
 * day on the device. The distraction he carries goes along and has its own antics; with nothing carried a little bird flies beside him.
 */
import type { DistractionId } from "../distractions";
import { LOOKS, drawPersonRaw, hash } from "./art";
import { airborne, drawPickup } from "./maze-art";
import type { TimeOfDay } from "./scene";

export const ZW = 480;
export const ZH = 270;
/** Seconds of sliding, then of landing and a moment to enjoy it. */
export const RIDE_S = 27;
export const TOTAL_S = 31;
/** Length of the whole route in pixels, and where the line ends (the post behind WebTree's shop). */
const LEN = 4200;
const END_X = LEN - 150;

type G = CanvasRenderingContext2D;

const box = (g: G, col: string, x: number, y: number, w: number, h: number) => {
  g.fillStyle = col;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};
const ell = (g: G, x: number, y: number, rx: number, ry: number, col: string) => {
  g.fillStyle = col;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
};

interface Sky {
  top: string;
  mid: string;
  low: string;
  far: string;
  hill: string;
  tree: string;
  stars: number;
  veil: string;
  lamps: number;
  body: { x: number; y: number; col: string; r: number } | null;
}
const SKIES: Record<TimeOfDay, Sky> = {
  night: { top: "#070b22", mid: "#14204a", low: "#2a3a6a", far: "#1c2a52", hill: "#142040", tree: "#0b1630", stars: 1, veil: "rgba(10,14,40,0.22)", lamps: 1, body: { x: 360, y: 48, col: "#e8ecff", r: 15 } },
  dawn: { top: "#4a5a9a", mid: "#e89a9a", low: "#ffd6a0", far: "#8a7aa8", hill: "#5c5a86", tree: "#34385e", stars: 0.15, veil: "rgba(255,170,140,0.08)", lamps: 0.5, body: { x: 130, y: 196, col: "#fff0b0", r: 20 } },
  midday: { top: "#4aa4e6", mid: "#8fd0f4", low: "#d8f0fa", far: "#8fb0cc", hill: "#5f9a5a", tree: "#2d6a3a", stars: 0, veil: "rgba(255,246,210,0.04)", lamps: 0, body: { x: 380, y: 40, col: "#fff6c0", r: 17 } },
  dusk: { top: "#2a1a4e", mid: "#a8486a", low: "#f2a050", far: "#6a3a68", hill: "#4a2c52", tree: "#241634", stars: 0.5, veil: "rgba(220,100,60,0.12)", lamps: 0.8, body: { x: 90, y: 188, col: "#ffcf70", r: 22 } },
};

/** The line in the sky: height at world x (sloping down, with a sag). */
function lineY(x: number): number {
  const t = x / END_X;
  return 36 + 112 * t + Math.sin(t * Math.PI) * 14;
}
/** The ground in the middle distance. */
function groundY(x: number): number {
  return 228 + Math.sin(x * 0.011) * 5 + Math.sin(x * 0.037) * 2;
}

function ease(u: number): number {
  // Slow start, long even glide, gentle braking.
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  const a = 0.1;
  const b = 0.88;
  const k = 1 / (1 - (a + (1 - b)) / 2);
  if (u < a) return (k * u * u) / (2 * a);
  if (u < b) return (k * a) / 2 + k * (u - a);
  const w = 1 - u;
  return 1 - (k * w * w) / (2 * (1 - b));
}

function cvs(w: number, h: number): [HTMLCanvasElement, G] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d") as G;
  g.imageSmoothingEnabled = false;
  return [c, g];
}

function pineAt(g: G, x: number, y: number, s: number, c1: string, c2: string) {
  box(g, "#2a1a10", x - s * 0.8, y - s * 3, Math.max(1, s * 1.6), s * 3);
  for (let i = 0; i < 4; i++) {
    const w = s * (6 - i * 1.3);
    const top = y - s * (3 + i * 3.4);
    g.fillStyle = i % 2 ? c1 : c2;
    g.beginPath();
    g.moveTo(x, top - s * 5);
    g.lineTo(x + w, top + s * 1.5);
    g.lineTo(x - w, top + s * 1.5);
    g.closePath();
    g.fill();
  }
}

export class ZiplineScene {
  clock = 0;
  done = false;
  /** The player tapped to skip. */
  skipped = false;
  readonly tod: TimeOfDay;
  readonly carrying: DistractionId | null;
  private sky: Sky;
  private backdrop: HTMLCanvasElement | null = null;
  private far: HTMLCanvasElement | null = null;
  private mid: HTMLCanvasElement | null = null;
  private hero: HTMLCanvasElement | null = null;
  private hero2: HTMLCanvasElement | null = null;
  private coins: { x: number; y: number; vx: number; vy: number; t: number }[] = [];
  private nextCoin = 0;
  private sparks: { x: number; y: number; vx: number; vy: number; t: number; c: string }[] = [];

  constructor(tod: TimeOfDay, carrying: DistractionId | null) {
    this.tod = tod;
    this.carrying = carrying;
    this.sky = SKIES[tod];
  }

  skip() {
    this.skipped = true;
    this.done = true;
  }

  update(dt: number) {
    this.clock += dt;
    if (this.clock >= TOTAL_S) this.done = true;
    // Falling coins from the purse, sparks from the dopamine hero.
    const p = this.pos();
    if (this.carrying === "money" && this.clock < RIDE_S) {
      this.nextCoin -= dt;
      if (this.nextCoin <= 0) {
        this.nextCoin = 0.18 + hash(Math.floor(this.clock * 10), 3) * 0.25;
        this.coins.push({ x: p.sx - 20, y: p.hy + 14, vx: -20 - hash(this.coins.length, 9) * 30, vy: -20, t: 0 });
      }
    }
    if (this.carrying === "dopamine" && this.clock < RIDE_S) {
      const n = Math.floor(dt * 60 + hash(Math.floor(this.clock * 60), 5));
      for (let i = 0; i < Math.max(1, n); i++)
        this.sparks.push({ x: p.sx - 4 + hash(this.sparks.length, 1) * 8, y: p.hy + 12 + hash(this.sparks.length, 2) * 18, vx: -50 - hash(this.sparks.length, 4) * 40, vy: (hash(this.sparks.length, 6) - 0.5) * 40, t: 0, c: ["#ffe46a", "#7affc0", "#ff8ae0", "#8ad0ff"][this.sparks.length % 4] });
    }
    for (const c of this.coins) {
      c.t += dt;
      c.vy += 260 * dt;
      c.x += (c.vx - this.speedPx()) * dt * 0 + c.vx * dt;
      c.y += c.vy * dt;
    }
    this.coins = this.coins.filter((c) => c.t < 1.6 && c.y < ZH + 10);
    for (const s of this.sparks) {
      s.t += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
    this.sparks = this.sparks.filter((s) => s.t < 0.7).slice(-120);
  }

  private speedPx(): number {
    return 0;
  }

  /** Where the hero is: world x, screen x, grip height and the camera. */
  private pos() {
    const u = Math.min(1, this.clock / RIDE_S);
    const wx = END_X * ease(u);
    const cam = Math.max(0, Math.min(LEN - ZW, wx - 190));
    const sx = wx - cam;
    const gripY = lineY(wx);
    return { wx, cam, sx, gripY, hy: gripY + 6, u };
  }

  // ------------------------------------------------------------ painted layers (made once)

  private makeBackdrop(): HTMLCanvasElement {
    const [c, g] = cvs(ZW, ZH);
    const s = this.sky;
    const gr = g.createLinearGradient(0, 0, 0, ZH);
    gr.addColorStop(0, s.top);
    gr.addColorStop(0.5, s.mid);
    gr.addColorStop(1, s.low);
    g.fillStyle = gr;
    g.fillRect(0, 0, ZW, ZH);
    // Dithered bands between the sky colours so that it reads as painted pixels.
    for (let y = 0; y < ZH; y += 2)
      for (let x = (y / 2) % 2; x < ZW; x += 2) {
        if (hash(x, y) < 0.18) {
          g.fillStyle = "rgba(255,255,255,0.05)";
          g.fillRect(x, y, 1, 1);
        }
      }
    // Stars.
    for (let i = 0; i < 90; i++) {
      if (hash(i, 77) > s.stars) continue;
      const x = Math.floor(hash(i, 1) * ZW), y = Math.floor(hash(i, 2) * ZH * 0.55);
      g.fillStyle = `rgba(255,255,255,${0.4 + hash(i, 3) * 0.6})`;
      g.fillRect(x, y, hash(i, 4) > 0.9 ? 2 : 1, 1);
    }
    // Sun or moon with a halo.
    if (s.body) {
      const b = s.body;
      for (let k = 4; k > 0; k--) ell(g, b.x, b.y, b.r + k * 7, b.r + k * 7, `rgba(255,240,200,${0.05 * (5 - k)})`);
      ell(g, b.x, b.y, b.r, b.r, b.col);
      if (this.tod === "night") {
        for (const [dx, dy, r] of [[-5, -3, 3], [4, 4, 2.4], [2, -6, 1.8]]) ell(g, b.x + dx, b.y + dy, r, r, "rgba(150,160,200,0.45)");
      }
    }
    return c;
  }

  /** A wide strip of far mountains. */
  private makeFar(): HTMLCanvasElement {
    const W = 1400;
    const [c, g] = cvs(W, 150);
    for (let x = 0; x < W; x++) {
      const h = 60 + Math.sin(x * 0.011) * 30 + Math.sin(x * 0.029 + 1) * 16 + Math.sin(x * 0.083) * 5;
      g.fillStyle = this.sky.far;
      g.fillRect(x, 150 - h, 1, h);
      g.fillStyle = "rgba(255,255,255,0.1)";
      g.fillRect(x, 150 - h, 1, 1);
      if (h > 92) {
        g.fillStyle = "rgba(240,244,255,0.5)";
        g.fillRect(x, 150 - h, 1, Math.floor((h - 90) / 3));
      }
    }
    return c;
  }

  /** Rolling hills with a treeline in front of the far ones. */
  private makeMid(): HTMLCanvasElement {
    const W = 1800;
    const [c, g] = cvs(W, 130);
    for (let x = 0; x < W; x++) {
      const h = 46 + Math.sin(x * 0.017 + 2) * 18 + Math.sin(x * 0.051) * 8;
      g.fillStyle = this.sky.hill;
      g.fillRect(x, 130 - h, 1, h);
    }
    for (let i = 0; i < 70; i++) {
      const x = hash(i, 11) * W;
      const h = 46 + Math.sin(x * 0.017 + 2) * 18 + Math.sin(x * 0.051) * 8;
      pineAt(g, Math.round(x), 130 - h + 6, 1 + hash(i, 12) * 0.7, this.sky.tree, this.sky.hill);
    }
    return c;
  }

  // ------------------------------------------------------------ landmarks (world space, standing on the ground)

  private lamp(g: G, x: number, y: number, tt: number) {
    box(g, "#1a1a22", x, y - 22, 2, 22);
    box(g, "#2a2a34", x - 2, y - 26, 6, 4);
    const gl = this.sky.lamps;
    if (gl > 0) {
      const f = 0.8 + Math.sin(tt * 5 + x) * 0.1;
      ell(g, x + 1, y - 24, 14, 14, `rgba(255,200,110,${0.16 * gl * f})`);
      ell(g, x + 1, y - 24, 6, 6, `rgba(255,220,140,${0.4 * gl * f})`);
      box(g, "#ffe8a0", x - 1, y - 25, 4, 2);
    } else box(g, "#c8c0a0", x - 1, y - 25, 4, 2);
  }

  private window(g: G, x: number, y: number, w: number, h: number) {
    const l = this.sky.lamps;
    box(g, l > 0.3 ? "#ffd070" : "#3a4a5e", x, y, w, h);
    if (l > 0.3) {
      ell(g, x + w / 2, y + h / 2, w + 3, h + 3, `rgba(255,200,100,${0.12 * l})`);
      box(g, "#fff0b8", x, y, w, 1);
    } else box(g, "#8ab0c8", x, y, w, 1);
    box(g, "#2a1c14", x + Math.floor(w / 2), y, 1, h);
  }

  private fungus(g: G, x: number, y: number, tt: number) {
    ell(g, x, y - 10, 90, 38, "rgba(255,190,90,0.10)");
    ell(g, x, y - 10, 56, 24, "rgba(255,190,90,0.12)");
    // Stalk with a ring, painted in bands.
    for (let i = 0; i < 6; i++) box(g, ["#d8b470", "#e6c888", "#c8a060", "#d8b470", "#b88c50", "#caa466"][i], x - 14 + i * 5, y - 74, 5, 74);
    box(g, "#f4e0a0", x - 16, y - 50, 32, 4);
    box(g, "#a0763a", x - 16, y - 46, 32, 2);
    // Cap, rows of shaded pixels.
    for (let r = 0; r < 18; r++) {
      const w = Math.sqrt(1 - ((r - 18) / 18) ** 2) * 62;
      box(g, r < 4 ? "#f2c870" : r < 9 ? "#e0a850" : "#c08838", x - w, y - 120 + r * 2.2, w * 2, 3);
    }
    for (let i = 0; i < 26; i++) {
      const bx = x - 50 + hash(i, 5) * 100, by = y - 112 + hash(i, 6) * 30;
      if (Math.abs(bx - x) < 58 - (by - (y - 112)) * 0.5) box(g, i % 3 ? "#8a5a22" : "#fff0b0", bx, by, 3, 2);
    }
    // Glowing spores drifting up.
    for (let i = 0; i < 14; i++) {
      const k = (tt * 0.25 + hash(i, 2)) % 1;
      box(g, "#ffe8a0", x - 50 + hash(i, 3) * 100 + Math.sin(tt * 2 + i) * 5, y - 100 - k * 70, 1, 1);
    }
    // Small ones around.
    for (const [dx, s] of [[-44, 0.5], [40, 0.6], [62, 0.4], [-66, 0.4]] as const) {
      box(g, "#d8b470", x + dx - 2 * s * 4, y - 22 * s * 2, 4 * s * 2, 22 * s * 2);
      ell(g, x + dx, y - 22 * s * 2, 14 * s * 2, 8 * s * 2, "#d89c48");
    }
  }

  private post(g: G, x: number, y: number) {
    box(g, "#3a2616", x - 3, y - 70, 6, 70);
    box(g, "#5a3a22", x - 3, y - 70, 2, 70);
    box(g, "#2a1a10", x - 9, y - 72, 18, 4);
    box(g, "#c8a050", x - 1, y - 62, 2, 8);
  }

  private mazes(g: G, x0: number, y: number, tt: number) {
    // Five hedge enclosures with arches, each a little different and with a glow in its gate.
    const cols = ["#2f6a3a", "#2a5f40", "#36703a", "#2a5a36", "#2f6440"];
    for (let m = 0; m < 5; m++) {
      const x = x0 + m * 150;
      const c = cols[m];
      box(g, c, x, y - 40, 120, 40);
      for (let i = 0; i < 60; i++) box(g, hash(i + m * 60, 8) > 0.5 ? "#3e8648" : "#235030", x + hash(i, m) * 118, y - 40 + hash(i, m + 7) * 38, 3, 2);
      box(g, "#1a3a24", x, y - 42, 120, 3);
      for (let k = 0; k < 6; k++) box(g, c, x + k * 22, y - 48, 12, 8);
      // Arch gate with a light.
      box(g, "#14241a", x + 50, y - 26, 20, 26);
      ell(g, x + 60, y - 26, 10, 8, "#14241a");
      ell(g, x + 60, y - 14, 10 + Math.sin(tt * 3 + m) * 1.5, 12, "rgba(255,220,130,0.30)");
      box(g, ["#f0c040", "#ff5ab0", "#7affc0", "#b8bcc8", "#ff6a4a"][m], x + 58, y - 36, 4, 4);
    }
  }

  private hills(g: G, x0: number, y: number, tt: number) {
    for (let i = 0; i < 4; i++) {
      const x = x0 + i * 170;
      for (let k = 0; k < 120; k++) {
        const h = Math.sin((k / 120) * Math.PI) * (46 + (i % 2) * 14);
        box(g, ["#5a7a3a", "#6a8a40", "#50703a", "#628440"][i], x + k, y - h, 1, h);
        if (k % 5 === 0) box(g, "rgba(255,255,255,0.12)", x + k, y - h, 1, 1);
      }
      for (let j = 0; j < 3; j++) pineAt(g, x + 20 + j * 34, y - 22 - (j % 2) * 6, 0.8, "#1e4a2a", "#2a5a34");
    }
    // A bear cave and a small bear that waves.
    const bx = x0 + 410;
    ell(g, bx, y - 18, 22, 18, "#241810");
    ell(g, bx, y - 4, 24, 5, "#4a3a26");
    const wv = Math.sin(tt * 6) * 3;
    ell(g, bx + 40, y - 12, 9, 10, "#6a4a2c");
    ell(g, bx + 40, y - 24, 6, 6, "#7a5634");
    box(g, "#2a1a10", bx + 38, y - 25, 1, 2);
    box(g, "#2a1a10", bx + 42, y - 25, 1, 2);
    box(g, "#6a4a2c", bx + 46, y - 20 + wv, 3, 9);
  }

  private canyon(g: G, x0: number, y: number, tt: number) {
    for (let k = 0; k < 560; k++) {
      const wall = 70 + Math.sin(k * 0.02) * 28 + Math.sin(k * 0.09) * 8;
      const x = x0 + k;
      for (let j = 0; j < 6; j++) box(g, ["#b05a3a", "#c0683e", "#a44e34", "#cc7444", "#9a4a30", "#b85f3a"][j], x, y - wall + (j * wall) / 6, 1, wall / 6 + 1);
      if (k % 7 === 0) box(g, "rgba(255,230,190,0.18)", x, y - wall, 1, 2);
    }
    // The road, a river glint and a long snake on the plain.
    for (let k = 0; k < 560; k += 4) box(g, "#e4c68a", x0 + k, y - 2 + Math.sin(k * 0.05) * 1.5, 3, 3);
    const sx = x0 + 380 + Math.sin(tt) * 4;
    for (let i = 0; i < 12; i++) box(g, i % 2 ? "#3a8a3a" : "#c8c040", sx + i * 4, y - 6 + Math.sin(i * 0.9 + tt * 4) * 3, 4, 4);
    box(g, "#3a8a3a", sx - 4, y - 8, 5, 5);
  }

  private town(g: G, x0: number, y: number, tt: number) {
    const rows: { x: number; w: number; h: number; roof: string; wall: string }[] = [
      { x: 0, w: 56, h: 52, roof: "#6a3a2a", wall: "#8a6a50" },
      { x: 80, w: 44, h: 40, roof: "#4a4a5a", wall: "#7a6a5a" },
      { x: 150, w: 60, h: 60, roof: "#5a3a3a", wall: "#8a7a64" },
      { x: 330, w: 50, h: 44, roof: "#3a4a5a", wall: "#7a6c5a" },
      { x: 410, w: 58, h: 56, roof: "#6a4a2a", wall: "#8e7a5e" },
    ];
    for (const b of rows) {
      const x = x0 + b.x;
      box(g, b.wall, x, y - b.h, b.w, b.h);
      for (let i = 0; i < b.w; i += 4) box(g, "rgba(0,0,0,0.12)", x + i, y - b.h, 1, b.h);
      g.fillStyle = b.roof;
      g.beginPath();
      g.moveTo(x - 4, y - b.h);
      g.lineTo(x + b.w / 2, y - b.h - 20);
      g.lineTo(x + b.w + 4, y - b.h);
      g.closePath();
      g.fill();
      this.window(g, x + 8, y - b.h + 14, 7, 9);
      this.window(g, x + b.w - 16, y - b.h + 14, 7, 9);
      box(g, "#3a2616", x + b.w / 2 - 4, y - 16, 8, 16);
    }
    // The church with its spire, the clock tower, the water tower.
    const cx = x0 + 240;
    box(g, "#9a8a72", cx, y - 70, 50, 70);
    box(g, "#7a6a54", cx + 36, y - 120, 22, 120);
    g.fillStyle = "#4a3a3a";
    g.beginPath();
    g.moveTo(cx + 33, y - 120);
    g.lineTo(cx + 47, y - 154);
    g.lineTo(cx + 61, y - 120);
    g.closePath();
    g.fill();
    ell(g, cx + 47, y - 104, 6, 6, "#e8e0c8");
    box(g, "#2a2a2a", cx + 47, y - 108, 1, 4);
    box(g, "#2a2a2a", cx + 47, y - 104, 3, 1);
    this.window(g, cx + 10, y - 56, 8, 14);
    this.window(g, cx + 26, y - 56, 8, 14);
    const wx = x0 + 120;
    box(g, "#6a5a48", wx + 18, y - 120, 4, 70);
    box(g, "#6a5a48", wx + 38, y - 120, 4, 70);
    ell(g, wx + 30, y - 128, 22, 14, "#7a6a58");
    box(g, "#7a6a58", wx + 8, y - 130, 44, 14);
    // Smoke from a chimney.
    for (let i = 0; i < 6; i++) {
      const k = (tt * 0.3 + i / 6) % 1;
      ell(g, x0 + 28 + k * 18, y - 80 - k * 46, 4 + k * 7, 3 + k * 6, `rgba(210,210,220,${0.35 * (1 - k)})`);
    }
    for (const lx of [x0 + 70, x0 + 215, x0 + 310, x0 + 395]) this.lamp(g, lx, y, tt);
  }

  /** WebTree's shop: the last building, with a sign, a lit window and a post for the line to end at. */
  private shop(g: G, x: number, y: number, tt: number) {
    box(g, "#8a5a38", x, y - 56, 84, 56);
    for (let i = 0; i < 84; i += 6) box(g, "rgba(0,0,0,0.14)", x + i, y - 56, 1, 56);
    g.fillStyle = "#a43c30";
    g.beginPath();
    g.moveTo(x - 6, y - 56);
    g.lineTo(x + 42, y - 84);
    g.lineTo(x + 90, y - 56);
    g.closePath();
    g.fill();
    box(g, "#c85a48", x - 6, y - 58, 96, 3);
    this.window(g, x + 8, y - 44, 14, 16);
    this.window(g, x + 62, y - 44, 14, 16);
    box(g, "#2a1a10", x + 34, y - 30, 16, 30);
    box(g, "#e8c070", x + 46, y - 14, 2, 2);
    box(g, "#3a2616", x + 10, y - 66, 64, 9);
    box(g, "#f0d890", x + 12, y - 65, 60, 1);
    box(g, "#4a3220", x + 14, y - 63, 56, 5);
    for (let i = 0; i < 7; i++) box(g, "#f0d890", x + 16 + i * 8, y - 62, 5, 3);
    this.lamp(g, x - 14, y, tt);
    // The end post.
    this.post(g, END_X + 125, y);
    // Bunting.
    for (let i = 0; i < 9; i++) box(g, ["#e84a4a", "#f0c040", "#4aa8e8"][i % 3], x - 20 + i * 12, y - 70 + Math.sin(i * 0.8) * 3 + 8, 5, 6);
  }

  // ------------------------------------------------------------ the hero and his company

  private heroSprite(): HTMLCanvasElement {
    if (!this.hero) {
      [this.hero] = cvs(40, 44);
      [this.hero2] = cvs(40, 44);
    }
    return this.hero as HTMLCanvasElement;
  }

  /** The hero at 2x with a dark outline; (x, y) is the middle of his feet. */
  private drawHero(g: G, x: number, y: number, step: number, scale: number, rot: number, face = 1) {
    this.heroSprite();
    const a = (this.hero as HTMLCanvasElement).getContext("2d") as G;
    const b = (this.hero2 as HTMLCanvasElement).getContext("2d") as G;
    a.clearRect(0, 0, 40, 44);
    a.imageSmoothingEnabled = false;
    drawPersonRaw(a, LOOKS.hero, 20, 36, face, step, 0);
    b.clearRect(0, 0, 40, 44);
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) b.drawImage(this.hero as HTMLCanvasElement, ox, oy);
    b.globalCompositeOperation = "source-in";
    b.fillStyle = "#100a16";
    b.fillRect(0, 0, 40, 44);
    b.globalCompositeOperation = "source-over";
    b.drawImage(this.hero as HTMLCanvasElement, 0, 0);
    g.save();
    g.translate(Math.round(x), Math.round(y - 14 * scale));
    if (rot) g.rotate(rot);
    g.imageSmoothingEnabled = false;
    g.drawImage(this.hero2 as HTMLCanvasElement, -40 * scale, -58 * scale, 80 * scale, 88 * scale);
    g.restore();
  }

  private bird(g: G, x: number, y: number, tt: number) {
    const f = Math.sin(tt * 14) > 0 ? -3 : 3;
    box(g, "#101018", x - 4, y, 9, 4);
    box(g, "#e8602a", x - 3, y + 1, 7, 2);
    box(g, "#101018", x + 4, y - 1, 4, 4);
    box(g, "#f0c040", x + 8, y + 1, 3, 1);
    box(g, "#101018", x - 3, y + f - 1, 6, 2);
    box(g, "#4a6ae0", x - 2, y + f, 4, 1);
    box(g, "#101018", x - 8, y + 1, 4, 2);
  }

  // ------------------------------------------------------------ one frame

  draw(g: G) {
    g.imageSmoothingEnabled = false;
    if (!this.backdrop) this.backdrop = this.makeBackdrop();
    if (!this.far) this.far = this.makeFar();
    if (!this.mid) this.mid = this.makeMid();
    const tt = this.clock;
    const { cam, sx, gripY, wx, u } = this.pos();
    g.drawImage(this.backdrop, 0, 0);
    // The sun or moon sets slowly in the sky (a tiny drift), far mountains and hills in parallax.
    const fx = -Math.round(cam * 0.12) % 1400;
    for (let k = 0; k < 2; k++) g.drawImage(this.far, fx + k * 1400, 70);
    const mx = -Math.round(cam * 0.34) % 1800;
    for (let k = 0; k < 2; k++) g.drawImage(this.mid, mx + k * 1800, 112);
    // Mist between the layers.
    const mist = g.createLinearGradient(0, 150, 0, 230);
    mist.addColorStop(0, "rgba(255,255,255,0)");
    mist.addColorStop(1, `rgba(${this.tod === "night" ? "70,90,150" : "255,235,215"},0.20)`);
    g.fillStyle = mist;
    g.fillRect(0, 150, ZW, 90);
    // World layer: ground and landmarks, drawn in world coordinates shifted by the camera.
    g.save();
    g.translate(-Math.round(cam), 0);
    const view0 = cam - 40, view1 = cam + ZW + 40;
    const gy = (x: number) => groundY(x);
    // Ground strip
    for (let x = Math.floor(view0); x < view1; x++) {
      const y = gy(x);
      const zone = x < 600 ? "#3a2e3a" : x < 1450 ? "#2a4a30" : x < 2250 ? "#4e6a34" : x < 2900 ? "#a8683c" : "#4a4238";
      g.fillStyle = zone;
      g.fillRect(x, y, 1, ZH - y);
      g.fillStyle = "rgba(255,255,255,0.10)";
      g.fillRect(x, y, 1, 1);
      if (hash(x, 4) > 0.93) {
        g.fillStyle = "rgba(0,0,0,0.16)";
        g.fillRect(x, y + 3 + Math.floor(hash(x, 5) * 36), 2, 1);
      }
    }
    const inView = (x: number, w: number) => x + w > view0 && x < view1;
    // Scatter of pines on the near ground.
    for (let i = 0; i < 160; i++) {
      const x = hash(i, 31) * LEN;
      if (!inView(x - 20, 40) || x > 3000) continue;
      pineAt(g, Math.round(x), gy(x) + 4 + hash(i, 32) * 8, 1.1 + hash(i, 33) * 0.8, this.sky.tree, this.sky.hill);
    }
    if (inView(20, 200)) this.fungus(g, 120, gy(120), tt);
    if (inView(0, 80)) this.post(g, 44, gy(44));
    if (inView(700, 780)) this.mazes(g, 720, gy(900), tt);
    if (inView(1560, 700)) this.hills(g, 1560, gy(1700), tt);
    if (inView(2300, 580)) this.canyon(g, 2300, gy(2500), tt);
    if (inView(2900, 560)) this.town(g, 2900, gy(3100), tt);
    if (inView(END_X - 60, 300)) this.shop(g, END_X + 30, gy(END_X), tt);

    // The line itself: a thin steel cable with a glint, from the first post to the last.
    for (let x = Math.max(44, Math.floor(view0)); x < Math.min(END_X + 125, view1); x++) {
      const y = lineY(x);
      g.fillStyle = "#14141c";
      g.fillRect(x, Math.round(y) - 1, 1, 3);
      g.fillStyle = "#b8bcc8";
      g.fillRect(x, Math.round(y), 1, 1);
      if ((x + Math.floor(tt * 40)) % 40 < 3) {
        g.fillStyle = "#ffffff";
        g.fillRect(x, Math.round(y), 1, 1);
      }
    }
    g.restore();

    // ---- the rider
    const landing = this.clock > RIDE_S;
    const lt = Math.max(0, this.clock - RIDE_S);
    const sc = this.carrying === "dopamine" ? 1.5 : 1;
    let hy = gripY + 6;
    let hx = sx;
    const swing = Math.sin(tt * 2.4) * 0.07 * (landing ? 0 : 1);
    const stepAnim = landing ? 0 : Math.floor(tt * 3) % 2 === 0 ? 1 : 2;
    const ground = gy(wx) - 2;
    let grounded = false;
    if (landing) {
      // He lets go, drops, bounces once and stands.
      const fall = Math.min(1, lt / 0.55);
      const base = hy + 40;
      hy = base + (ground - base) * fall * fall;
      if (lt > 0.55) {
        hy = ground - Math.abs(Math.sin((lt - 0.55) * 7)) * 8 * Math.max(0, 1 - (lt - 0.55) * 1.6);
        grounded = true;
      }
      hx = sx - Math.min(1, lt / 1.5) * 18;
    } else hy = gripY + 10 + 28 * sc;
    const body = (): [number, number] => [hx, hy];

    // Companions that hang from the line behind the hero.
    const p = body();
    if (!landing) this.companions(g, p[0], gripY, p[1], tt);
    // Grip and arms.
    if (!landing) {
      box(g, "#14141c", Math.round(p[0] - 7), Math.round(gripY - 4), 14, 4);
      box(g, "#8a8e9c", Math.round(p[0] - 7), Math.round(gripY - 4), 14, 1);
      // Both arms reach up from the shoulders to the grip, with a dark edge.
      const sh = hy - 19 * sc;
      for (let y = Math.round(gripY); y < sh; y++) {
        const k = (y - gripY) / Math.max(1, sh - gripY);
        const off = Math.round((3 + k * 5) * sc);
        for (const sgn of [-1, 1]) {
          box(g, "#100a16", p[0] + sgn * off - 1, y, 4, 1);
          box(g, "#cfae94", p[0] + sgn * off, y, 2, 1);
        }
      }
    }
    if (this.carrying === "dopamine") {
      const k = 0.5 + Math.sin(tt * 6) * 0.15;
      ell(g, p[0], p[1] - 26 * sc, 34, 40, `rgba(255,220,90,${0.10 + k * 0.1})`);
      ell(g, p[0], p[1] - 26 * sc, 22, 30, `rgba(255,240,150,${0.14 + k * 0.1})`);
    }
    const spin = this.carrying === "rage" && !landing ? tt * 9 : 0;
    if (this.carrying === "rage" && !landing) {
      for (let i = 0; i < 6; i++) {
        const a = tt * 9 + (i * Math.PI) / 3;
        box(g, i % 2 ? "#ffd0a0" : "#b88858", p[0] + Math.cos(a) * 24, p[1] - 20 + Math.sin(a) * 6 + i * 3, 4, 2);
      }
    }
    if (!landing) {
      if (spin) {
        // A whirlwind: the sprite turns around the line like a top, squashing sideways.
        g.save();
        g.translate(p[0], p[1] - 26);
        g.scale(0.4 + 0.6 * Math.abs(Math.cos(spin)), 1);
        g.translate(-p[0], -(p[1] - 26));
        this.drawHero(g, p[0], p[1], stepAnim, 1, 0, 1);
        g.restore();
      } else this.drawHero(g, p[0], p[1], stepAnim, sc, swing, 1);
    } else this.drawHero(g, p[0], p[1], grounded ? 0 : 2, 1, 0, 1);

    if (!landing && !this.carrying) this.bird(g, p[0] + 52 + Math.sin(tt * 1.3) * 12, gripY + 8 + Math.sin(tt * 2.2) * 9, tt);
    // Coins and sparks.
    for (const c of this.coins) {
      ell(g, c.x, c.y, 3, 2.4, "#8a6414");
      ell(g, c.x, c.y - 1, 3, 2.4, "#f0c040");
      box(g, "#fff0a0", c.x - 1, c.y - 2, 1, 1);
    }
    for (const s of this.sparks) {
      g.fillStyle = s.c;
      g.globalAlpha = 1 - s.t / 0.7;
      g.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
      g.globalAlpha = 1;
    }
    // Welcome: WebTree waves at the shop as the hero lands.
    if (landing) this.webtree(g, cam, tt, lt);

    // Near foreground: big dark pine tops passing quickly along the bottom, for speed.
    if (!landing || lt < 1) {
      const fgx = cam * 1.5;
      for (let i = 0; i < 12; i++) {
        const x = i * 260 + hash(i, 61) * 120 - (fgx % 3120);
        const wxp = x < -200 ? x + 3120 : x;
        if (wxp > -80 && wxp < ZW + 80 && wx < END_X - 400) pineAt(g, Math.round(wxp), ZH + 30, 3.4, this.sky.tree, this.sky.hill);
      }
    }
    // The light of the hour over everything, and vignette corners.
    g.fillStyle = this.sky.veil;
    g.fillRect(0, 0, ZW, ZH);
    const vg = g.createRadialGradient(ZW / 2, ZH / 2, ZH * 0.45, ZW / 2, ZH / 2, ZW * 0.62);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.38)");
    g.fillStyle = vg;
    g.fillRect(0, 0, ZW, ZH);
    // Fade in at the start and out at the very end.
    const fade = Math.max(Math.max(0, 1 - tt / 1.2), Math.max(0, (tt - (TOTAL_S - 1.4)) / 1.4));
    if (fade > 0) {
      g.fillStyle = `rgba(0,0,0,${Math.min(1, fade)})`;
      g.fillRect(0, 0, ZW, ZH);
    }
    void u;
  }

  /** What hangs behind the hero, depending on the distraction he kept. */
  private companions(g: G, hx: number, gripY: number, hy: number, tt: number) {
    const id = this.carrying;
    if (!id) return;
    const sway = Math.sin(tt * 2.1);
    if (id === "money") {
      // The purse hangs from his free hand, swinging beside him.
      const x = hx + 20 + sway * 3;
      const fy = hy - 2 + Math.abs(sway) * 1.5;
      for (let i = 0; i < 12; i++) {
        const k = i / 11;
        const ax = hx + 6 + k * (x - hx - 4), ay = gripY + 1 + k * (fy - 22 - gripY);
        box(g, "#100a16", ax - 1, ay - 1, 4, 4);
        box(g, "#cfae94", ax, ay, 2, 2);
      }
      box(g, "#100a16", x - 2, fy - 24, 5, 5);
      box(g, "#cfae94", x - 1, fy - 23, 3, 3);
      airborne.on = true;
      drawPickup(g, "money", x + 8, fy + 4, tt);
      airborne.on = false;
    } else if (id === "lust") {
      // She holds on to his hand and dangles beside him, still dancing.
      const x = hx + 21 + sway * 2;
      const fy = hy - 2 + Math.sin(tt * 4.2) * 1.5;
      for (let i = 0; i < 12; i++) {
        const k = i / 11;
        const ax = hx + 6 + k * (x - hx - 4), ay = gripY + 1 + k * (fy - 26 - gripY);
        box(g, "#100a16", ax - 1, ay - 1, 4, 4);
        box(g, "#e8b890", ax, ay, 2, 2);
      }
      airborne.on = true;
      drawPickup(g, "lust", x, fy, tt);
      airborne.on = false;
    } else if (id === "sloth") {
      // The sloth-bot clings to his legs with its long arms and swings below him.
      const x = hx + sway * 3;
      const fy = hy + 36;
      for (const dx of [-5, 3]) {
        box(g, "#100a16", x + dx - 1, hy - 3, 5, fy - 22 - hy + 3);
        box(g, "#6a707c", x + dx, hy - 3, 3, fy - 22 - hy + 3);
      }
      airborne.on = true;
      drawPickup(g, "sloth", x, fy, tt);
      airborne.on = false;
    }
  }

  private webtree(g: G, cam: number, tt: number, lt: number) {
    const x = END_X + 30 + 44 - cam + 4;
    const y = groundY(END_X) - 2;
    const k = Math.min(1, lt / 1.2);
    if (k <= 0) return;
    g.save();
    g.globalAlpha = k;
    this.sprite(g, LOOKS.webtree, x, y, -1);
    // His waving arm.
    const w = Math.sin(tt * 9) * 4;
    box(g, "#cfae94", x - 10, y - 38 + w, 3, 8);
    g.restore();
  }

  private sprite(g: G, look: typeof LOOKS.hero, x: number, y: number, face: number) {
    const [a, ga] = cvs(40, 44);
    const [b, gb] = cvs(40, 44);
    drawPersonRaw(ga, look, 20, 36, face, 0, 0);
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) gb.drawImage(a, ox, oy);
    gb.globalCompositeOperation = "source-in";
    gb.fillStyle = "#100a16";
    gb.fillRect(0, 0, 40, 44);
    gb.globalCompositeOperation = "source-over";
    gb.drawImage(a, 0, 0);
    g.drawImage(b, Math.round(x) - 40, Math.round(y) - 72, 80, 88);
  }
}
