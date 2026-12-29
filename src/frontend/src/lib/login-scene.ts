/**
 * The login pages' art: an old, rugged stone wall, and the two worlds seen through the archways (the Quest
 * landscape and the Battle arena board). Drawn with the game's own sprites, and following the player's clock:
 * dawn, midday, dusk or night. Pure drawing; no React.
 */
import { SPRITES } from "./sprites";
import { LOOKS, drawPerson } from "./quest/forum/art";
import { drawPickup } from "./quest/forum/maze-art";

type G = CanvasRenderingContext2D;
export type Tod = "dawn" | "midday" | "dusk" | "night";

/** The time of day on this device (dawn 5-9, midday 9-16, dusk 16-19, night 19-5). `?tod=dusk` previews another. */
export function loginTod(): Tod {
  try {
    const q = new URLSearchParams(window.location.search).get("tod");
    if (q === "dawn" || q === "midday" || q === "dusk" || q === "night") return q;
  } catch {
    // No window: fall through to the clock.
  }
  const h = new Date().getHours();
  if (h >= 5 && h < 9) return "dawn";
  if (h >= 9 && h < 16) return "midday";
  if (h >= 16 && h < 19) return "dusk";
  return "night";
}

/** Torches burn at dusk and at night. */
export const torchesLit = (t: Tod) => t === "dusk" || t === "night";

const rnd = (a: number) => Math.abs((Math.sin(a * 127.1) * 43758.5453) % 1);

const WALL_BASE: Record<Tod, [number, number, number]> = {
  night: [40, 36, 28],
  dusk: [100, 78, 80],
  dawn: [138, 120, 120],
  midday: [154, 144, 124],
};

/** The colour of the carved stone frames, to match the wall. */
export function frameColor(t: Tod): string {
  const b = WALL_BASE[t];
  return `rgb(${Math.min(255, b[0] + 70)},${Math.min(255, b[1] + 66)},${Math.min(255, b[2] + 60)})`;
}

