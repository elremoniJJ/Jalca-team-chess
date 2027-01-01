/**
 * The ICP ghost town as seen through the door: the bear hills far off, the church and the clock tower on the left
 * bank, the factory and the water tower on the right, and the river running down the middle. The buildings are the
 * game's own (`makeBuilding`), shrunk, and the whole scene follows the time of day.
 */
import type { Tod } from "../login-scene";
import { makeBuilding, makeTree } from "./forum/art";
import type { Building, BuildingKind } from "./forum/world";

type G = CanvasRenderingContext2D;

export const TOWN_W = 180;
export const TOWN_H = 246;

const hs = (x: number, y: number, s: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
const vn = (x: number, y: number, s: number, f: number) => {
  const X = Math.floor(x / f);
  const Y = Math.floor(y / f);
  const fx = x / f - X;
  const fy = y / f - Y;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hs(X, Y, s);
  const b = hs(X + 1, Y, s);
  const c = hs(X, Y + 1, s);
  const d = hs(X + 1, Y + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};

const SKY: Record<Tod, [string, string]> = {
  night: ["#070c20", "#27386a"],
  dusk: ["#3b2a56", "#f0935a"],
  dawn: ["#6f86b4", "#f6cfa4"],
  midday: ["#4f93d4", "#c4e4f6"],
};
/** A colour wash over the land (multiplied), and how strongly the lit windows glow. */
const TINT: Record<Tod, [string, number]> = {
  night: ["rgb(60,76,140)", 1],
  dusk: ["rgb(236,170,140)", 0.75],
  dawn: ["rgb(246,214,200)", 0],
  midday: ["rgb(255,255,255)", 0],
};
const WATER: Record<Tod, [number, number, number]> = { night: [28, 48, 96], dusk: [70, 90, 150], dawn: [100, 140, 190], midday: [70, 140, 190] };

const bld = (id: string, kind: BuildingKind, w: number, h: number, style = 0): Building => ({ id, kind, r: 0, c: 0, w, h, style } as Building);

export function drawDoorTown(g: G, W: number, H: number, tod: Tod) {
  g.imageSmoothingEnabled = false;
  const HOR = Math.round(H * 0.56);
  // --- Sky -------------------------------------------------------------------------------------------------------
  const sky = g.createLinearGradient(0, 0, 0, HOR);
  sky.addColorStop(0, SKY[tod][0]);
  sky.addColorStop(1, SKY[tod][1]);
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  if (tod === "night") {
    for (let i = 0; i < 40; i++) {
      g.fillStyle = hs(i, 1, 3) > 0.7 ? "#fff6cc" : "#9fb0d8";
      g.fillRect(Math.floor(hs(i, 2, 3) * W), Math.floor(hs(i, 4, 3) * HOR * 0.8), 1, 1);
    }
  }
  // Sun or moon, and a few soft clouds by day.
  const ox = Math.round(W * 0.72);
  const oy = Math.round(HOR * (tod === "dusk" || tod === "dawn" ? 0.78 : 0.3));
  g.fillStyle = tod === "night" ? "#ece6c4" : tod === "midday" ? "#fff3ae" : "#ffd28a";
  g.beginPath();
  g.arc(ox, oy, tod === "night" ? 9 : 11, 0, 7);
  g.fill();
  if (tod === "night") {
    g.fillStyle = SKY.night[0];
    g.beginPath();
    g.arc(ox + 4, oy - 3, 8, 0, 7);
    g.fill();
  }
  if (tod !== "night") {
    g.fillStyle = tod === "midday" ? "rgba(255,255,255,.7)" : "rgba(255,230,210,.5)";
    for (const [cx, cy, cw] of [[30, 26, 36], [104, 44, 30], [60, 70, 26]]) {
      g.fillRect(cx, cy, cw, 4);
      g.fillRect(cx + 5, cy - 3, cw - 12, 3);
    }
  }

  // --- Everything below the sky is painted on its own layer, then washed with the colour of the hour ---------------
  const land = document.createElement("canvas");
  land.width = W;
  land.height = H;
  const L = land.getContext("2d") as G;
  L.imageSmoothingEnabled = false;
  // Far hills, then the near bear hills.
  const hill = (base: number, amp: number, freq: number, seed: number, col: string, far: boolean) => {
    L.fillStyle = col;
    for (let x = 0; x < W; x++) {
      const y = Math.round(base - amp * (0.5 + 0.5 * Math.sin(x * freq + seed) * 0.6 + 0.4 * vn(x, 0, seed, 22)));
      L.fillRect(x, y, 1, HOR + 8 - y);
    }
    if (!far) return y0(base);
  };
  const y0 = (b: number) => b;
  hill(HOR - 12, 30, 0.035, 1, "#46587a", true);
  hill(HOR - 2, 22, 0.05, 4, "#586a3e", false);
  // Little pines on the near hills, and the bears that give them their name.
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(hs(i, 1, 9) * W);
    const top = Math.round(HOR - 2 - 22 * (0.5 + 0.5 * Math.sin(x * 0.05 + 4) * 0.6 + 0.4 * vn(x, 0, 4, 22)));
    L.fillStyle = "#2c4226";
    L.fillRect(x, top - 2, 1, 2);
    L.fillRect(x - 1, top, 3, 2);
  }
  for (const bx of [24, 70, 148]) {
    const top = Math.round(HOR - 2 - 22 * (0.5 + 0.5 * Math.sin(bx * 0.05 + 4) * 0.6 + 0.4 * vn(bx, 0, 4, 22)));
    L.fillStyle = "#3a2618";
    L.fillRect(bx, top - 3, 5, 3);
    L.fillRect(bx + 4, top - 4, 2, 2);
    L.fillRect(bx, top, 1, 1);
    L.fillRect(bx + 4, top, 1, 1);
  }
  // Grass, with noise; the ground is darker towards the front.
  const img = L.getImageData(0, HOR, W, H - HOR);
  for (let y = 0; y < H - HOR; y++)
    for (let x = 0; x < W; x++) {
      const n = 0.72 + 0.5 * vn(x, y + HOR, 5, 4) + 0.18 * hs(x, y, 6);
      const k = (y * W + x) * 4;
      const fade = 1 - (y / (H - HOR)) * 0.28;
      img.data[k] = Math.min(255, 58 * n * fade);
      img.data[k + 1] = Math.min(255, 88 * n * fade);
      img.data[k + 2] = Math.min(255, 42 * n * fade);
      img.data[k + 3] = 255;
    }
  L.putImageData(img, 0, HOR);
  // The river: narrow at the horizon, wide at the front, winding a little.
  const wc = WATER[tod];
  const bank = (y: number) => 2 + (y - HOR) * 0.02;
  for (let y = HOR; y < H; y++) {
    const d = y - HOR;
    const cx = W * 0.5 + Math.sin(d * 0.045) * (4 + d * 0.05);
    const half = 4 + d * 0.27;
    for (let x = Math.floor(cx - half - bank(y)); x < cx + half + bank(y); x++) {
      const e = Math.abs(x - cx) / half;
      if (e > 1) {
        L.fillStyle = "#3d3220"; // a muddy bank
        L.fillRect(x, y, 1, 1);
        continue;
      }
      const f = 0.78 + 0.4 * vn(x + d * 0.3, y * 2.2, 7, 3) + (e > 0.85 ? -0.18 : 0);
      L.fillStyle = `rgb(${Math.min(255, wc[0] * f) | 0},${Math.min(255, wc[1] * f) | 0},${Math.min(255, wc[2] * f) | 0})`;
      L.fillRect(x, y, 1, 1);
      if (hs(x, y, 8) > 0.985) {
        L.fillStyle = "rgba(255,255,255,.55)";
        L.fillRect(x, y, 2, 1);
      }
    }
  }
  // Buildings and trees: farther things first. Each stands on a ground line, shrunk to half size.
  const lights: { x: number; y: number; r: number; color: string }[] = [];
  const put = (b: Building, cx: number, base: number, s = 0.62) => {
    const art = makeBuilding(b);
    const w = Math.round(art.cv.width * s);
    const h = Math.round(art.cv.height * s);
    const x = Math.round(cx - w / 2);
    const y = Math.round(base - h);
    L.drawImage(art.cv, x, y, w, h);
    for (const l of art.lights) lights.push({ x: x + l.x * s, y: y + l.y * s, r: l.r * s, color: l.color });
  };
  const tree = (v: number, x: number, base: number) => {
    const t = makeTree(v);
    const w = Math.round(t.cv.width * 0.5);
    const h = Math.round(t.cv.height * 0.5);
    L.drawImage(t.cv, Math.round(x - w / 2), Math.round(base - h), w, h);
  };
  const cR = (d: number) => W * 0.5 + Math.sin(d * 0.045) * (4 + d * 0.05);
  // Left bank: the church, the clock tower, a house, the water tower behind.
  put(bld("watertower", "watertower", 2, 2), 42, HOR + 12, 0.42);
  put(bld("church", "church", 6, 3), 38, HOR + 24);
  put(bld("clock", "clocktower", 2, 2), 80, HOR + 30);
  put(bld("houseA", "house", 2, 2, 1), 16, HOR + 40);
  tree(0, 60, HOR + 42);
  tree(1, 6, HOR + 58);
  // Right bank: the factory with its smoke, a workshop, the mine.
  put(bld("factory", "factory", 7, 4), 140, HOR + 24);
  put(bld("mine", "mine", 4, 3), 158, HOR + 12, 0.4);
  put(bld("houseD", "house", 2, 2, 2), 112, HOR + 40);
  tree(2, 168, HOR + 52);
  tree(0, 128, HOR + 64);
  // The river again in front of the nearest bank tufts would hide it, so leave it; smoke from the factory chimney.
  L.fillStyle = "rgba(190,190,200,.5)";
  for (let i = 0; i < 4; i++) L.fillRect(150 + i * 3 + Math.round(Math.sin(i) * 2), HOR - 6 - i * 6, 5 - (i > 2 ? 1 : 0) + i, 4);
  void cR;
  // Reeds along the near bank.
  for (let i = 0; i < 16; i++) {
    const d = 70 + hs(i, 3, 12) * 60;
    const side = i % 2 ? 1 : -1;
    const x = Math.round(cR(d) + side * (4 + d * 0.27 + 4));
    L.fillStyle = "#3a5a30";
    L.fillRect(x, HOR + d - 5, 1, 5);
    L.fillStyle = "#6a4a28";
    L.fillRect(x, HOR + d - 7, 1, 2);
  }
  // The colour of the hour over the land.
  const tint = TINT[tod];
  const wash = document.createElement("canvas");
  wash.width = W;
  wash.height = H;
  const Wg = wash.getContext("2d") as G;
  Wg.drawImage(land, 0, 0);
  Wg.globalCompositeOperation = "multiply";
  Wg.fillStyle = tint[0];
  Wg.fillRect(0, 0, W, H);
  Wg.globalCompositeOperation = "destination-in";
  Wg.drawImage(land, 0, 0);
  g.drawImage(wash, 0, 0);
  // Lit windows glow at dusk and at night.
  if (tint[1] > 0) {
    for (const l of lights) {
      const rg = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, Math.max(2, l.r * 0.45));
      rg.addColorStop(0, `rgba(255,190,90,${0.7 * tint[1]})`);
      rg.addColorStop(1, "rgba(255,190,90,0)");
      g.fillStyle = rg;
      g.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
    }
  }
  // A low haze where the hills meet the ground.
  const haze = g.createLinearGradient(0, HOR - 8, 0, HOR + 14);
  haze.addColorStop(0, "rgba(200,210,230,0)");
  haze.addColorStop(0.5, tod === "night" ? "rgba(90,110,170,.22)" : "rgba(235,235,245,.28)");
  haze.addColorStop(1, "rgba(200,210,230,0)");
  g.fillStyle = haze;
  g.fillRect(0, HOR - 8, W, 22);
  // Vignette: the edges of the doorway are darker.
  const vg = g.createRadialGradient(W / 2, H * 0.55, H * 0.2, W / 2, H * 0.55, H * 0.75);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(0,0,0,.38)");
  g.fillStyle = vg;
  g.fillRect(0, 0, W, H);
}
