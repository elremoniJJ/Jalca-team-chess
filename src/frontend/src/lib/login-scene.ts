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

type Def = { rows: string[]; pal: Record<string, string> };

/** A tall crocodile standing on two legs, its head turned left or right in profile (jaws shut or open), or to the front. */
function crocRows(head: "L" | "LO" | "R" | "RO" | "C"): string[] {
  const W = 28;
  const H = 32;
  const m: string[][] = Array.from({ length: H }, () => Array(W).fill("."));
  const P = (x: number, y: number, w: number, h: number, ch: string, mirror = false) => {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) {
        const xx = mirror ? W - 1 - i : i;
        if (m[j] && xx >= 0 && xx < W) m[j][xx] = ch;
      }
  };
  // tail curling out behind
  P(19, 22, 4, 3, "g");
  P(22, 24, 3, 2, "g");
  P(24, 25, 3, 2, "g");
  P(26, 26, 2, 1, "g");
  P(21, 21, 1, 1, "d");
  P(24, 24, 1, 1, "d");
  // torso, belly and scutes
  P(9, 13, 11, 10, "g");
  P(11, 14, 7, 9, "b");
  P(11, 17, 7, 1, "x");
  P(11, 20, 7, 1, "x");
  for (const y of [14, 17, 20]) {
    P(8, y, 1, 2, "d");
    P(20, y, 1, 2, "d");
  }
  // arms and claws
  P(5, 14, 4, 3, "g");
  P(4, 16, 3, 4, "g");
  P(3, 20, 1, 1, "w");
  P(5, 20, 1, 1, "w");
  P(5, 14, 4, 3, "g", true);
  P(4, 16, 3, 4, "g", true);
  P(3, 20, 1, 1, "w", true);
  P(5, 20, 1, 1, "w", true);
  // legs and feet
  P(10, 23, 4, 6, "g");
  P(15, 23, 4, 6, "g");
  P(8, 29, 6, 2, "g");
  P(15, 29, 6, 2, "g");
  for (const x of [8, 10, 12, 15, 17, 19]) P(x, 31, 1, 1, "w");
  // neck
  P(11, 9, 6, 5, "g");
  // head
  if (head === "C") {
    P(11, 2, 6, 7, "g");
    P(11, 1, 2, 2, "g");
    P(15, 1, 2, 2, "g");
    P(11, 1, 1, 1, "y");
    P(16, 1, 1, 1, "y");
    P(12, 1, 1, 1, "k");
    P(15, 1, 1, 1, "k");
    P(12, 6, 4, 3, "g");
    P(13, 6, 1, 1, "n");
    P(15, 6, 1, 1, "n");
    P(12, 8, 1, 1, "w");
    P(15, 8, 1, 1, "w");
  } else {
    const mir = head[0] === "R";
    const open = head.endsWith("O");
    const Q = (x: number, y: number, w: number, h: number, ch: string) => P(x, y, w, h, ch, mir);
    Q(11, 2, 7, 7, "g");
    Q(12, 1, 3, 2, "g");
    Q(12, 1, 3, 1, "d");
    Q(12, 2, 1, 1, "y");
    Q(11, 2, 1, 1, "k");
    Q(1, 4, 10, 3, "g");
    Q(1, 4, 1, 1, "n");
    if (open) {
      for (const x of [2, 4, 6, 8]) Q(x, 7, 1, 1, "w");
      Q(2, 8, 9, 2, "r");
      for (const x of [3, 5, 7]) Q(x, 9, 1, 1, "w");
      Q(2, 10, 9, 2, "g");
      Q(3, 11, 7, 1, "b");
      Q(10, 8, 3, 4, "g");
    } else {
      Q(2, 7, 9, 2, "g");
      for (const x of [2, 4, 6, 8]) Q(x, 7, 1, 1, "w");
      Q(3, 8, 7, 1, "b");
    }
  }
  return m.map((r) => r.join(""));
}