/** An old wall of big, uneven, chipped and cracked stones with moss and damp streaks. */
export function drawWall(g: G, w: number, h: number, tod: Tod, u: number) {
  const base = WALL_BASE[tod];
  g.fillStyle = `rgb(${(base[0] * 0.3) | 0},${(base[1] * 0.3) | 0},${(base[2] * 0.3) | 0})`;
  g.fillRect(0, 0, w, h);
  let y = -10 * u;
  let r = 0;
  while (y < h) {
    const rh = (34 + rnd(r * 13 + 1) * 26) * u;
    let x = -rnd(r) * 90 * u;
    let c = 0;
    while (x < w) {
      const bw = (52 + rnd(r * 41 + c * 7) * 84) * u;
      const s = r * 977 + c * 131;
      const v = 0.62 + rnd(s) * 0.7;
      const warm = rnd(s + 1) * 14 - 7;
      const cr = Math.max(0, Math.min(255, base[0] * v + warm)) | 0;
      const cg = Math.max(0, Math.min(255, base[1] * v)) | 0;
      const cb = Math.max(0, Math.min(255, base[2] * v - warm)) | 0;
      const x0 = x + (2 + rnd(s + 2) * 3) * u;
      const y0 = y + (2 + rnd(s + 3) * 3) * u;
      const x1 = x + bw - (2 + rnd(s + 4) * 4) * u;
      const y1 = y + rh - (2 + rnd(s + 5) * 4) * u;
      g.fillStyle = `rgb(${cr},${cg},${cb})`;
      g.beginPath();
      g.moveTo(x0 + rnd(s + 6) * 5 * u, y0);
      g.lineTo(x1 - rnd(s + 7) * 6 * u, y0 + rnd(s + 8) * 3 * u);
      g.lineTo(x1, y0 + (8 + rnd(s + 9) * 10) * u);
      g.lineTo(x1 - rnd(s + 10) * 5 * u, y1);
      g.lineTo(x0 + rnd(s + 11) * 8 * u, y1 - rnd(s + 12) * 4 * u);
      g.lineTo(x0, y1 - 10 * u);
      g.closePath();
      g.fill();
      g.fillStyle = "rgba(255,255,255,.12)";
      g.fillRect(x0 + 3 * u, y0 + u, (x1 - x0) * 0.7, 3 * u);
      g.fillRect(x0 + u, y0 + 3 * u, 3 * u, (y1 - y0) * 0.55);
      g.fillStyle = "rgba(0,0,0,.34)";
      g.fillRect(x0 + 6 * u, y1 - 4 * u, x1 - x0 - 8 * u, 4 * u);
      g.fillRect(x1 - 4 * u, y0 + 8 * u, 4 * u, y1 - y0 - 10 * u);
      for (let n = 0; n < 7; n++) {
        g.fillStyle = `rgba(0,0,0,${0.1 + rnd(s + n) * 0.2})`;
        const px = x0 + 6 * u + rnd(s + n * 3) * (x1 - x0 - 12 * u);
        const py = y0 + 6 * u + rnd(s + n * 5) * (y1 - y0 - 12 * u);
        g.fillRect(px, py, (2 + rnd(s + n * 7) * 5) * u, (2 + rnd(s + n * 11) * 3) * u);
      }
      if (rnd(s + 20) < 0.25) {
        g.strokeStyle = "rgba(0,0,0,.55)";
        g.lineWidth = 1.5 * u;
        g.beginPath();
        let cx = x0 + 10 * u + rnd(s + 21) * (x1 - x0 - 20 * u);
        let cy = y0 + 2 * u;
        g.moveTo(cx, cy);
        for (let k = 0; k < 5; k++) {
          cx += (rnd(s + 22 + k) - 0.5) * 14 * u;
          cy += (y1 - y0) / 5;
          g.lineTo(cx, cy);
        }
        g.stroke();
      }
      if (rnd(s + 30) < 0.12) {
        g.fillStyle = "rgba(8,6,4,.85)";
        g.fillRect(x1 - 18 * u, y0, 18 * u, (10 + rnd(s + 31) * 10) * u);
      }
      if (rnd(s + 40) < 0.3) {
        const gr = g.createLinearGradient(0, y0, 0, y1);
        gr.addColorStop(0, "rgba(20,14,8,0)");
        gr.addColorStop(1, "rgba(20,14,8,.35)");
        g.fillStyle = gr;
        g.fillRect(x0 + (4 + rnd(s + 41) * 20) * u, y0, (10 + rnd(s + 42) * 14) * u, y1 - y0);
      }
      if (rnd(s + 50) < 0.22) {
        g.fillStyle = rnd(s + 51) < 0.5 ? "rgba(70,110,50,.55)" : "rgba(50,90,40,.5)";
        for (let k = 0; k < 9; k++) g.fillRect(x0 + rnd(s + 52 + k) * (x1 - x0), y1 - 4 * u - rnd(s + 60 + k) * 10 * u, (4 + rnd(s + 70 + k) * 8) * u, (4 + rnd(s + 80 + k) * 6) * u);
      }
      x += bw;
      c++;
    }
    y += rh;
    r++;
  }
  for (let i = 0; i < 9; i++) {
    const sx = rnd(i * 5) * w;
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "rgba(10,8,6,0)");
    gr.addColorStop(0.5, "rgba(10,8,6,.18)");
    gr.addColorStop(1, "rgba(10,8,6,0)");
    g.fillStyle = gr;
    g.fillRect(sx, 0, (6 + rnd(i) * 18) * u, h);
  }
  const vg = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(0,0,0,.45)");
  g.fillStyle = vg;
  g.fillRect(0, 0, w, h);
}

// ---- sprites, drawn as whole pixels so there are no seams between them ----
const spriteCache = new Map<string, { c: HTMLCanvasElement; w: number; h: number }>();

function spriteCanvas(name: string) {
  const hit = spriteCache.get(name);
  if (hit) return hit;
  const d = SPRITES[name];
  const R = d.rows;
  const h = R.length;
  const w = Math.max(...R.map((r) => r.length));
  const c = document.createElement("canvas");
  c.width = w + 2;
  c.height = h + 2;
  const x = c.getContext("2d") as G;
  const on = (i: number, j: number) => {
    const ch = (R[j] || "")[i];
    return !!ch && ch !== "." && !!d.pal[ch];
  };
  for (let j = -1; j <= h; j++)
    for (let i = -1; i <= w; i++)
      if (!on(i, j) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => on(i + a, j + b))) {
        x.fillStyle = "#0b0b10";
        x.fillRect(i + 1, j + 1, 1, 1);
      }
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++)
      if (on(i, j)) {
        x.fillStyle = d.pal[R[j][i]];
        x.fillRect(i + 1, j + 1, 1, 1);
      }
  const out = { c, w, h };
  spriteCache.set(name, out);
  return out;
}

function blit(g: G, c: HTMLCanvasElement, x: number, y: number, s: number, flip: boolean, glow?: string) {
  g.save();
  g.imageSmoothingEnabled = false;
  if (glow) {
    g.shadowColor = glow;
    g.shadowBlur = 22;
  }
  const W2 = c.width * s;
  const H2 = c.height * s;
  g.translate(Math.round(x), Math.round(y));
  if (flip) g.scale(-1, 1);
  g.drawImage(c, Math.round(-W2 / 2), Math.round(-H2 + s), Math.round(W2), Math.round(H2));
  g.restore();
}

