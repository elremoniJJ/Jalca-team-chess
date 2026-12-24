/**
 * Henry's two rewards, as they look on the map: his folding chair, and the Waifu, who stays beside the hero
 * as a small floating pillow.
 */
import type { Look } from "./art";
import { heroIsFemale } from "../hero-gender";

type G = CanvasRenderingContext2D;

/**
 * Henry's chair is a plain wooden stool. The hero sits on it seen from the side, back straight, thighs level and
 * knees bent, with his hands on his knees. (x, y) is the ground under him. He faces right; `face` < 0 mirrors him.
 */
const WOOD = { dark: "#4e3418", mid: "#6e4a24", light: "#9a6a36", hi: "#c08a4a" };

const SEATED = [
  "...hhhh.....",
  "..hhhhhh....",
  "..hhhsss....",
  "..hhssse....",
  "...hssss....",
  "....bbbb....",
  "...bbbbbb...",
  "...bbbbbb...",
  "...bbbbbb...",
  "...bbbbbbss.",
  "...LLLLLLLL.",
  "...llllllll.",
  ".........ll.",
  ".........ll.",
  ".........ll.",
  ".........kkk",
];
// The stool, under the thighs: a seat of two planks and two legs. Rows are counted from the top of SEATED.
const STOOL = [
  { c: WOOD.hi, x: 2, y: 12, w: 7, h: 1 },
  { c: WOOD.mid, x: 2, y: 13, w: 7, h: 1 },
  { c: WOOD.dark, x: 3, y: 14, w: 1, h: 2 },
  { c: WOOD.dark, x: 7, y: 14, w: 1, h: 2 },
];