/** A bear in the far distance: walking on four legs (facing left), or reared up with claws raised. */
function bearRows(up: boolean): string[] {
  const W = up ? 20 : 24;
  const H = up ? 24 : 16;
  const m: string[][] = Array.from({ length: H }, () => Array(W).fill("."));
  const P = (x: number, y: number, w: number, h: number, ch: string) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (m[j] && i < W) m[j][i] = ch;
  };
  if (!up) {
    P(6, 4, 14, 8, "a");
    P(7, 3, 6, 2, "a");
    P(0, 4, 7, 6, "a");
    P(0, 7, 4, 3, "c");
    P(0, 7, 1, 1, "k");
    P(3, 5, 1, 1, "k");
    P(5, 2, 2, 2, "a");
    P(8, 12, 2, 3, "d");
    P(13, 12, 2, 3, "d");
    P(4, 12, 3, 4, "a");
    P(16, 12, 3, 4, "a");
    P(3, 15, 5, 1, "d");
    P(15, 15, 5, 1, "d");
    P(20, 5, 2, 2, "a");
  } else {
    P(4, 6, 9, 9, "a");
    P(3, 0, 7, 6, "a");
    P(0, 3, 4, 3, "c");
    P(0, 3, 1, 1, "k");
    P(4, 2, 1, 1, "k");
    P(8, 0, 2, 2, "a");
    P(1, 5, 2, 1, "r");
    P(1, 7, 4, 3, "a");
    P(0, 4, 2, 4, "a");
    P(0, 3, 1, 1, "w");
    P(1, 3, 1, 1, "w");
    P(13, 8, 3, 5, "d");
    P(4, 15, 4, 6, "a");
    P(9, 15, 4, 6, "a");
    P(3, 21, 5, 2, "d");
    P(9, 21, 5, 2, "d");
  }
  return m.map((r) => r.join(""));
}
const BEAR_PAL = { a: "#6b4a2e", d: "#4a3220", c: "#a98056", k: "#111111", w: "#ffffff", r: "#8a2a2a" };
const CROC_PAL = { g: "#4f9a3c", d: "#2e5f2a", b: "#d6e2a0", x: "#a9bb78", w: "#ffffff", y: "#f4d03f", k: "#111111", r: "#8a2a2a", n: "#1d3d1c" };
const CUSTOM: Record<string, Def> = {
  "croc-L": { rows: crocRows("L"), pal: CROC_PAL },
  "croc-LO": { rows: crocRows("LO"), pal: CROC_PAL },
  "croc-R": { rows: crocRows("R"), pal: CROC_PAL },
  "croc-RO": { rows: crocRows("RO"), pal: CROC_PAL },
  "croc-C": { rows: crocRows("C"), pal: CROC_PAL },
  "bear-walk": { rows: bearRows(false), pal: BEAR_PAL },
  "bear-up": { rows: bearRows(true), pal: BEAR_PAL },
};
const defOf = (name: string): Def | undefined => SPRITES[name] ?? CUSTOM[name];

function spriteCanvas(name: string) {
  const hit = spriteCache.get(name);
  if (hit) return hit;
  const d = defOf(name) as Def;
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
  if (!defOf(name)) return;
  blit(g, spriteCanvas(name).c, x, y, Math.max(1, Math.round(s)), flip, glow);
};

const dancerFrames: HTMLCanvasElement[] = [];
function dancerFrame(t: number): HTMLCanvasElement {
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
  return dancerFrames[Math.floor(t / 0.19) % 8];
}