const sprite = (g: G, name: string, x: number, y: number, s: number, flip = false, glow?: string) => {
  if (!SPRITES[name]) return;
  blit(g, spriteCanvas(name).c, x, y, Math.max(1, Math.round(s)), flip, glow);
};

const dancerFrames: HTMLCanvasElement[] = [];
function dancer(g: G, x: number, y: number, s: number, t: number) {
  if (!dancerFrames.length) {
    for (let i = 0; i < 8; i++) {
      const c = document.createElement("canvas");
      c.width = 40;
      c.height = 56;
      const x2 = c.getContext("2d") as G;
      x2.imageSmoothingEnabled = false;
      x2.translate(20, 52);
      drawPickup(x2, "lust", 0, 0, i * 0.19);
      dancerFrames.push(c);
    }
  }
  const f = dancerFrames[Math.floor(t / 0.19) % 8];
  blit(g, f, x, y, Math.max(1, Math.round(s)), false, "#ff3da8");
}

let jerryCv: HTMLCanvasElement | null = null;
/** Jerry, shirtless, in jeans. */
function jerry(g: G, x: number, y: number, s: number) {
  if (!jerryCv) {
    jerryCv = document.createElement("canvas");
    jerryCv.width = 30;
    jerryCv.height = 34;
    const x2 = jerryCv.getContext("2d") as G;
    x2.imageSmoothingEnabled = false;
    drawPerson(x2, { ...LOOKS.jerry, legs: "#3a4f7a" }, 15, 32, 1, 0, 0);
    x2.fillStyle = "#22304e";
    x2.fillRect(13, 26, 4, 1);
    x2.fillStyle = "#3a4f7a";
    x2.fillRect(12, 27, 6, 1);
    x2.fillRect(12, 28, 2, 1);
    x2.fillRect(16, 28, 2, 1);
  }
  const k = Math.max(1, Math.round(s));
  blit(g, jerryCv, x, y + 2 * k, k, false);
}

// ---- the two worlds ----
const SKY: Record<Tod, [string, string, string, boolean]> = {
  night: ["#0b0a1c", "#3a1c34", "#f4efd0", true],
  dusk: ["#2c1a4a", "#e8803a", "#ffd27a", false],
  midday: ["#4a98dc", "#cfe8f5", "#fff6c0", false],
  dawn: ["#5a5aa0", "#f6bca0", "#fff0b0", false],
};
const dimOf = (t: Tod) => (t === "night" ? 0.5 : t === "dusk" ? 0.75 : 1);

function drawSky(g: G, w: number, h: number, tod: Tod, side: "quest" | "battle") {
  const T = SKY[tod];
  const gr = g.createLinearGradient(0, 0, 0, h * 0.7);
  gr.addColorStop(0, T[0]);
  gr.addColorStop(1, T[1]);
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  if (T[3])
    for (let i = 0; i < 70; i++) {
      g.fillStyle = `rgba(255,255,230,${0.3 + rnd(i + 9) * 0.6})`;
      g.fillRect((rnd(i + side.length) * w) | 0, (rnd(i + 50) * h * 0.5) | 0, 2, 2);
    }
  g.fillStyle = T[2];
  g.beginPath();
  g.arc(side === "quest" ? w * 0.8 : w * 0.2, h * 0.32, Math.min(w, h) * 0.07, 0, 7);
  g.fill();
  if (tod === "midday" || tod === "dawn") {
    g.fillStyle = "rgba(255,255,255,.75)";
    for (let i = 0; i < 3; i++) {
      g.fillRect(w * (0.1 + i * 0.3), h * (0.1 + i * 0.05), 60 * (h / 260), 8 * (h / 260));
      g.fillRect(w * (0.1 + i * 0.3) + 10, h * (0.1 + i * 0.05) - 6, 34 * (h / 260), 7 * (h / 260));
    }
  }
}