/** The hero sitting on Henry's stool, seen from the side. */
export function drawSeatedHero(g: G, look: Look, x: number, y: number, face: number) {
  const X = Math.round(x), Y = Math.round(y);
  const W = 12;
  const ox = X - W / 2, oy = Y - 16;
  const px = (cx: number) => (face < 0 ? ox + W - 1 - cx : ox + cx);
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fillRect(ox + 1, Y - 1, W - 2, 2);
  const lighter = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    const c = (v: number) => Math.min(255, v + 28).toString(16).padStart(2, "0");
    return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`;
  };
  const pal: Record<string, string> = { h: look.hair, s: look.skin, b: look.body, a: look.accent, l: look.legs, L: lighter(look.legs), k: "#1a1512", e: "#1a1a1a" };
  for (const r of STOOL) {
    g.fillStyle = r.c;
    for (let i = 0; i < r.w; i++) g.fillRect(px(r.x + i), oy + r.y, 1, r.h);
  }
  for (let j = 0; j < SEATED.length; j++) {
    for (let i = 0; i < W; i++) {
      const ch = SEATED[j][i];
      if (ch === ".") continue;
      g.fillStyle = pal[ch] ?? "#f0f";
      g.fillRect(px(i), oy + j, 1, 1);
    }
  }
  if (heroIsFemale()) {
    // Long hair down both sides of the face, and the bow.
    g.fillStyle = look.hair;
    g.fillRect(px(1), oy + 1, 1, 6);
    g.fillRect(px(8), oy + 1, 1, 6);
    g.fillStyle = "#e8708f";
    g.fillRect(px(2), oy, 1, 1);
    g.fillRect(px(3), oy, 1, 1);
  }
}

/** The Waifu pillow, drawn once at full detail (the same art as the one lying on the canyon floor) and kept to draw again. */
function drawPillowArt(g: CanvasRenderingContext2D) {
  const px = 0, y0 = 0;
  const R = (c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(px + x, y0 + y, w, h); };
  R("#e9dfca", 2, 1, 18, 23); R("#e9dfca", 1, 3, 20, 19); R("#e9dfca", 0, 6, 22, 13);
  R("#cfc4aa", 2, 23, 18, 1); R("#cfc4aa", 21, 6, 1, 13);
  R("#bdb092", 0, 15, 4, 5); R("#bdb092", 2, 19, 7, 3);
  R("#f6efe0", 14, 2, 5, 1); R("#f6efe0", 18, 3, 2, 3);
  R("#cdc1a6", 3, 4, 4, 1); R("#cdc1a6", 17, 20, 4, 1); R("#cdc1a6", 10, 22, 1, 2);
  g.fillStyle = "#b3a78a";
  for (let i = 3; i < 19; i += 3) { g.fillRect(i, 2, 1, 1); g.fillRect(i, 22, 1, 1); }
  for (let j = 7; j < 18; j += 3) { g.fillRect(1, j, 1, 1); g.fillRect(20, j, 1, 1); }
  R("#6a6050", 19, 21, 3, 1); R("#e8dcc0", 22, 22, 1, 3); R("#e8dcc0", 23, 24, 1, 1);
  R("#e8b8c8", 0, 1, 2, 3); R("#e8b8c8", 20, 1, 2, 3); R("#e8b8c8", 0, 21, 2, 3);
  R("#c98aa0", 0, 3, 2, 1); R("#c98aa0", 20, 3, 2, 1);
  R("#e88fb0", 5, 4, 12, 16); R("#e88fb0", 4, 7, 14, 12);
  R("#d4739a", 4, 15, 3, 5); R("#d4739a", 15, 15, 3, 5);
  R("#f4a8c4", 6, 5, 2, 12); R("#f4a8c4", 14, 5, 2, 12);
  R("#fff4a0", 14, 5, 3, 2); R("#fff4a0", 15, 4, 1, 4);
  R("#fbe4d4", 7, 7, 8, 9);
  R("#e88fb0", 7, 6, 8, 2); R("#e88fb0", 10, 8, 2, 1); R("#e88fb0", 7, 8, 1, 3); R("#e88fb0", 14, 8, 1, 3);
  R("#3a2a4a", 8, 9, 2, 1); R("#3a2a4a", 12, 9, 2, 1);
  R("#3a78e0", 8, 10, 2, 3); R("#3a78e0", 12, 10, 2, 3);
  R("#1a2a5a", 9, 11, 1, 2); R("#1a2a5a", 13, 11, 1, 2);
  R("#ffffff", 8, 10, 1, 1); R("#ffffff", 12, 10, 1, 1);
  R("#f4a0a8", 7, 13, 2, 1); R("#f4a0a8", 13, 13, 2, 1);
  R("#c04a5a", 10, 14, 2, 1);
}

let pillowCache: HTMLCanvasElement | null = null;
function pillowImage(): HTMLCanvasElement {
  if (!pillowCache) {
    const c = document.createElement("canvas");
    c.width = 24;
    c.height = 26;
    const cg = c.getContext("2d");
    if (cg) drawPillowArt(cg);
    pillowCache = c;
  }
  return pillowCache;
}

/** The Waifu beside the hero: the printed-girl pillow in full detail, bobbing a little. */
export function drawPal(g: G, x: number, y: number, t: number) {
  const bob = Math.round(Math.sin(t * 2.4) * 1.2);
  const W = 16, H = 17;
  const X = Math.round(x) - W / 2, Y = Math.round(y) - 16 + bob;
  g.fillStyle = "rgba(0,0,0,0.25)";
  g.fillRect(X + 2, Y + H - bob - 1, W - 4, 2);
  const keep = g.imageSmoothingEnabled;
  g.imageSmoothingEnabled = false;
  g.drawImage(pillowImage(), X, Y, W, H);
  g.imageSmoothingEnabled = keep;
  if (Math.floor(t * 1.6) % 4 === 0) {
    g.fillStyle = "rgba(255,200,230,0.9)";
    g.fillRect(X + W + 1, Y + 1, 1, 3);
    g.fillRect(X + W, Y + 2, 3, 1);
  }
}

/**
 * Lorimer's dual-cycle, seen from the side with the hero on it: two wheels (spokes turning while it moves), a red frame,
 * a saddle and handlebars. (x, y) is the ground under it; `face` < 0 mirrors it. It is drawn in two parts so the hero
 * sits between them: the "back" (rear wheel, frame, saddle) first, then the hero, then the "front" (front wheel and
 * handlebars) over his knee.
 */
export function drawBike(g: G, x: number, y: number, face: number, clock: number, moving: boolean, part: "back" | "front" = "back") {
  const f = face < 0 ? -1 : 1;
  const ox = Math.round(x);
  const oy = Math.round(y);
  const px = (cx: number, cy: number, w: number, h: number, col: string) => {
    g.fillStyle = col;
    g.fillRect(ox + (f > 0 ? cx : -cx - w), oy + cy, w, h);
  };
  const wheel = (cx: number) => {
    const r = 5;
    const cy = -6;
    const a0 = moving ? clock * 14 : 0;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const wx = cx + Math.round(Math.cos(a) * r);
      const wy = cy + Math.round(Math.sin(a) * r);
      px(wx, wy, 1, 1, "#1c1c22");
      if (i % 2 === 0) px(wx, wy, 1, 1, "#e8eaf0");
    }
    for (let i = 0; i < 3; i++) {
      const a = a0 + (i * Math.PI) / 1.5;
      px(cx + Math.round(Math.cos(a) * 3), cy + Math.round(Math.sin(a) * 3), 1, 1, "#b8bec8");
      px(cx + Math.round(Math.cos(a) * 1.5), cy + Math.round(Math.sin(a) * 1.5), 1, 1, "#b8bec8");
    }
    px(cx, cy, 1, 1, "#ffd24a");
  };
  if (part === "back") {
    wheel(-7);
    // Frame: rear hub up to the saddle, along the top tube, down the front, and the lower bar with the pedals.
    for (let i = 0; i <= 6; i++) px(-7 + i, -6 - Math.round(i), 1, 1, "#c0392b");
    for (let i = 0; i <= 8; i++) px(-1 + i, -12, 1, 1, "#c0392b");
    for (let i = 0; i <= 7; i++) px(-7 + i, -6, 1, 1, "#962d22");
    for (let i = 0; i <= 6; i++) px(0 + i, -6 - Math.round((6 - i) * 1), 1, 1, "#962d22");
    px(-3, -14, 5, 2, "#2a2018");
    px(0, -3, 3, 1, "#2a2a30");
  } else {
    wheel(7);
    // Front fork and handlebars.
    for (let i = 0; i <= 6; i++) px(7, -12 + i, 1, 1, "#b8bec8");
    px(6, -13, 4, 1, "#2a2018");
    px(9, -14, 1, 2, "#2a2018");
  }
}