let jerryCv: HTMLCanvasElement | null = null;
/** Jerry, shirtless, in jeans. `blood` (0..1) paints cuts on his face and chest; `fist` (0..1) throws a punch to the right. */
function jerry(g: G, x: number, y: number, s: number, blood = 0, fist = 0, bob = 0) {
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
  const yy = y - bob;
  blit(g, jerryCv, x, yy + 2 * k, k, false);
  const px = (i: number, j: number, w2 = 1, h2 = 1) => g.fillRect(Math.round(x - 15 * k + i * k), Math.round(yy - 31 * k + j * k), w2 * k, h2 * k);
  if (fist > 0) {
    g.fillStyle = "#e3a982";
    const len = Math.round(2 + fist * 4);
    px(19, 25, len, 2);
    g.fillStyle = "#c98a63";
    px(19 + len - 1, 24, 2, 3);
  }
  if (blood > 0) {
    g.save();
    g.globalAlpha = Math.min(1, blood);
    g.fillStyle = "#b3121c";
    for (const [i, j] of [[14, 19], [13, 22], [16, 22], [15, 20], [12, 25], [13, 26], [15, 25], [16, 27], [17, 26], [18, 25], [14, 27], [12, 27]]) px(i, j);
    g.fillStyle = "#d82230";
    for (const [i, j] of [[14, 20], [13, 23], [17, 24], [18, 27], [13, 28]]) px(i, j);
    g.restore();
  }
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

/** Jerry and the bear. Every 24 s a bear shows up by the far houses; Jerry walks out and punches it twice, the bear
 *  rears and swipes him, and he runs back bleeding to his friends. The blood clears in time to be fine for a good while. */
const BEAR_PERIOD = 24;
function bearAndJerry(g: G, w: number, h: number, t: number) {
  const k = h / 260;
  const fy = h * 0.9;
  const u = t % BEAR_PERIOD;
  const homeX = w * 0.05;
  const spotX = w * 0.44;
  const spotY = h * 0.655;
  const bearX0 = w * 0.53;
  const bearY = h * 0.645;
  // Bear: walks in 0..1, stands, rears 4.2, swipes 4.8, walks off 8..9.
  const inP = Math.min(1, u / 1);
  const outP = Math.max(0, Math.min(1, (u - 8) / 1));
  const alpha = u < 9 ? Math.min(inP, 1 - outP) : 0;
  const bx = bearX0 + w * 0.1 * (1 - inP) + w * 0.1 * outP;
  const rearing = false; // the bear swipes from all fours
  const lunge = u >= 4.7 && u < 5.3 ? -Math.sin(((u - 4.7) / 0.6) * Math.PI) * 5 * k : 0;
  // Jerry's walk out (1..3), fight (3..5.3), run home (5.3..6.5).
  let jx = homeX;
  let jy = fy;
  let js = 3 * k;
  let fist = 0;
  let flinch = 0;
  let bob = 0;
  if (u >= 1 && u < 3) {
    const p = smooth((u - 1) / 2);
    jx = homeX + (spotX - homeX) * p;
    jy = fy + (spotY - fy) * p;
    js = (3 - 1.8 * p) * k;
    bob = Math.round(Math.abs(Math.sin(u * 9)) * k);
  } else if (u >= 3 && u < 5.3) {
    jx = spotX;
    jy = spotY;
    js = 1.2 * k;
    const punch = (a: number) => (u >= a && u < a + 0.3 ? Math.sin(((u - a) / 0.3) * Math.PI) : 0);
    fist = Math.max(punch(3.2), punch(3.8));
    if (u >= 5.0) flinch = -Math.round(2 * k);
  } else if (u >= 5.3 && u < 6.5) {
    const p = smooth((u - 5.3) / 1.2);
    jx = spotX + (homeX - spotX) * p;
    jy = spotY + (fy - spotY) * p;
    js = (1.2 + 1.8 * p) * k;
    bob = Math.round(Math.abs(Math.sin(u * 16)) * 1.5 * k);
  } else {
    bob = u > 6.5 ? 0 : 0;
  }
  const blood = u < 5.0 ? 0 : u < 8.0 ? 1 : Math.max(0, 1 - (u - 8) / 3.5);
  if (alpha > 0) {
    g.save();
    g.globalAlpha = alpha;
    const shake = u >= 3.2 && u < 4.1 ? Math.round(Math.sin(u * 50) * k) : 0;
    sprite(g, rearing ? "bear-up" : "bear-walk", bx + shake + lunge, bearY, 1.5 * k);
    if (u >= 4.2 && u < 4.8) {
      g.fillStyle = "#ff3030";
      g.font = `bold ${Math.round(9 * k)}px sans-serif`;
      g.textAlign = "center";
      g.fillText("!", bx + 4 * k, bearY - 14 * k);
    }
    g.restore();
    // Two hits land: little star bursts. The swipe: a claw arc, then drops.
    for (const a of [3.35, 3.95]) {
      if (u >= a && u < a + 0.25) {
        g.fillStyle = "#ffe066";
        const r = (u - a) * 20 * k;
        for (let i = 0; i < 6; i++) g.fillRect(Math.round(spotX + 6 * k + Math.cos(i * 1.05) * r * 0.6), Math.round(spotY - 11 * k + Math.sin(i * 1.05) * r * 0.6), Math.max(2, Math.round(k * 1.5)), Math.max(2, Math.round(k * 1.5)));
      }
    }
    if (u >= 4.8 && u < 5.2) {
      g.save();
      g.strokeStyle = "#ffffff";
      g.lineWidth = Math.max(2, 1.5 * k);
      g.globalAlpha = 1 - (u - 4.8) / 0.4;
      g.beginPath();
      g.arc(spotX + 8 * k, spotY - 11 * k, 6 * k, -1 + (u - 4.8) * 4, 1 + (u - 4.8) * 4);
      g.stroke();
      g.restore();
    }
  }
  jerry(g, jx + flinch, jy, js, blood, fist, bob + (u < 1 || u >= 6.5 ? Math.round(Math.max(0, Math.sin(t * 3)) * 1.5 * k) : 0));
}

/** One clock shared by every arch, so the dancer can leave Quest and appear in Battle. */
const T0 = typeof performance === "undefined" ? 0 : performance.now();
export const loginClock = () => (performance.now() - T0) / 1000;

/** The far-away hot-air balloon, drifting very slowly (about two and a half minutes to cross) and bobbing. */
export function drawBalloon(g: G, w: number, h: number, t: number, tod: Tod) {
  const k = h / 260;
  const dim = dimOf(tod);
  const C = (r: number, gg: number, b: number) => `rgb(${(r * dim) | 0},${(gg * dim) | 0},${(b * dim) | 0})`;
  const bx = w * (-0.08 + (((t + 60) / 160) % 1) * 1.16);
  const by = h * 0.27 + Math.sin(t * 0.5) * h * 0.012;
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
}

/** The battle's story, as one 32-second round (see the comments in drawBattleCast). */
const CYCLE = 32;
/** When the go-go dancer is away from Quest, calling her to the Battle arena. */
const DANCER_AWAY: [number, number] = [20.8, 28.0];

/** The cast, spread along the meadow, each idling in its own rhythm; `t` is seconds. The dancer dances,
 *  unless the Battle arena has called her away. The crocodile now and then opens its jaws. */
export function drawQuestCast(g: G, w: number, h: number, t: number, female = false) {
  const k = h / 260;
  const fy = h * 0.9;
  const tc = t % CYCLE;
  const hop = (i: number, amp = 1.5) => Math.round(Math.max(0, Math.sin(t * 3 + i * 1.7)) * amp * k);
  bearAndJerry(g, w, h, t);
  const cp = t % 5;
  const pose = cp < 2.3 ? (cp > 0.7 && cp < 1.7 ? "croc-LO" : "croc-L") : cp < 2.5 || (cp >= 4.8) ? "croc-C" : cp > 3.2 && cp < 4.2 ? "croc-RO" : "croc-R";
  sprite(g, pose, w * 0.2, fy + 4, 2.7 * k);
  sprite(g, female ? "quest-heroine" : "quest-hero", w * 0.42, fy + 4 - hop(2), 3.4 * k);
  if (female) ratKingInLove(g, w * 0.59, fy, 4 * k, t);
  else sprite(g, "rat-king", w * 0.59, fy - hop(3), 4 * k, true);
  sprite(g, "bot-unchained", w * 0.76, fy + 2 - hop(4), 3.3 * k, true, "#ff4d4d");
  const dx = w * 0.915;
  const dy = fy + 2;
  const ds = 2.2 * k;
  if (tc < DANCER_AWAY[0] || tc >= DANCER_AWAY[1] + 1) {
    blit(g, dancerFrame(t), dx, dy, Math.max(1, Math.round(ds)), false, "#ff3da8");
  } else if (tc < DANCER_AWAY[0] + 0.4) {
    const p = (tc - DANCER_AWAY[0]) / 0.4;
    g.save();
    g.globalAlpha = 1 - p;
    blit(g, dancerFrame(t), dx, dy - p * 8 * k, Math.max(1, Math.round(ds)), false, "#ff3da8");
    g.restore();
    flash(g, dx, dy - 14 * k, 16 * k * (0.5 + p), 1 - p);
  } else if (tc >= DANCER_AWAY[1]) {
    const p = Math.min(1, (tc - DANCER_AWAY[1]) / 1);
    const sc = Math.max(1, Math.round(ds));
    g.save();
    g.beginPath();
    g.rect(dx - 40 * sc, dy - 60 * sc, 80 * sc, 60 * sc + sc);
    g.clip();
    blit(g, dancerFrame(t), dx, dy + (1 - smooth(p)) * 56 * sc, sc, false, "#ff3da8");
    g.restore();
    flash(g, dx, dy - 14 * k, 18 * k * (1 - p * 0.5), 0.7 * (1 - p));
  }
}

const HEART = ["01010", "11111", "01110", "00100"];
function heart(g: G, cx: number, cy: number, p: number, color: string) {
  g.fillStyle = color;
  for (let j = 0; j < HEART.length; j++)
    for (let i = 0; i < 5; i++) if (HEART[j][i] === "1") g.fillRect(Math.round(cx + (i - 2) * p), Math.round(cy + (j - 1) * p), p, p);
}

/**
 * The Rat King, when the heroine is chosen: he falls in love. He dances (whole-pixel hops and side steps, so the
 * sprite never tears), hearts beat in his eyes, and a few float up from his crown.
 */
function ratKingInLove(g: G, x: number, fy: number, s: number, t: number) {
  const sc = Math.max(1, Math.round(s));
  const beat = Math.floor(t * 3);
  const flip = beat % 2 === 0;
  const side = (beat % 4 < 2 ? -1 : 1) * sc;
  const hop = Math.round(Math.abs(Math.sin(t * 6)) * 3) * sc;
  const bx = x + side;
  const by = fy - hop;
  sprite(g, "rat-king", bx, by, sc, flip);
  // Hearts where the eyes are (the red 'e' pixels of the face row).
  const d = defOf("rat-king") as Def;
  const { c } = spriteCanvas("rat-king");
  const W2 = c.width * sc;
  const H2 = c.height * sc;
  const top = Math.round(by) - Math.round(H2) + sc;
  const faceRow = d.rows.findIndex((r) => /ek.*ke/.test(r));
  const pulse = Math.sin(t * 9) > 0 ? "#ff4d8d" : "#ff8fb8";
  const p = Math.max(1, Math.round(sc / 2));
  for (let i = 0; i < (d.rows[faceRow] || "").length; i++) {
    if (d.rows[faceRow][i] !== "e") continue;
    const left = flip ? Math.round(bx) + Math.round(W2 / 2) - (i + 2) * sc : Math.round(bx) - Math.round(W2 / 2) + (i + 1) * sc;
    heart(g, left + sc / 2, top + (faceRow + 1) * sc + sc / 2, p, pulse);
  }
  // A few hearts drift up and fade.
  for (let n = 0; n < 3; n++) {
    const ph = (t * 0.7 + n / 3) % 1;
    g.save();
    g.globalAlpha = Math.max(0, 1 - ph);
    heart(g, Math.round(bx + (n - 1) * 5 * sc + Math.sin(ph * 6 + n) * sc), Math.round(top - ph * 18 * sc), p + 1, "#ff6fa8");
    g.restore();
  }
}

/** A quick golden shimmer where the Quest hero stands, as the hero changes between male and female (p goes 0..1). */
export function drawHeroSwap(g: G, w: number, h: number, p: number) {
  if (p <= 0 || p >= 1) return;
  const k = h / 260;
  const x = w * 0.42;
  const y = h * 0.9 + 4 - 14 * k;
  flash(g, x, y, 22 * k * (0.4 + p), 0.8 * (1 - p));
  g.fillStyle = "#ffe9a0";
  for (let i = 0; i < 8; i++) g.fillRect(Math.round(x + Math.cos(i * 0.8) * 20 * k * p), Math.round(y + Math.sin(i * 0.8) * 24 * k * p - p * 6 * k), Math.max(2, Math.round(2 * k)), Math.max(2, Math.round(2 * k)));
}

function flash(g: G, x: number, y: number, r: number, a: number) {
  if (a <= 0) return;
  g.save();
  g.globalAlpha = a;
  g.fillStyle = "#ffd1ec";
  g.shadowColor = "#ff3da8";
  g.shadowBlur = 20;
  g.beginPath();
  g.arc(x, y, Math.max(1, r), 0, 7);
  g.fill();
  g.restore();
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
type Src = { c: HTMLCanvasElement; cols: string[] };
const spriteSrc = (name: string): Src => ({ c: spriteCanvas(name).c, cols: Object.values((defOf(name) as Def).pal) });

/** One fighter: alive, bursting into pixels, gone, or rising out of a summoning circle. `dx` slides it sideways. */
function actorSrc(g: G, src: Src, x: number, y: number, s0: number, flip: boolean, mode: Mode, p: number, glow?: string, dx = 0) {
  const s = Math.max(1, Math.round(s0));
  const W = src.c.width * s;
  const H = src.c.height * s;
  if (mode === "gone") return;
  const X = x + dx;
  g.fillStyle = "rgba(0,0,0,.35)";
  g.beginPath();
  g.ellipse(X, y, W * 0.42, W * 0.1, 0, 0, 7);
  g.fill();
  if (mode === "alive") {
    blit(g, src.c, X, y, s, flip, glow);
    return;
  }
  if (mode === "dying") {
    g.save();
    g.globalAlpha = Math.max(0, 1 - p * 1.4);
    blit(g, src.c, X, y - p * 6 * s, s, flip, glow);
    g.restore();
    if (p < 0.3) {
      g.fillStyle = `rgba(255,255,255,${0.85 * (1 - p / 0.3)})`;
      g.beginPath();
      g.arc(X, y - H * 0.5, W * (0.35 + p), 0, 7);
      g.fill();
    }
    for (let n = 0; n < 26; n++) {
      const px = X + (rnd(n + 3) - 0.5) * W * (0.5 + p * 1.8);
      const py = y - H * (0.15 + rnd(n + 9) * 0.7) * (0.6 + p) + p * p * H * 0.5;
      g.save();
      g.globalAlpha = Math.max(0, 1 - p);
      g.fillStyle = src.cols[n % src.cols.length];
      g.fillRect(Math.round(px), Math.round(py), s, s);
      g.restore();
    }
    return;
  }
  g.save();
  g.beginPath();
  g.rect(X - W, y - H * 2, W * 2, H * 2 + s);
  g.clip();
  blit(g, src.c, X, y + (1 - smooth(p)) * H, s, flip, glow);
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
}

/** A wind spell: three curling streaks sweep from caster to victim. */
function wind(g: G, x0: number, y0: number, x1: number, y1: number, p: number, s: number) {
  g.save();
  g.strokeStyle = "#dff6ff";
  g.shadowColor = "#7fd8ff";
  g.shadowBlur = 10;
  g.lineWidth = Math.max(2, s * 0.5);
  g.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const q = Math.max(0, Math.min(1, p - i * 0.07));
    const x = x0 + (x1 - x0) * q;
    const y = y0 + (y1 - y0) * q + (i - 1) * s * 4;
    g.globalAlpha = 0.9 - i * 0.2;
    g.beginPath();
    g.arc(x, y, s * 3, 3.4, 3.4 + 4.6);
    g.stroke();
    g.beginPath();
    g.moveTo(x - s * 10, y + s);
    g.lineTo(x - s * 3, y + s);
    g.stroke();
  }
  g.restore();
}

/** A disease hex: a sickly green bolt shedding bubbles. */
function hex(g: G, x0: number, y0: number, x1: number, y1: number, p: number, s: number) {
  bolt(g, x0, y0, x1, y1, p, "#7dff3a", Math.max(3, Math.round(s * 1.6)));
  g.save();
  g.fillStyle = "#b6ff6a";
  for (let i = 0; i < 6; i++) {
    const q = Math.max(0, p - i * 0.05);
    g.globalAlpha = 0.8 - i * 0.1;
    g.beginPath();
    g.arc(x0 + (x1 - x0) * q, y0 + (y1 - y0) * q + Math.sin(i * 2 + p * 10) * s * 3, Math.max(1.5, s * (1.2 - i * 0.12)), 0, 7);
    g.fill();
  }
  g.restore();
}

function hearts(g: G, x: number, y: number, s: number, t: number) {
  g.save();
  g.fillStyle = "#ff5fae";
  g.font = `${Math.max(8, Math.round(s * 4))}px serif`;
  g.textAlign = "center";
  for (let i = 0; i < 3; i++) {
    const q = (t * 0.7 + i / 3) % 1;
    g.globalAlpha = 1 - q;
    g.fillText("♥", x + Math.sin(q * 6 + i * 2) * s * 5, y - q * s * 16);
  }
  g.restore();
}

type Win = [number, number, number, number]; // dying starts, dying ends, gone ends, risen
function modeAt(tc: number, wins: Win[]): [Mode, number] {
  for (const [a, b, c, d] of wins) {
    if (tc >= a && tc < b) return ["dying", (tc - a) / (b - a)];
    if (tc >= b && tc < c) return ["gone", 0];
    if (tc >= c && tc < d) return ["rising", (tc - c) / (d - c)];
  }
  return ["alive", 0];
}
const ringAt = (tc: number, wins: Win[]) => {
  let a = 0;
  for (const [, , c, d] of wins) if (tc > c - 0.5 && tc < d + 0.3) a = Math.max(a, Math.min(1, (tc - (c - 0.5)) / 0.4, (d + 0.3 - tc) / 0.4));
  return a;
};
const within = (tc: number, a: number, b: number) => tc >= a && tc < b;

/**
 * Three heroes (Fantasy set) face three monsters (Monsters set) across the board, near ones larger. A 32-second round:
 *  0 the warrior slashes the werewolf;  4 the wizard bolts the vampire;  8 the skeleton shoots the ranger;
 *  12 the ranger's wind blows the werewolf away;  16 the vampire's disease hex sickens and fells the warrior;
 *  20 the wizard calls the go-go dancer (small) from Quest. She dances by the vampire, who turns on the monsters and
 *  fells the werewolf; the skeleton walks down the board, punches the vampire, who falls back; the dancer goes home,
 *  the skeleton walks back and the vampire stands up again.
 */
export function drawBattleCast(g: G, w: number, h: number, t: number) {
  const k = h / 260;
  const tc = t % CYCLE;
  const bobOf = (i: number) => Math.round(Math.max(0, Math.sin(t * 3 + i * 1.3)) * 1.5 * k);
  const far = { y: h * 0.68, s: 2.3 * k, hx: w * 0.33, mx: w * 0.67 };
  const mid = { y: h * 0.8, s: 3.3 * k, hx: w * 0.22, mx: w * 0.78 };
  const near = { y: h * 0.95, s: 4.5 * k, hx: w * 0.12, mx: w * 0.88 };

  const wWar: Win[] = [[17.9, 18.4, 19.4, 20.4]];
  const wWolf: Win[] = [[1.1, 1.6, 2.8, 3.8], [13.1, 13.6, 14.8, 15.8], [23.9, 24.4, 26.4, 27.4]];
  const wVamp: Win[] = [[5.1, 5.6, 6.8, 7.8]];
  const wRanger: Win[] = [[9.1, 9.6, 10.8, 11.8]];
  const [mWar, pWar] = modeAt(tc, wWar);
  const [mWolf, pWolf] = modeAt(tc, wWolf);
  const [mVamp, pVamp] = modeAt(tc, wVamp);
  const [mRan, pRan] = modeAt(tc, wRanger);

  const charmed = within(tc, 22.6, 26.9);
  // The charmed vampire is punched by the skeleton, falls back, and later stands up again.
  const fall = tc < 26.9 ? 0 : tc < 27.4 ? (tc - 26.9) / 0.5 : tc < 29.0 ? 1 : tc < 29.8 ? 1 - (tc - 29.0) / 0.8 : 0;
  // The skeleton walks down the middle of the board to the vampire's row, punches, and walks back.
  const walkIn = smooth(Math.max(0, Math.min(1, (tc - 24.6) / 2.0)));
  const walkOut = smooth(Math.max(0, Math.min(1, (tc - 28.4) / 1.8)));
  const sk = tc < 24.6 ? 0 : tc < 28.4 ? walkIn : 1 - walkOut;
  const skX = far.mx + (mid.mx - mid.s * 14 - far.mx) * sk;
  const skY = far.y + (mid.y - far.y) * sk;
  const skS = far.s + (mid.s - far.s) * sk;
  const sick = within(tc, 17.1, 17.9);
  const windBlow = mWolf === "dying" && within(tc, 13.1, 13.6);

  // Summoning circles under the fallen.
  circle(g, far.hx, far.y, far.s * 8, "#ffd966", ringAt(tc, wRanger), t);
  circle(g, mid.mx, mid.y, mid.s * 8, "#b06cff", ringAt(tc, wVamp), t);
  circle(g, near.mx, near.y, near.s * 8, "#7dff7a", ringAt(tc, wWolf), t);
  circle(g, near.hx, near.y, near.s * 8, "#ffe27a", ringAt(tc, wWar), t);
  // The dancer's summoning circle, beside the vampire.
  const dX = mid.mx - mid.s * 11;
  circle(g, dX, mid.y, mid.s * 7, "#ff3da8", within(tc, 20.4, 22.4) ? Math.min(1, (tc - 20.4) / 0.4, (22.4 - tc) / 0.5) : 0, t);

  // Far row.
  actorSrc(g, spriteSrc("ranger"), far.hx, far.y - (mRan === "alive" ? bobOf(0) : 0), far.s, false, mRan, pRan);
  const skWalking = tc >= 24.6 && tc < 30.2;
  const skStep = skWalking && sk > 0 && sk < 1 ? Math.round(Math.abs(Math.sin(t * 9)) * k) : 0;
  actorSrc(g, spriteSrc("skeleton"), skX, skY - (skWalking ? skStep : bobOf(1)), skS, !skWalking, "alive", 0, within(tc, 8.2, 8.6) ? "#ff4d4d" : undefined);
  // Mid row.
  if (fall > 0 && mVamp === "alive") {
    const vs = Math.max(1, Math.round(mid.s));
    const vc = spriteCanvas("vampire").c;
    g.fillStyle = "rgba(0,0,0,.35)";
    g.beginPath();
    g.ellipse(mid.mx, mid.y, vc.width * vs * 0.42, vc.width * vs * 0.1, 0, 0, 7);
    g.fill();
    g.save();
    g.translate(mid.mx + fall * mid.s * 3, mid.y);
    g.rotate(fall * 1.35);
    blit(g, vc, 0, 0, vs, !charmed && false);
    g.restore();
  } else {
    actorSrc(g, spriteSrc("vampire"), mid.mx, mid.y - (mVamp === "alive" ? bobOf(2) : 0), mid.s, !charmed, mVamp, pVamp, charmed ? "#ff5fae" : within(tc, 16.1, 16.7) ? "#7dff3a" : undefined);
  }
  actorSrc(g, spriteSrc("wizard"), mid.hx, mid.y - bobOf(3), mid.s, false, "alive", 0, within(tc, 4.1, 4.7) ? "#7aa2ff" : within(tc, 20, 20.8) ? "#ff5fae" : undefined);
  // The go-go dancer, called from Quest.
  if (tc >= 21.0 && tc < 27.8) {
    const src: Src = { c: dancerFrame(t), cols: ["#ff3da8", "#ffd1e8", "#ffffff", "#7a3cff"] };
    const ds = mid.s * 0.5;
    if (tc < 21.8) actorSrc(g, src, dX, mid.y, ds, false, "rising", (tc - 21.0) / 0.8, "#ff3da8");
    else if (tc < 27.4) actorSrc(g, src, dX + Math.round(Math.sin(t * 2.5) * mid.s * 2), mid.y, ds, false, "alive", 0, "#ff3da8");
    else actorSrc(g, src, dX, mid.y, ds, false, "dying", (tc - 27.4) / 0.4, "#ff3da8");
  }
  if (charmed) hearts(g, mid.mx, mid.y - mid.s * 17, mid.s, t);
  // Near row.
  const wolfLunge = 0;
  actorSrc(g, spriteSrc("werewolf"), near.mx, near.y - (mWolf === "alive" ? bobOf(4) : 0), near.s, true, mWolf, pWolf, undefined, windBlow ? Math.round(pWolf * near.s * 10) : wolfLunge);
  const lunge = within(tc, 0.3, 1.4) ? (tc < 0.9 ? smooth((tc - 0.3) / 0.6) : 1 - smooth((tc - 0.9) / 0.5)) : 0;
  const shake = sick ? Math.round(Math.sin(t * 40) * near.s * 0.5) : 0;
  actorSrc(g, spriteSrc("warrior"), near.hx, near.y - (mWar === "alive" ? bobOf(5) : 0), near.s, false, mWar, pWar, sick || within(tc, 17.9, 18.4) ? "#7dff3a" : undefined, Math.round(lunge * (near.mx - near.hx) * 0.4) + shake);

  // Spell effects, over the fighters.
  if (within(tc, 0.85, 1.25)) {
    const sx = near.hx + (near.mx - near.hx) * 0.4 + near.s * 8;
    g.save();
    g.strokeStyle = "#ffffff";
    g.shadowColor = "#cfe8ff";
    g.shadowBlur = 12;
    g.lineWidth = Math.max(3, near.s * 0.7);
    g.globalAlpha = 1 - (tc - 0.85) / 0.4;
    g.beginPath();
    g.arc(sx, near.y - near.s * 9, near.s * 7, -1.2 + (tc - 0.85) * 3, 0.9 + (tc - 0.85) * 3);
    g.stroke();
    g.restore();
  }
  if (within(tc, 4.5, 5.1)) bolt(g, mid.hx + mid.s * 7, mid.y - mid.s * 10, mid.mx - mid.s * 4, mid.y - mid.s * 9, (tc - 4.5) / 0.6, "#7aa2ff", Math.max(3, Math.round(mid.s * 1.6)));
  if (within(tc, 8.5, 9.1)) bolt(g, far.mx - far.s * 6, far.y - far.s * 9, far.hx + far.s * 4, far.y - far.s * 8, (tc - 8.5) / 0.6, "#ff4d4d", Math.max(3, Math.round(far.s * 1.6)));
  if (within(tc, 12.5, 13.1)) wind(g, far.hx + far.s * 6, far.y - far.s * 9, near.mx - near.s * 4, near.y - near.s * 9, (tc - 12.5) / 0.6, near.s);
  if (within(tc, 16.5, 17.1)) hex(g, mid.mx - mid.s * 6, mid.y - mid.s * 10, near.hx + near.s * 4, near.y - near.s * 9, (tc - 16.5) / 0.6, mid.s);
  if (sick) {
    g.save();
    g.fillStyle = "#9dff5a";
    for (let i = 0; i < 5; i++) {
      const q = (t * 1.3 + i * 0.2) % 1;
      g.globalAlpha = 1 - q;
      g.beginPath();
      g.arc(near.hx + Math.sin(i * 3 + t * 4) * near.s * 5, near.y - near.s * 8 - q * near.s * 14, Math.max(2, near.s * 0.6), 0, 7);
      g.fill();
    }
    g.restore();
  }
  if (within(tc, 23.4, 24.0)) bolt(g, mid.mx + mid.s * 6, mid.y - mid.s * 10, near.mx - near.s * 4, near.y - near.s * 9, (tc - 23.4) / 0.6, "#ff5fae", Math.max(3, Math.round(mid.s * 1.6)));
  if (within(tc, 26.5, 27.1)) {
    const f = Math.sin(((tc - 26.5) / 0.6) * Math.PI);
    const ss = Math.max(1, Math.round(mid.s));
    const hx = skX + ss * 5;
    const hy = skY - ss * 9;
    g.fillStyle = "#0b0b10";
    g.fillRect(Math.round(hx - ss), Math.round(hy - ss), Math.round((f * 7 + 3) * ss), ss * 3);
    g.fillStyle = "#eef0e8";
    g.fillRect(Math.round(hx), Math.round(hy), Math.round((f * 7 + 1) * ss), ss);
    g.fillRect(Math.round(hx + f * 7 * ss), Math.round(hy - ss * 0.5), ss * 2, ss * 2);
  }
  if (within(tc, 26.9, 27.2)) {
    g.fillStyle = "#ffe066";
    const r = (tc - 26.9) * 90 * k;
    for (let i = 0; i < 7; i++) g.fillRect(Math.round(mid.mx - mid.s * 8 + Math.cos(i * 0.9) * r), Math.round(mid.y - mid.s * 10 + Math.sin(i * 0.9) * r), Math.max(2, Math.round(k * 2)), Math.max(2, Math.round(k * 2)));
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