/** The Quest landscape (everything that stays still). The crow is drawn on top, flying, by drawCrow. */
export function drawQuestScene(g: G, w: number, h: number, tod: Tod, withCast = true) {
  const k = h / 260;
  const dim = dimOf(tod);
  const C = (r: number, gg: number, b: number, a = 1) => `rgba(${(r * dim) | 0},${(gg * dim) | 0},${(b * dim) | 0},${a})`;
  const lit = tod === "night" || tod === "dusk";
  drawSky(g, w, h, tod, "quest");
  const hz = h * 0.5;
  g.fillStyle = C(110, 130, 150, 0.6);
  g.beginPath();
  g.moveTo(0, hz);
  for (const [a, b] of [[0, 0.46], [0.1, 0.4], [0.22, 0.43], [0.33, 0.35], [0.42, 0.42], [0.55, 0.44], [0.7, 0.39], [0.85, 0.43], [1, 0.41]]) g.lineTo(w * a, h * b);
  g.lineTo(w, hz);
  g.fill();
  // The hot-air balloon, far away.
  const bx = w * 0.64;
  const by = h * 0.27;
  const bs = Math.max(0.6, k * 0.9);
  g.save();
  g.globalAlpha = 0.85;
  g.fillStyle = C(215, 70, 60);
  g.beginPath();
  g.ellipse(bx, by, 9 * bs, 11 * bs, 0, 0, 7);
  g.fill();
  g.fillStyle = C(245, 215, 90);
  g.beginPath();
  g.ellipse(bx, by, 4 * bs, 11 * bs, 0, 0, 7);
  g.fill();
  g.fillStyle = C(215, 70, 60);
  g.beginPath();
  g.ellipse(bx, by, 1.6 * bs, 11 * bs, 0, 0, 7);
  g.fill();
  g.strokeStyle = C(60, 40, 30);
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(bx - 5 * bs, by + 9 * bs);
  g.lineTo(bx - 2 * bs, by + 17 * bs);
  g.moveTo(bx + 5 * bs, by + 9 * bs);
  g.lineTo(bx + 2 * bs, by + 17 * bs);
  g.stroke();
  g.fillStyle = C(120, 80, 40);
  g.fillRect(bx - 3 * bs, by + 17 * bs, 6 * bs, 4 * bs);
  g.restore();
  // A plain, far-away ICP ghost town on a low rise: hazy silhouettes, one spire, a few lit windows.
  g.fillStyle = C(84, 100, 96, 0.9);
  g.beginPath();
  g.moveTo(w * 0.5, hz + 6);
  g.quadraticCurveTo(w * 0.7, hz - 6, w * 0.96, hz + 6);
  g.fill();
  const town: [number, number, number, number][] = [[0.56, 9, 10, 0], [0.585, 8, 15, 1], [0.62, 10, 9, 0], [0.66, 8, 12, 0], [0.69, 11, 8, 0], [0.73, 7, 16, 0], [0.76, 9, 10, 0], [0.8, 8, 13, 0], [0.84, 10, 9, 0]];
  for (const [fx, wd, hh, tower] of town) {
    const x0 = w * fx;
    const ww = wd * k + 5;
    const bh = (hh + 14) * k + 4;
    g.fillStyle = C(84, 90, 120, 0.95);
    g.fillRect(x0, hz - bh + 4, ww, bh);
    if (tower) {
      g.fillRect(x0 + ww * 0.35, hz - bh - 9 + 4, ww * 0.3, 12);
      g.beginPath();
      g.moveTo(x0 + ww * 0.3, hz - bh - 9 + 4);
      g.lineTo(x0 + ww * 0.5, hz - bh - 20 + 4);
      g.lineTo(x0 + ww * 0.7, hz - bh - 9 + 4);
      g.fill();
    }
    if (lit) {
      g.fillStyle = "#ffcf70";
      g.fillRect(x0 + ww * 0.25, hz - bh + 9, 2, 3);
      g.fillRect(x0 + ww * 0.6, hz - bh + 12, 2, 3);
    }
  }
  // The meadow, in two rolling fields.
  g.fillStyle = C(86, 128, 60);
  g.beginPath();
  g.moveTo(0, hz + 6);
  for (let x = 0; x <= w; x += 8) g.lineTo(x, hz + 6 + Math.sin(x * 0.012) * 5 + Math.sin(x * 0.031) * 3);
  g.lineTo(w, h);
  g.lineTo(0, h);
  g.fill();
  g.fillStyle = C(62, 106, 48);
  g.beginPath();
  g.moveTo(0, hz + h * 0.14);
  for (let x = 0; x <= w; x += 8) g.lineTo(x, hz + h * 0.14 + Math.sin(x * 0.02 + 1) * 7);
  g.lineTo(w, h);
  g.lineTo(0, h);
  g.fill();
  // The river comes out from behind the trees, curves and widens, and leaves at the right.
  const sp: [number, number, number][] = [];
  for (let t = 0; t <= 1.0001; t += 0.03) {
    const xx = w * (0.4 + 0.72 * t + Math.sin(t * 5) * 0.04 * (0.2 + t));
    const yy = hz + 2 + h * 0.12 * t ** 1.2 + Math.sin(t * 5 + 1) * 2 * t;
    sp.push([xx, yy, 7 + t ** 1.4 * 44 * k]);
  }
  g.fillStyle = C(60, 128, 184);
  g.beginPath();
  sp.forEach(([x, y, ww], i) => (i ? g.lineTo(x - ww / 2, y) : g.moveTo(x - ww / 2, y)));
  for (let i = sp.length - 1; i >= 0; i--) g.lineTo(sp[i][0] + sp[i][2] / 2, sp[i][1]);
  g.fill();
  g.strokeStyle = C(200, 230, 248, 0.55);
  g.lineWidth = 2;
  g.beginPath();
  sp.forEach(([x, y, ww], i) => (i ? g.lineTo(x - ww * 0.18, y) : g.moveTo(x - ww * 0.18, y)));
  g.stroke();
  g.strokeStyle = C(40, 90, 40, 0.8);
  g.beginPath();
  sp.forEach(([x, y, ww], i) => (i ? g.lineTo(x + ww / 2, y) : g.moveTo(x + ww / 2, y)));
  g.stroke();
  // The forest along the horizon, drawn over the river's source.
  for (let i = 0; i < 64; i++) {
    const tx = w * (0.2 + i * 0.0125) + rnd(i) * 8;
    const th = 14 + rnd(i + 7) * 24;
    const ty = hz + 3 + rnd(i + 3) * 9;
    g.fillStyle = C(30 + rnd(i) * 16, 62 + rnd(i + 2) * 22, 40 + rnd(i + 4) * 14);
    g.beginPath();
    g.moveTo(tx - 6, ty);
    g.lineTo(tx, ty - th * k);
    g.lineTo(tx + 6, ty);
    g.fill();
  }
  for (let i = 0; i < 14; i++) {
    g.fillStyle = C(38, 78, 44);
    g.beginPath();
    g.arc(w * i * 0.016, hz + 6, 6 + rnd(i) * 4, 0, 7);
    g.fill();
  }
  // Two houses, unlike each other.
  const house = (hx: number, hy: number, hs: number, wall: [number, number, number], roof: [number, number, number]) => {
    g.fillStyle = C(...wall);
    g.fillRect(hx, hy, 34 * hs, 22 * hs);
    g.fillStyle = C(...roof);
    g.beginPath();
    g.moveTo(hx - 4 * hs, hy);
    g.lineTo(hx + 17 * hs, hy - 16 * hs);
    g.lineTo(hx + 38 * hs, hy);
    g.fill();
    g.fillStyle = C(70, 50, 40);
    g.fillRect(hx + 24 * hs, hy - 18 * hs, 5 * hs, 11 * hs);
    g.fillStyle = lit ? "#ffd070" : C(120, 160, 190);
    g.fillRect(hx + 6 * hs, hy + 7 * hs, 7 * hs, 7 * hs);
    g.fillStyle = C(80, 56, 40);
    g.fillRect(hx + 20 * hs, hy + 11 * hs, 8 * hs, 11 * hs);
    g.fillStyle = C(235, 235, 235, 0.5);
    for (let s = 0; s < 3; s++) {
      g.beginPath();
      g.arc(hx + 26 * hs + s * 3, hy - 24 * hs - s * 8 * hs, 3 * hs + s, 0, 7);
      g.fill();
    }
  };
  house(w * 0.08, hz + h * 0.03, 0.95 * k, [196, 170, 130], [150, 70, 56]);
  house(w * 0.3, hz + h * 0.07, 0.6 * k, [210, 200, 175], [110, 80, 70]);
  if (withCast) drawQuestCast(g, w, h, 0);
}

/** The cast, spread along the meadow, each idling in its own rhythm; `t` is seconds. The dancer dances. */
export function drawQuestCast(g: G, w: number, h: number, t: number) {
  const k = h / 260;
  const fy = h * 0.9;
  const hop = (i: number, amp = 1.5) => Math.round(Math.max(0, Math.sin(t * 3 + i * 1.7)) * amp * k);
  jerry(g, w * 0.1, fy - hop(0), 3 * k);
  sprite(g, "forum-croc", w * 0.285, fy - hop(1), 4.6 * k, true);
  sprite(g, "quest-hero", w * 0.45, fy + 4 - hop(2), 3.4 * k);
  sprite(g, "rat-king", w * 0.6, fy - hop(3), 4 * k, true);
  sprite(g, "bot-unchained", w * 0.74, fy + 2 - hop(4), 3.3 * k, true, "#ff4d4d");
  dancer(g, w * 0.9, fy + 2, 2.2 * k, t);
}

/** The Battle arena: a curved chessboard under the sky, with five sprites and flying sparks. */
export function drawBattleScene(g: G, w: number, h: number, tod: Tod, withCast = true) {
  const k = h / 260;
  const dim = dimOf(tod);
  drawSky(g, w, h, tod, "battle");
  const rows = 9;
  const n = 8;
  const y0 = h * 0.5;
  for (let r = 0; r < rows; r++) {
    const a = r / rows;
    const b = (r + 1) / rows;
    const ya = y0 + (h - y0) * a * a;
    const yb = y0 + (h - y0) * b * b;
    const wa = w * (0.5 + 0.9 * a);
    const wb = w * (0.5 + 0.9 * b);
    const cx = w / 2;
    for (let i = 0; i < n; i++) {
      g.fillStyle = (i + r) % 2 ? `rgb(${220 * dim},${225 * dim},${190 * dim})` : `rgb(${60 * dim},${84 * dim},${58 * dim})`;
      g.beginPath();
      g.moveTo(cx - wa / 2 + (wa * i) / n, ya);
      g.lineTo(cx - wa / 2 + (wa * (i + 1)) / n, ya);
      g.lineTo(cx - wb / 2 + (wb * (i + 1)) / n, yb);
      g.lineTo(cx - wb / 2 + (wb * i) / n, yb);
      g.fill();
    }
  }
  if (withCast) drawBattleCast(g, w, h, 0);
}

const smooth = (x: number) => x * x * (3 - 2 * x);

type Mode = "alive" | "dying" | "gone" | "rising";

/** One fighter: alive, bursting into pixels, gone, or rising out of a summoning circle. */
function actor(g: G, name: string, x: number, y: number, s0: number, flip: boolean, mode: Mode, p: number, glow?: string, dx = 0) {
  const d = SPRITES[name];
  if (!d) return;
  const s = Math.max(1, Math.round(s0));
  const sc = spriteCanvas(name);
  const W = sc.c.width * s;
  const H = sc.c.height * s;
  if (mode === "gone") return;
  g.fillStyle = "rgba(0,0,0,.35)";
  g.beginPath();
  g.ellipse(x + dx, y, W * 0.42, W * 0.1, 0, 0, 7);
  g.fill();
  if (mode === "alive") {
    blit(g, sc.c, x + dx, y, s, flip, glow);
    return;
  }
  if (mode === "dying") {
    g.save();
    g.globalAlpha = Math.max(0, 1 - p * 1.4);
    blit(g, sc.c, x, y - p * 6 * s, s, flip, glow);
    g.restore();
    if (p < 0.3) {
      g.fillStyle = `rgba(255,255,255,${0.85 * (1 - p / 0.3)})`;
      g.beginPath();
      g.arc(x, y - H * 0.5, W * (0.35 + p), 0, 7);
      g.fill();
    }
    const cols = Object.values(d.pal);
    for (let n = 0; n < 26; n++) {
      const px = x + (rnd(n + 3) - 0.5) * W * (0.5 + p * 1.8);
      const py = y - H * (0.15 + rnd(n + 9) * 0.7) * (0.6 + p) + p * p * H * 0.5;
      g.save();
      g.globalAlpha = Math.max(0, 1 - p);
      g.fillStyle = cols[n % cols.length];
      g.fillRect(Math.round(px), Math.round(py), s, s);
      g.restore();
    }
    return;
  }
  // rising from the ground
  g.save();
  g.beginPath();
  g.rect(x - W, y - H * 2, W * 2, H * 2 + s);
  g.clip();
  blit(g, sc.c, x, y + (1 - smooth(p)) * H, s, flip, glow);
  g.restore();
}

function circle(g: G, x: number, y: number, r: number, col: string, a: number, t: number) {
  if (a <= 0) return;
  g.save();
  g.globalAlpha = Math.min(1, a);
  g.strokeStyle = col;
  g.shadowColor = col;
  g.shadowBlur = 14;
  g.lineWidth = Math.max(2, r * 0.08);
  g.beginPath();
  g.ellipse(x, y, r, r * 0.28, 0, 0, 7);
  g.stroke();
  g.beginPath();
  g.ellipse(x, y, r * 0.62, r * 0.17, 0, 0, 7);
  g.stroke();
  g.fillStyle = col;
  for (let i = 0; i < 6; i++) {
    const a2 = t * 2 + i * 1.05;
    g.fillRect(Math.round(x + Math.cos(a2) * r * 0.8), Math.round(y + Math.sin(a2) * r * 0.22 - ((t * 20 + i * 9) % 30)), 3, 3);
  }
  g.restore();
}

function bolt(g: G, x0: number, y0: number, x1: number, y1: number, p: number, col: string, size: number) {
  const x = x0 + (x1 - x0) * p;
  const y = y0 + (y1 - y0) * p;
  g.save();
  g.shadowColor = col;
  g.shadowBlur = 16;
  for (let i = 0; i < 5; i++) {
    g.globalAlpha = 1 - i * 0.2;
    g.fillStyle = i === 0 ? "#ffffff" : col;
    const q = Math.max(0, p - i * 0.04);
    g.fillRect(Math.round(x0 + (x1 - x0) * q - size / 2), Math.round(y0 + (y1 - y0) * q - size / 2), size, size);
  }
  g.restore();
  void x;
  void y;
}

/** Three heroes (Fantasy set) face three monsters (Monsters set) across the board, near ones larger. They keep slaying
 *  and summoning each other: sword slash, wizard bolt, skeleton bolt. `t` is seconds; one round takes 9 seconds. */
export function drawBattleCast(g: G, w: number, h: number, t: number) {
  const k = h / 260;
  const cyc = 9;
  const u = (i: number) => (((t - i * 3) % cyc) + cyc) % cyc; // time since pair i began
  const modeOf = (uu: number): [Mode, number] =>
    uu < 1.1 ? ["alive", 0] : uu < 1.6 ? ["dying", (uu - 1.1) / 0.5] : uu < 2.8 ? ["gone", 0] : uu < 3.8 ? ["rising", uu - 2.8] : ["alive", 0];
  const ring = (uu: number) => (uu > 2.3 && uu < 4.1 ? Math.min(1, (uu - 2.3) / 0.4, (4.1 - uu) / 0.4) : 0);
  const bobOf = (i: number) => Math.round(Math.max(0, Math.sin(t * 3 + i * 1.3)) * 1.5 * k);

  // Far pair (C): the skeleton shoots the ranger. Mid pair (B): the wizard bolts the vampire. Near pair (A): the warrior slashes the werewolf.
  const rows = [
    { y: h * 0.68, s: 2.3 * k, hx: w * 0.33, mx: w * 0.67 },
    { y: h * 0.8, s: 3.3 * k, hx: w * 0.22, mx: w * 0.78 },
    { y: h * 0.95, s: 4.5 * k, hx: w * 0.12, mx: w * 0.88 },
  ];
  const [far, mid, near] = rows;
  const uC = u(2);
  const uB = u(1);
  const uA = u(0);
  const [mC, pC] = modeOf(uC);
  const [mB, pB] = modeOf(uB);
  const [mA, pA] = modeOf(uA);

  // Far: ranger (victim, hero side) and skeleton (attacker).
  circle(g, far.hx, far.y, far.s * 8, "#ffd966", ring(uC), t);
  actor(g, "ranger", far.hx, far.y - (mC === "alive" ? bobOf(0) : 0), far.s, false, mC, pC);
  actor(g, "skeleton", far.mx, far.y - bobOf(1), far.s, true, "alive", 0, uC > 0.2 && uC < 0.6 ? "#ff4d4d" : undefined);
  if (uC > 0.5 && uC < 1.1) bolt(g, far.mx - far.s * 6, far.y - far.s * 9, far.hx + far.s * 4, far.y - far.s * 8, (uC - 0.5) / 0.6, "#ff4d4d", Math.max(3, Math.round(far.s * 1.6)));

  // Mid: vampire (victim, monster side) and wizard (attacker).
  circle(g, mid.mx, mid.y, mid.s * 8, "#b06cff", ring(uB), t);
  actor(g, "vampire", mid.mx, mid.y - (mB === "alive" ? bobOf(2) : 0), mid.s, true, mB, pB);
  actor(g, "wizard", mid.hx, mid.y - bobOf(3), mid.s, false, "alive", 0, uB > 0.1 && uB < 0.7 ? "#7aa2ff" : undefined);
  if (uB > 0.5 && uB < 1.1) bolt(g, mid.hx + mid.s * 7, mid.y - mid.s * 10, mid.mx - mid.s * 4, mid.y - mid.s * 9, (uB - 0.5) / 0.6, "#7aa2ff", Math.max(3, Math.round(mid.s * 1.6)));

  // Near: werewolf (victim) and warrior (attacker, who lunges).
  circle(g, near.mx, near.y, near.s * 8, "#7dff7a", ring(uA), t);
  actor(g, "werewolf", near.mx, near.y - (mA === "alive" ? bobOf(4) : 0), near.s, true, mA, pA);
  const lunge = uA > 0.3 && uA < 1.4 ? (uA < 0.9 ? smooth((uA - 0.3) / 0.6) : 1 - smooth((uA - 0.9) / 0.5)) : 0;
  actor(g, "warrior", near.hx, near.y - bobOf(5), near.s, false, "alive", 0, undefined, Math.round(lunge * (near.mx - near.hx) * 0.4));
  if (uA > 0.85 && uA < 1.25) {
    const sx = near.hx + (near.mx - near.hx) * 0.4 + near.s * 8;
    g.save();
    g.strokeStyle = "#ffffff";
    g.shadowColor = "#cfe8ff";
    g.shadowBlur = 12;
    g.lineWidth = Math.max(3, near.s * 0.7);
    g.globalAlpha = 1 - (uA - 0.85) / 0.4;
    g.beginPath();
    g.arc(sx, near.y - near.s * 9, near.s * 7, -1.2 + (uA - 0.85) * 3, 0.9 + (uA - 0.85) * 3);
    g.stroke();
    g.restore();
  }
}

/** Mist over a scene: the forgotten, unranked guest door. */
export function drawMist(g: G, w: number, h: number) {
  g.fillStyle = "rgba(120,130,150,.62)";
  g.fillRect(0, 0, w, h);
  for (let f = 0; f < 14; f++) {
    g.fillStyle = "rgba(210,220,235,.14)";
    g.beginPath();
    g.ellipse(rnd(f) * w, h * (0.3 + rnd(f + 4) * 0.65), 60 * (h / 260), 16 * (h / 260), 0, 0, 7);
    g.fill();
  }
}

/** The crow with the knife, in flight across the sky. `t` is in seconds; the crow crosses about every 22 seconds. */
export function drawCrow(g: G, w: number, h: number, t: number) {
  const k = h / 260;
  const cell = Math.max(2, Math.round(3 * k));
  const phase = (t % 22) / 22;
  const cx = w * (1.12 - phase * 1.24);
  const cy = h * 0.2 + Math.sin(t * 1.3) * h * 0.04;
  const flap = Math.floor(t * 6) % 2 === 0;
  const body = ["....bb....", "..bbbbbb..", ".bbwbbbbbb", ".byybbbbbb", "..bbbbbb..", "...bbb...."];
  const pal: Record<string, string> = { b: "#15151c", w: "#e8e8e8", y: "#e0a030" };
  g.save();
  g.fillStyle = "#15151c";
  g.beginPath();
  if (flap) {
    g.moveTo(cx - 2 * cell, cy - cell);
    g.lineTo(cx + 2 * cell, cy - 8 * cell);
    g.lineTo(cx + 6 * cell, cy - 3 * cell);
    g.lineTo(cx + 3 * cell, cy + cell);
    g.fill();
    g.beginPath();
    g.moveTo(cx - 2 * cell, cy - cell);
    g.lineTo(cx - 6 * cell, cy - 7 * cell);
    g.lineTo(cx - 2 * cell, cy - 3 * cell);
    g.fill();
  } else {
    g.moveTo(cx - 2 * cell, cy);
    g.lineTo(cx + 2 * cell, cy + 6 * cell);
    g.lineTo(cx + 6 * cell, cy + 2 * cell);
    g.lineTo(cx + 3 * cell, cy - cell);
    g.fill();
    g.beginPath();
    g.moveTo(cx - 2 * cell, cy);
    g.lineTo(cx - 6 * cell, cy + 5 * cell);
    g.lineTo(cx - 2 * cell, cy + 2 * cell);
    g.fill();
  }
  body.forEach((row, j) =>
    [...row].forEach((ch, i) => {
      if (pal[ch]) {
        g.fillStyle = pal[ch];
        g.fillRect(Math.round(cx + (i - 5) * cell), Math.round(cy + (j - 3) * cell), cell, cell);
      }
    }),
  );
  // The knife in its beak.
  g.fillStyle = "#d8dde6";
  g.beginPath();
  g.moveTo(cx - 5 * cell, cy - 0.5 * cell);
  g.lineTo(cx - 10 * cell, cy - 3 * cell);
  g.lineTo(cx - 10 * cell, cy - 1.4 * cell);
  g.lineTo(cx - 5 * cell, cy + 0.4 * cell);
  g.fill();
  g.fillStyle = "#8a5a34";
  g.fillRect(cx - 5.4 * cell, cy - 0.6 * cell, 1.7 * cell, 1.3 * cell);
  g.restore();
}
