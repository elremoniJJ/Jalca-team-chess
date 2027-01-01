import {
  BRIDGE, BUILDINGS, COBBLE, DECOR, DIRT, FH, FW, GRASS, RAIL, TS, WATER, YARD,
  type Building, type Decor, type Tree, type World, rng, riverLeft,
} from "./world";

/** Pixel art for the ICP ghost town: a grim, dusky village painted in code. */

export type Ctx = CanvasRenderingContext2D;
export type Cvs = HTMLCanvasElement;

export function mk(w: number, h: number): { cv: Cvs; g: Ctx } {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const g = cv.getContext("2d") as Ctx;
  g.imageSmoothingEnabled = false;
  return { cv, g };
}

export function hash(x: number, y: number, s = 0): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function vnoise(x: number, y: number, s: number): number {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function hex(c: string): [number, number, number] {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const pick = <T,>(arr: T[], r: number): T => arr[Math.min(arr.length - 1, Math.floor(r * arr.length))];

const GRASS_C = ["#3a4030", "#353b2b", "#41472f", "#2f3427"].map(hex);
const DIRT_C = ["#6b5a44", "#5f5039", "#74634b", "#54462f"].map(hex);
const YARD_C = ["#2e3425", "#292f21", "#343a29", "#403a2c"].map(hex);
const WATER_C = ["#2a3a46", "#263641", "#304454", "#22313b"].map(hex);

/** The ground of the whole village, painted pixel by pixel so edges are ragged, not grid-like. */
export function makeGround(w: World): Cvs {
  const W = FW * TS, H = FH * TS;
  const { cv, g } = mk(W, H);
  const img = g.createImageData(W, H);
  const d = img.data;
  const T = (tx: number, ty: number) => w.terrain[Math.max(0, Math.min(FH - 1, ty)) * FW + Math.max(0, Math.min(FW - 1, tx))];
  const typeAt = (x: number, y: number, amp = 1) => {
    const nx = (vnoise(x / 5, y / 5, 11) - 0.5) * 6 * amp + (hash(x, y, 3) - 0.5) * 1.6;
    const ny = (vnoise(x / 5, y / 5, 12) - 0.5) * 6 * amp + (hash(x, y, 4) - 0.5) * 1.6;
    return T(Math.floor((x + nx) / TS), Math.floor((y + ny) / TS));
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let t = typeAt(x, y);
      // Water to grass gets a muddy shore.
      let col: [number, number, number];
      const exact = T(Math.floor(x / TS), Math.floor(y / TS));
      if (exact === RAIL) t = RAIL;
      const patch = vnoise(x / 7, y / 7, 5) * 0.7 + hash(x, y, 1) * 0.3;
      if (t === WATER) {
        const shore = typeAt(x + 2, y, 1) !== WATER || typeAt(x - 2, y, 1) !== WATER;
        const flow = vnoise(x / 3, y / 14, 9);
        col = shore ? [34, 42, 40] : pick(WATER_C, flow * 0.7 + hash(x, y, 2) * 0.3);
      } else if (t === BRIDGE) {
        const plank = (x % 5 === 0) ? 0.55 : 1;
        const v = 0.85 + hash(Math.floor(x / 5), y >> 2, 6) * 0.3;
        col = [Math.floor(112 * plank * v), Math.floor(88 * plank * v), Math.floor(58 * plank * v)];
      } else if (t === COBBLE) {
        const row = Math.floor(y / 4), off = (row % 2) * 3;
        const cx = Math.floor((x + off) / 6);
        const mortar = y % 4 === 0 || (x + off) % 6 === 0;
        const v = 0.7 + hash(cx, row, 8) * 0.5;
        col = mortar ? [44, 40, 34] : [Math.floor(104 * v), Math.floor(98 * v), Math.floor(90 * v)];
        if (hash(cx, row, 9) < 0.14) col = [Math.floor(col[0] * 0.55), Math.floor(col[1] * 0.75), Math.floor(col[2] * 0.5)];
      } else if (t === RAIL) {
        // Gravel bed, wooden sleepers and two steel rails.
        const lx = x % TS, ly = y % TS;
        col = [Math.floor(86 + hash(x, y, 31) * 22), Math.floor(78 + hash(x, y, 32) * 20), Math.floor(66 + hash(x, y, 33) * 18)];
        if (lx % 6 < 3 && ly >= 2 && ly <= 13) col = [58 + Math.floor(hash(x, y, 34) * 10), 44, 32];
        if (ly === 4 || ly === 9) col = [128, 128, 134];
        if (ly === 5 || ly === 10) col = [62, 62, 68];
      } else if (t === DIRT) {
        col = pick(DIRT_C, patch);
        if (hash(x, y, 7) < 0.015) col = [120, 108, 90];
      } else if (t === YARD) {
        col = pick(YARD_C, patch);
        if (hash(x, y, 7) < 0.02) col = [74, 66, 54];
      } else {
        col = pick(GRASS_C, patch);
        const k = hash(x, y, 13);
        if (k < 0.025) col = [108, 104, 58];
        else if (k < 0.05) col = [28, 32, 22];
        else if (k < 0.06) col = [78, 84, 56];
      }
      const i = (y * W + x) * 4;
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // Bridge rails: along the top and bottom edge of every bridge.
  g.fillStyle = "#2c2118";
  for (let r = 0; r < FH; r++) {
    for (let c = 0; c < FW; c++) {
      if (w.terrain[r * FW + c] !== BRIDGE) continue;
      if (r === 0 || w.terrain[(r - 1) * FW + c] !== BRIDGE) g.fillRect(c * TS, r * TS + 1, TS, 2);
      if (r === FH - 1 || w.terrain[(r + 1) * FW + c] !== BRIDGE) g.fillRect(c * TS, r * TS + TS - 3, TS, 2);
    }
  }
  return cv;
}

// ---------------------------------------------------------------- trees

const BARK = ["#2a1f18", "#33261c", "#241a14"];
export function makeTree(variant: number): { cv: Cvs; ox: number; oy: number } {
  const W = 34, H = 52;
  const { cv, g } = mk(W, H);
  const r = rng(900 + variant * 31);
  const bx = 17, by = H - 5;
  // Shadow.
  g.fillStyle = "rgba(0,0,0,0.28)";
  g.fillRect(bx - 7, by + 1, 15, 3);
  g.fillRect(bx - 5, by + 4, 11, 1);
  const bark = BARK[variant % 3];
  g.fillStyle = bark;
  // Trunk.
  const th = 18 + Math.floor(r() * 6);
  let x = bx;
  for (let y = by; y > by - th; y--) {
    const wid = y > by - 5 ? 4 : y > by - 12 ? 3 : 2;
    g.fillRect(x - Math.floor(wid / 2), y, wid, 1);
    if (r() < 0.22) x += r() < 0.5 ? -1 : 1;
  }
  g.fillStyle = "#4a3a2c";
  for (let y = by; y > by - th + 3; y -= 2) g.fillRect(bx - 1 + ((y >> 1) % 2), y, 1, 1);
  // Branches: crooked pixel lines forking upwards.
  const branch = (sx: number, sy: number, dir: number, len: number, depth: number) => {
    let px = sx, py = sy;
    g.fillStyle = bark;
    for (let i = 0; i < len; i++) {
      px += dir + (r() < 0.25 ? (r() < 0.5 ? -1 : 1) : 0) * (r() < 0.4 ? 1 : 0);
      py -= r() < 0.7 ? 1 : 0;
      g.fillRect(px, py, 1, 1);
      if (depth > 0 && i > 2 && i % 4 === 0 && r() < 0.8) branch(px, py, r() < 0.5 ? -1 : 1, Math.floor(len * 0.55), depth - 1);
    }
    if (variant % 2 === 0 && depth === 0 && r() < 0.5) {
      g.fillStyle = "#4b5a2a";
      g.fillRect(px, py - 1, 2, 1);
    }
  };
  const top = by - th;
  branch(x, top + 4, -1, 13 + Math.floor(r() * 5), 2);
  branch(x, top + 2, 1, 13 + Math.floor(r() * 5), 2);
  branch(x, top, r() < 0.5 ? -1 : 1, 9, 1);
  branch(x, top + 9, r() < 0.5 ? -1 : 1, 9, 1);
  return { cv, ox: bx, oy: H - 5 };
}

// ------------------------------------------------------------- buildings

export const rr = (g: Ctx, c: string, x: number, y: number, w: number, h: number) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};

export function shingles(g: Ctx, x: number, y: number, w: number, h: number, base: string, dark: string, seed: number, moss = 0.08) {
  const r = rng(seed);
  rr(g, base, x, y, w, h);
  for (let yy = 0; yy < h; yy += 3) {
    for (let xx = 0; xx < w; xx += 4) {
      const ox = (Math.floor(yy / 3) % 2) * 2;
      g.fillStyle = dark;
      g.fillRect(x + xx + ox, y + yy + 2, 3, 1);
      if (r() < moss) {
        g.fillStyle = "#4a5a30";
        g.fillRect(x + xx + ox, y + yy, 3, 2);
      } else if (r() < 0.05) {
        g.fillStyle = "#17120f";
        g.fillRect(x + xx + ox, y + yy, 3, 2);
      }
    }
  }
}

export function planks(g: Ctx, x: number, y: number, w: number, h: number, base: string, dark: string, seed: number) {
  const r = rng(seed);
  rr(g, base, x, y, w, h);
  for (let xx = 0; xx < w; xx += 4) {
    g.fillStyle = dark;
    g.fillRect(x + xx, y, 1, h);
    if (r() < 0.35) {
      g.fillStyle = "rgba(0,0,0,0.25)";
      g.fillRect(x + xx + 1, y + Math.floor(r() * h), 2, 1);
    }
  }
}

export function stonewall(g: Ctx, x: number, y: number, w: number, h: number, base: string, dark: string, seed: number) {
  const r = rng(seed);
  rr(g, base, x, y, w, h);
  for (let yy = 0; yy < h; yy += 4) {
    const off = (Math.floor(yy / 4) % 2) * 3;
    g.fillStyle = dark;
    g.fillRect(x, y + yy, w, 1);
    for (let xx = -off; xx < w; xx += 6) g.fillRect(x + xx, y + yy, 1, 4);
    for (let xx = -off; xx < w; xx += 6) {
      if (r() < 0.35) {
        g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.12)";
        g.fillRect(x + xx + 1, y + yy + 1, 4, 3);
      }
    }
  }
}

export function window_(g: Ctx, x: number, y: number, lit: boolean, boarded: boolean) {
  rr(g, "#14100c", x - 1, y - 1, 7, 8);
  rr(g, lit ? "#e8b04a" : "#1b2330", x, y, 5, 6);
  if (lit) {
    rr(g, "#f6d27a", x + 1, y + 1, 3, 2);
    rr(g, "#7a5420", x + 2, y, 1, 6);
  }
  if (boarded) {
    rr(g, "#4a3a28", x - 1, y + 1, 7, 2);
    rr(g, "#5b4833", x - 1, y + 4, 7, 2);
    rr(g, "#2b2016", x, y + 2, 1, 1);
  }
}

export function door(g: Ctx, x: number, y: number, w: number, h: number, arch = false) {
  rr(g, "#120d09", x - 1, y - 1, w + 2, h + 1);
  rr(g, "#3a2a1c", x, y, w, h);
  if (arch) rr(g, "#120d09", x, y, 1, 1), rr(g, "#120d09", x + w - 1, y, 1, 1);
  rr(g, "#2a1d12", x + Math.floor(w / 2), y, 1, h);
  rr(g, "#b08a3a", x + w - 3, y + Math.floor(h / 2), 1, 1);
}

export interface Light { x: number; y: number; r: number; color: string }
export interface BuildingArt { cv: Cvs; gx: number; gy: number; lights: Light[] }


/** Years of neglect for Phasma's house: bare roof patches, moss, a broken chimney, a boarded window, cracked boards, cobwebs. */
function ageHouse(g: Ctx, x0: number, wallY: number, roofTop: number, W: number, seed: number) {
  const r = (n: number) => {
    const v = Math.sin((seed + n) * 91.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const roofH = wallY - roofTop;
  // Roof: bare patches where shingles are gone, then moss, and a sagging ridge.
  for (let i = 0; i < 9; i++) {
    const x = x0 - 1 + Math.floor(r(i) * (W - 6)), y = roofTop + 3 + Math.floor(r(i + 20) * (roofH - 8));
    rr(g, "#17110d", x, y, 3 + Math.floor(r(i + 40) * 4), 2 + Math.floor(r(i + 60) * 2));
  }
  for (let i = 0; i < 14; i++) {
    const x = x0 - 1 + Math.floor(r(i + 100) * (W - 4)), y = roofTop + 2 + Math.floor(r(i + 120) * (roofH - 4));
    rr(g, i % 3 ? "#44573a" : "#5d7048", x, y, 2 + Math.floor(r(i + 140) * 3), 1);
  }
  rr(g, "#0f0b08", x0 + 4, roofTop + 1, 2, 5); // a hole
  rr(g, "#0f0b08", x0 + 3, roofTop + 3, 4, 2);
  // The chimney has lost its top and leans.
  rr(g, "#4a3a33", x0 + W - 12, roofTop - 4, 8, 3);
  rr(g, "#17110d", x0 + W - 9, roofTop - 4, 3, 2);
  // A sagging gutter.
  rr(g, "#2a2018", x0 - 2, wallY - 1, 8, 1);
  rr(g, "#2a2018", x0 + 6, wallY, 6, 1);
  rr(g, "#2a2018", x0 + 12, wallY + 1, 3, 1);
  // Wall: gaps between boards, long cracks, damp stains, missing boards.
  for (let i = 0; i < 12; i++) {
    const x = x0 + 2 + Math.floor(r(i + 200) * (W - 6));
    rr(g, "rgba(0,0,0,0.45)", x, wallY + 1 + Math.floor(r(i + 220) * 6), 1, 4 + Math.floor(r(i + 240) * 8));
  }
  rr(g, "#0c0906", x0 + W - 14, wallY + 9, 3, 7);
  rr(g, "#0c0906", x0 + 9, wallY + 1, 2, 4);
  for (let i = 0; i < 10; i++) rr(g, "rgba(40,60,35,0.5)", x0 + 1 + Math.floor(r(i + 300) * (W - 4)), wallY + 12 + Math.floor(r(i + 320) * 4), 2 + Math.floor(r(i + 340) * 4), 1);
  // The right window is boarded up, slantwise.
  const bx = x0 + W - 9;
  rr(g, "#4a3a28", bx - 1, wallY + 3, 9, 2);
  rr(g, "#5b4833", bx - 2, wallY + 7, 10, 2);
  rr(g, "#3a2c1d", bx, wallY + 5, 7, 2);
  rr(g, "#8a8a92", bx - 1, wallY + 3, 1, 1);
  rr(g, "#8a8a92", bx + 6, wallY + 7, 1, 1);
  // The left window: a sickly, faint pane.
  rr(g, "rgba(150,190,170,0.35)", x0 + 4, wallY + 5, 2, 3);
  // The door sags: a cracked panel and a dark gap.
  const dx = x0 + Math.floor(W / 2) - 3;
  rr(g, "#0c0906", dx + 1, wallY + 7, 1, 6);
  rr(g, "#0c0906", dx + 4, wallY + 6, 1, 3);
  rr(g, "#6b6b70", dx + 5, wallY + 10, 1, 1);
  // Cobwebs in the corners, and creepers up the wall.
  for (let i = 0; i < 4; i++) rr(g, "rgba(220,220,230,0.5)", x0 + 1 + i, wallY + 1 + i, 1, 1);
  for (let i = 0; i < 6; i++) rr(g, "rgba(220,220,230,0.35)", x0 + 1 + i * 2, wallY + 1, 1, 1);
  for (let i = 0; i < 16; i++) rr(g, "#3f5436", x0 + W - 4 - (i % 2), wallY + 16 - i, 1, 1);
  for (let i = 0; i < 8; i++) rr(g, "#4f6a40", x0 + W - 6 + (i % 3), wallY + 15 - i * 2, 1, 1);
}

/** A building drawn in 3/4 view: its roof above its front wall, standing on the footprint's bottom edge. */
export function makeBuilding(b: Building, opts: { noRainbow?: boolean } = {}): BuildingArt {
  const extra = b.kind === "church" ? 30 : b.kind === "smith" ? 10 : 0;
  const W = b.w * TS + 8, H = (b.h + 1) * TS + extra;
  const { cv, g } = mk(W, H);
  const lights: Light[] = [];
  const x0 = 4;
  const wallY = H - TS; // top of the front wall
  const roofTop = extra;
  const roofH = wallY - roofTop;
  const seed = 40 + b.id.length * 7 + b.style * 13;
  const lit = (x: number, y: number, r = 20, color = "rgba(255,170,70,0.55)") => lights.push({ x: x + 2, y: y + 3, r, color });
  // Ground shadow.
  rr(g, "rgba(0,0,0,0.3)", x0 - 2, H - 3, b.w * TS + 4, 4);
  if (b.kind === "house") {
    planks(g, x0 + 1, wallY, b.w * TS - 2, TS, b.style === 1 ? "#5b4d40" : b.style === 2 ? "#4f5149" : "#564534", "#2e251d", seed);
    shingles(g, x0 - 2, roofTop + 2, b.w * TS + 4, roofH - 2, b.style === 1 ? "#43403f" : "#4a3a33", "#241c18", seed + 1);
    rr(g, "#241c18", x0 - 2, wallY - 1, b.w * TS + 4, 2);
    // Chimney.
    stonewall(g, x0 + b.w * TS - 10, roofTop - 3, 6, 10, "#66605a", "#2f2b27", seed + 2);
    rr(g, "#1c1815", x0 + b.w * TS - 11, roofTop - 4, 8, 2);
    door(g, x0 + Math.floor(b.w * TS / 2) - 3, wallY + 5, 6, 11);
    window_(g, x0 + 3, wallY + 4, b.style === 0, b.style !== 0);
    window_(g, x0 + b.w * TS - 9, wallY + 4, false, true);
    if (b.style === 0) lit(x0 + 3, wallY + 4, 22, "rgba(255,176,70,0.5)");
    if (b.id === "phasma") ageHouse(g, x0, wallY, roofTop, b.w * TS, seed);
  } else if (b.kind === "tavern") {
    planks(g, x0 + 1, wallY, b.w * TS - 2, TS, "#5e4631", "#2a1e14", seed);
    shingles(g, x0 - 2, roofTop + 2, b.w * TS + 4, roofH - 2, "#5a3328", "#2a1713", seed + 1);
    rr(g, "#2a1713", x0 - 2, wallY - 1, b.w * TS + 4, 2);
    stonewall(g, x0 + 8, roofTop - 3, 7, 11, "#6a6258", "#2f2b27", seed + 3);
    window_(g, x0 + 5, wallY + 4, true, false);
    window_(g, x0 + b.w * TS - 11, wallY + 4, true, false);
    door(g, x0 + Math.floor(b.w * TS / 2) - 4, wallY + 4, 8, 12, true);
    lit(x0 + 5, wallY + 4, 26); lit(x0 + b.w * TS - 11, wallY + 4, 26);
    lit(x0 + Math.floor(b.w * TS / 2), wallY + 10, 30, "rgba(255,160,60,0.35)");
    // Hanging sign with a mug.
    rr(g, "#2a1e14", x0 + b.w * TS - 3, wallY - 4, 1, 14);
    rr(g, "#2a1e14", x0 + b.w * TS - 8, wallY - 4, 6, 1);
    rr(g, "#6b4a28", x0 + b.w * TS - 8, wallY - 2, 7, 7);
    rr(g, "#e0c068", x0 + b.w * TS - 6, wallY, 3, 4);
    rr(g, "#f4f0e0", x0 + b.w * TS - 6, wallY, 3, 1);
  } else if (b.kind === "smith") {
    stonewall(g, x0 + 1, wallY, b.w * TS - 2, TS, "#5d5a58", "#2c2a29", seed);
    shingles(g, x0 - 2, roofTop + 12, b.w * TS + 4, roofH - 12, "#3a3a40", "#1d1d22", seed + 1, 0.04);
    rr(g, "#1d1d22", x0 - 2, wallY - 1, b.w * TS + 4, 2);
    stonewall(g, x0 + 6, roofTop, 9, 22, "#6a655f", "#2f2b27", seed + 3);
    rr(g, "#1c1815", x0 + 5, roofTop - 1, 11, 2);
    rr(g, "#ff7a2a", x0 + 9, roofTop - 3, 3, 3);
    lights.push({ x: x0 + 10, y: roofTop - 2, r: 20, color: "rgba(255,110,40,0.4)" });
    // Open forge front.
    rr(g, "#120d09", x0 + 12, wallY + 3, 24, 13);
    rr(g, "#7a2a10", x0 + 14, wallY + 7, 20, 9);
    rr(g, "#ff8a2a", x0 + 17, wallY + 9, 14, 7);
    rr(g, "#ffd24a", x0 + 20, wallY + 12, 8, 4);
    lights.push({ x: x0 + 24, y: wallY + 12, r: 34, color: "rgba(255,120,40,0.55)" });
  } else if (b.kind === "shop") {
    planks(g, x0 + 1, wallY, b.w * TS - 2, TS, "#4d5a55", "#262f2b", seed);
    shingles(g, x0 - 2, roofTop + 2, b.w * TS + 4, roofH - 2, "#3f4a47", "#1f2826", seed + 1);
    rr(g, "#1f2826", x0 - 2, wallY - 1, b.w * TS + 4, 2);
    // Faded striped awning.
    for (let i = 0; i < b.w * TS; i += 4) {
      rr(g, (i / 4) % 2 ? "#8a5a50" : "#b9a98a", x0 + i, wallY, 4, 5);
      rr(g, "rgba(0,0,0,0.25)", x0 + i, wallY + 4, 4, 1);
    }
    window_(g, x0 + 4, wallY + 7, true, false);
    door(g, x0 + b.w * TS - 14, wallY + 6, 7, 10);
    lit(x0 + 4, wallY + 7, 20, "rgba(255,200,110,0.4)");
    // Hanging sign: a bottle.
    rr(g, "#2a1e14", x0 + b.w * TS - 1, wallY, 1, 8);
    rr(g, "#6b4a28", x0 + b.w * TS - 6, wallY + 2, 6, 6);
    rr(g, "#6aa0b0", x0 + b.w * TS - 4, wallY + 3, 2, 4);
  } else {
    // Church: dirty stone, slate roof, bell tower, a broken rose window and the golden rainbow.
    const cw = b.w * TS;
    stonewall(g, x0 + 1, wallY, cw - 2, TS, "#7a756c", "#3a3733", seed);
    for (let i = 0; i < 9; i++) {
      // Grime streaks running down the wall.
      rr(g, "rgba(30,26,20,0.28)", x0 + 3 + i * 10 + (i % 3), wallY, 2, 6 + (i * 5) % 9);
    }
    shingles(g, x0 - 2, roofTop + 26, cw + 4, roofH - 26, "#4a4a52", "#25252b", seed + 1, 0.12);
    rr(g, "#25252b", x0 - 2, wallY - 1, cw + 4, 2);
    // Tower.
    const tx = x0 + Math.floor(cw / 2) - 9;
    stonewall(g, tx, roofTop + 6, 18, 28, "#85807a", "#3a3733", seed + 5);
    rr(g, "#14100c", tx + 6, roofTop + 12, 6, 9);
    rr(g, "#6a5a30", tx + 7, roofTop + 14, 4, 6);
    g.fillStyle = "#33333c";
    for (let i = 0; i < 12; i++) g.fillRect(tx + 9 - i - 0, roofTop + 6 - 0 - i, 1, 1);
    // Spire.
    for (let i = 0; i < 12; i++) {
      rr(g, i % 2 ? "#33333c" : "#3b3b45", tx + 1 + i, roofTop + 5 - i, 18 - i * 2, 1);
    }
    rr(g, "#22222a", tx + 8, roofTop - 8, 2, 4);
    rr(g, "#c8b078", tx + 8, roofTop - 12, 2, 6);
    rr(g, "#c8b078", tx + 6, roofTop - 10, 6, 2);
    // Door and windows.
    door(g, x0 + Math.floor(cw / 2) - 5, wallY + 3, 10, 13, true);
    window_(g, x0 + 10, wallY + 5, false, false);
    window_(g, x0 + cw - 15, wallY + 5, false, false);
    // Rose window, cracked.
    rr(g, "#14100c", tx + 5, roofTop + 24, 8, 8);
    rr(g, "#2a3a55", tx + 6, roofTop + 25, 6, 6);
    rr(g, "#14100c", tx + 8, roofTop + 25, 1, 6);
    // The golden rainbow being painted, left of the door: finished arcs, then sketch lines.
    const cx = x0 + 22, cyc = wallY + 15;
    const bands = ["#f6d24a", "#e9a825", "#ffe08a", "#c88a1a", "#f2c13a"];
    for (let k = 0; k < (opts.noRainbow ? 0 : bands.length); k++) {
      const rad = 14 - k * 2;
      for (let a = Math.PI; a <= Math.PI * 2; a += 0.04) {
        const px = Math.round(cx + Math.cos(a) * rad), py = Math.round(cyc + Math.sin(a) * rad);
        const done = a < Math.PI * 1.72;
        if (px < x0 + 2 || px > x0 + 42) continue;
        if (done) { g.fillStyle = bands[k]; g.fillRect(px, py, 1, 2); }
        else if ((px + py) % 3 === 0) { g.fillStyle = "#5a5240"; g.fillRect(px, py, 1, 1); }
      }
    }
    lit(x0 + 10, wallY + 5, 14, "rgba(120,140,200,0.18)");
    lights.push({ x: x0 + Math.floor(cw / 2), y: wallY + 8, r: 22, color: "rgba(255,200,110,0.25)" });
  }
  // Wall base shadow.
  rr(g, "rgba(0,0,0,0.25)", x0, H - 3, b.w * TS, 3);
  return { cv, gx: b.c * TS - x0, gy: (b.r + b.h) * TS - H, lights };
}

// ----------------------------------------------------------------- decor

export interface DecorArt { cv: Cvs; ox: number; oy: number }
export function makeDecor(d: Decor): DecorArt {
  const W = d.w * TS + 8, H = d.h * TS + (d.kind === "train" ? 30 : d.kind === "pillar" ? 26 : 16);
  const { cv, g } = mk(W, H);
  const ox = 4, base = H;
  const sh = (x: number, y: number, w: number) => rr(g, "rgba(0,0,0,0.3)", x, y, w, 2);
  switch (d.kind) {
    case "fountain": {
      sh(ox + 1, base - 3, 30);
      stonewall(g, ox + 1, base - 22, 30, 20, "#6e6a64", "#2f2c29", 77);
      rr(g, "#4a4640", ox + 3, base - 22, 26, 8);
      rr(g, "#1c1a17", ox + 5, base - 20, 22, 5);
      rr(g, "#3a3a28", ox + 8, base - 19, 5, 2);
      stonewall(g, ox + 12, base - 34, 8, 14, "#7a766f", "#2f2c29", 78);
      rr(g, "#4a4640", ox + 10, base - 36, 12, 3);
      rr(g, "#3a3328", ox + 14, base - 30, 1, 6);
      break;
    }
    case "bench": {
      sh(ox, base - 2, 32);
      rr(g, "#3a2c20", ox + 1, base - 9, 30, 4);
      rr(g, "#4e3d2d", ox + 1, base - 11, 30, 3);
      rr(g, "#251a12", ox + 3, base - 6, 3, 5);
      rr(g, "#251a12", ox + 26, base - 6, 3, 5);
      break;
    }
    case "crate": {
      sh(ox, base - 2, 16);
      planks(g, ox + 1, base - 13, 14, 12, "#5b4631", "#2a1e14", 88);
      rr(g, "#2a1e14", ox + 1, base - 13, 14, 1);
      rr(g, "#2a1e14", ox + 1, base - 2, 14, 1);
      break;
    }
    case "barrel": {
      sh(ox + 2, base - 2, 12);
      rr(g, "#5b4631", ox + 3, base - 13, 10, 12);
      rr(g, "#2a1e14", ox + 3, base - 10, 10, 1);
      rr(g, "#2a1e14", ox + 3, base - 5, 10, 1);
      rr(g, "#6b573d", ox + 4, base - 14, 8, 2);
      break;
    }
    case "anvil": {
      sh(ox + 2, base - 2, 12);
      rr(g, "#2a2a30", ox + 3, base - 8, 10, 3);
      rr(g, "#3a3a42", ox + 1, base - 11, 14, 3);
      rr(g, "#4a4a54", ox + 1, base - 11, 14, 1);
      rr(g, "#2a2a30", ox + 5, base - 5, 6, 4);
      rr(g, "#ff7a2a", ox + 9, base - 12, 3, 1);
      break;
    }
    case "grave": {
      sh(ox + 2, base - 2, 12);
      rr(g, "#6a6862", ox + 4, base - 13, 8, 12);
      rr(g, "#6a6862", ox + 5, base - 14, 6, 1);
      rr(g, "#3a3935", ox + 6, base - 11, 4, 1);
      rr(g, "#3a3935", ox + 6, base - 9, 4, 1);
      rr(g, "#4a5a30", ox + 3, base - 3, 10, 2);
      break;
    }
    case "cross": {
      sh(ox + 2, base - 2, 12);
      rr(g, "#4a3a2c", ox + 7, base - 14, 2, 13);
      rr(g, "#4a3a2c", ox + 4, base - 11, 8, 2);
      rr(g, "#4a5a30", ox + 3, base - 3, 10, 2);
      break;
    }
    case "post": {
      sh(ox + 4, base - 2, 8);
      rr(g, "#2a1e14", ox + 7, base - 26, 2, 25);
      rr(g, "#2a1e14", ox + 7, base - 26, 6, 2);
      rr(g, "#1c1815", ox + 11, base - 24, 4, 5);
      rr(g, "#ffc860", ox + 12, base - 23, 2, 3);
      break;
    }
    case "dummy": {
      // A ventriloquist's dummy on a stool: 0 "spoon" (wooden, with a long chin) and 1 "cow" (spotted).
      sh(ox + 3, base - 2, 10);
      rr(g, "#3a2c20", ox + 4, base - 6, 8, 2);
      rr(g, "#251a12", ox + 5, base - 4, 1, 3);
      rr(g, "#251a12", ox + 10, base - 4, 1, 3);
      if (d.variant === 0) {
        rr(g, "#c9a36a", ox + 5, base - 13, 6, 7);
        rr(g, "#a88246", ox + 6, base - 7, 4, 1);
        rr(g, "#2a1f18", ox + 6, base - 11, 1, 1); rr(g, "#2a1f18", ox + 9, base - 11, 1, 1);
        rr(g, "#7a3a2a", ox + 5, base - 15, 6, 2);
        rr(g, "#ddd", ox + 7, base - 16, 2, 1);
      } else {
        rr(g, "#e8e4da", ox + 4, base - 13, 8, 7);
        rr(g, "#2a2a2a", ox + 5, base - 12, 2, 2); rr(g, "#2a2a2a", ox + 9, base - 10, 2, 2);
        rr(g, "#d8a0a0", ox + 6, base - 8, 4, 2);
        rr(g, "#e8e4da", ox + 3, base - 15, 2, 2); rr(g, "#e8e4da", ox + 11, base - 15, 2, 2);
        rr(g, "#2a1f18", ox + 6, base - 11, 1, 1); rr(g, "#2a1f18", ox + 9, base - 11, 1, 1);
      }
      break;
    }
    case "sign": {
      sh(ox + 2, base - 2, 12);
      if (d.variant === 2) {
        // A boundary stone with a carved plate.
        rr(g, "#6c6a64", ox + 3, base - 15, 10, 14);
        rr(g, "#7a786f", ox + 4, base - 16, 8, 2);
        rr(g, "#4a4842", ox + 3, base - 4, 10, 3);
        rr(g, "#d8c88a", ox + 5, base - 12, 6, 5);
        rr(g, "#6a5a30", ox + 6, base - 11, 4, 1);
        rr(g, "#6a5a30", ox + 6, base - 9, 4, 1);
        rr(g, "#4a5a30", ox + 3, base - 3, 3, 2);
      } else if (d.variant === 1) {
        // A notice board on two posts, with a pinned paper.
        rr(g, "#2a1e14", ox + 2, base - 15, 2, 14);
        rr(g, "#2a1e14", ox + 12, base - 15, 2, 14);
        rr(g, "#5b4631", ox + 1, base - 16, 14, 9);
        rr(g, "#2a1e14", ox + 1, base - 16, 14, 1);
        rr(g, "#d8c88a", ox + 3, base - 14, 6, 6);
        rr(g, "#c8b878", ox + 10, base - 13, 4, 4);
        rr(g, "#6a5a30", ox + 4, base - 13, 4, 1);
        rr(g, "#6a5a30", ox + 4, base - 11, 3, 1);
        rr(g, "#7a2a2a", ox + 5, base - 15, 1, 1);
      } else {
        // A signpost with a pointing board.
        rr(g, "#2a1e14", ox + 7, base - 20, 2, 19);
        rr(g, "#5b4631", ox + 2, base - 20, 12, 7);
        rr(g, "#2a1e14", ox + 2, base - 20, 12, 1);
        rr(g, "#2a1e14", ox + 2, base - 14, 12, 1);
        rr(g, "#d8c88a", ox + 4, base - 18, 8, 3);
        rr(g, "#6a5a30", ox + 5, base - 17, 6, 1);
        rr(g, "#4a5a30", ox + 5, base - 3, 6, 2);
      }
      break;
    }
    case "table": {
      // Tmin's table: a cloth, three upturned cups and a ball, all in plain view.
      sh(ox, base - 2, 32);
      rr(g, "#251a12", ox + 3, base - 10, 3, 9);
      rr(g, "#251a12", ox + 26, base - 10, 3, 9);
      rr(g, "#7a2a3a", ox + 1, base - 14, 30, 5);
      rr(g, "#5a1c2a", ox + 1, base - 10, 30, 1);
      rr(g, "#3a2c20", ox + 0, base - 15, 32, 2);
      for (let i = 0; i < 3; i++) {
        const x = ox + 3 + i * 10;
        rr(g, "#2a1d12", x, base - 22, 8, 8);
        rr(g, "#c9993a", x + 1, base - 22, 6, 7);
        rr(g, "#f0c860", x + 1, base - 22, 6, 1);
        rr(g, "#8a6a22", x + 1, base - 17, 6, 1);
      }
      rr(g, "#e8e4da", ox + 28, base - 17, 3, 3);
      break;
    }
    case "train": {
      // A stopped steam train: engine on the right, a carriage and a wagon behind it. Cold and rusty.
      sh(ox, base - 2, d.w * TS);
      const wheel = (x: number) => {
        rr(g, "#17140f", x, base - 9, 8, 8);
        rr(g, "#3a3633", x + 1, base - 8, 6, 6);
        rr(g, "#17140f", x + 3, base - 6, 2, 2);
      };
      // Wagon.
      planks(g, ox + 2, base - 22, 40, 15, "#5b4f40", "#2a2118", 301);
      rr(g, "#2a2118", ox + 2, base - 22, 40, 2);
      rr(g, "#3a3028", ox + 2, base - 9, 40, 2);
      wheel(ox + 6); wheel(ox + 30);
      // Carriage with windows.
      planks(g, ox + 46, base - 27, 44, 20, "#4a5a52", "#222b27", 302);
      rr(g, "#2a3430", ox + 46, base - 29, 44, 3);
      rr(g, "#3a3028", ox + 46, base - 9, 44, 2);
      for (let i = 0; i < 4; i++) {
        rr(g, "#14100c", ox + 50 + i * 10, base - 23, 7, 8);
        rr(g, i === 2 ? "#e8b04a" : "#1b2330", ox + 51 + i * 10, base - 22, 5, 6);
      }
      wheel(ox + 50); wheel(ox + 76);
      // Engine.
      rr(g, "#26262c", ox + 96, base - 24, 44, 17);
      rr(g, "#3a3a42", ox + 96, base - 24, 44, 3);
      rr(g, "#7a2a22", ox + 96, base - 12, 44, 3);
      rr(g, "#26262c", ox + 96, base - 33, 16, 10);
      rr(g, "#14100c", ox + 99, base - 31, 10, 5);
      rr(g, "#1b2330", ox + 100, base - 30, 8, 3);
      rr(g, "#17140f", ox + 124, base - 30, 7, 8);
      rr(g, "#3a3a42", ox + 123, base - 31, 9, 2);
      rr(g, "#7a6a30", ox + 114, base - 28, 6, 4);
      rr(g, "#2a2a30", ox + 138, base - 18, 3, 8);
      wheel(ox + 100); wheel(ox + 114); wheel(ox + 128);
      // Rust streaks.
      g.fillStyle = "rgba(140,70,30,0.45)";
      for (let i = 0; i < 14; i++) g.fillRect(ox + 8 + i * 10, base - 22 + ((i * 5) % 9), 1, 6);
      break;
    }
    case "cart": {
      sh(ox, base - 2, 16);
      rr(g, "#3a3028", ox + 1, base - 12, 14, 8);
      rr(g, "#2a2118", ox + 1, base - 12, 14, 2);
      rr(g, "#23201c", ox + 3, base - 12, 10, 3);
      rr(g, "#17140f", ox + 2, base - 5, 4, 4);
      rr(g, "#17140f", ox + 10, base - 5, 4, 4);
      rr(g, "#c9a23a", ox + 5, base - 14, 2, 2);
      rr(g, "#e0c060", ox + 9, base - 14, 2, 2);
      break;
    }
    case "pile": {
      sh(ox, base - 2, 16);
      rr(g, "#4a4640", ox + 2, base - 5, 12, 4);
      rr(g, "#5a564f", ox + 4, base - 8, 8, 4);
      rr(g, "#6a655d", ox + 6, base - 10, 4, 3);
      rr(g, "#c9a23a", ox + 5, base - 6, 2, 1);
      rr(g, "#e0c060", ox + 9, base - 8, 1, 1);
      break;
    }
    case "pillar": {
      sh(ox + 2, base - 2, 12);
      rr(g, "#4e4a44", ox + 3, base - 4, 10, 3);
      rr(g, "#6c6a64", ox + 4, base - 20, 8, 17);
      rr(g, "#7a786f", ox + 3, base - 22, 10, 3);
      rr(g, "#4a4842", ox + 5, base - 18, 1, 14);
      rr(g, "#1c1815", ox + 6, base - 26, 4, 4);
      rr(g, "#c8b078", ox + 7, base - 25, 2, 2);
      break;
    }
    case "villager": {
      // The crowd listening to Roboklop: drab people seen from behind.
      const cols = ["#5a4a42", "#4a525a", "#5a5a42", "#523a4a", "#42524a"];
      const c = cols[d.variant % cols.length];
      sh(ox + 3, base - 2, 10);
      rr(g, c, ox + 4, base - 11, 8, 9);
      rr(g, "#d4a98a", ox + 5, base - 16, 6, 5);
      rr(g, ["#2a1f18", "#6a5a3a", "#1a1a1a", "#8a6a3a", "#3a2a22"][d.variant % 5], ox + 5, base - 17, 6, 3);
      rr(g, "#2a2a2a", ox + 4, base - 3, 3, 2);
      rr(g, "#2a2a2a", ox + 9, base - 3, 3, 2);
      break;
    }
  }
  return { cv, ox, oy: base };
}

import { heroIsFemale } from "../hero-gender";

// ---------------------------------------------------------------- people

export interface Look {
  skin: string;
  hair: string;
  body: string;
  accent: string;
  legs: string;
  extra?: "tophat" | "cap" | "hood" | "straw" | "beret" | "fedora" | "apron" | "glasses" | "hat" | "wifhat" | "warlock" | "cowhead" | "spoonhead" | "longhair" | "none";
  big?: boolean;
  hasRod?: boolean;
  hasBrush?: boolean;
  /** No ordinary arms drawn: the character's arms are drawn separately (Freddy Longarms). */
  noArms?: boolean;
}

export const LOOKS: Record<string, Look> = {
  hero: { skin: "#f1c9a0", hair: "#3a2a22", body: "#2b6cc4", accent: "#1d4a8a", legs: "#2a2a2a", extra: "none" },
  utregg: { skin: "#e0b898", hair: "#7a4a22", body: "#3a7a5a", accent: "#1a3a2a", legs: "#3a2a22", extra: "cap" },
  xander: { skin: "#c99a78", hair: "#2a2a30", body: "#6a2a2a", accent: "#3a1a1a", legs: "#222226", extra: "none" },
  smug: { skin: "#e6bd98", hair: "#c8b060", body: "#4a4a6a", accent: "#2a2a44", legs: "#2a2a2a", extra: "glasses" },
  jerry: { skin: "#d9a07a", hair: "#d9a07a", body: "#d9a07a", accent: "#c08a66", legs: "#5a4a32", extra: "none" },
  lorimer: { skin: "#d4a07a", hair: "#2a2018", body: "#6a4a32", accent: "#2a2018", legs: "#2a2a2a", extra: "apron" },
  dionysus: { skin: "#e0b898", hair: "#222", body: "#5a2f6a", accent: "#2a1432", legs: "#241a2a", extra: "tophat" },
  roboklop: { skin: "#d9b08a", hair: "#1a1a1a", body: "#3a3a46", accent: "#d9a82a", legs: "#1c1c22", extra: "hat", big: true },
  henn: { skin: "#cfae94", hair: "#555", body: "#4a4d52", accent: "#2f3135", legs: "#2a2c30", extra: "hood" },
  tmin: { skin: "#e0b898", hair: "#2a1f18", body: "#3f6a3a", accent: "#2a4a26", legs: "#3a2a22", extra: "cap" },
  zackds: { skin: "#d9b08a", hair: "#6a5a3a", body: "#6a7a6a", accent: "#445544", legs: "#3a4a52", extra: "straw", hasRod: true },
  jaxopaxo: { skin: "#e0b898", hair: "#3a2a22", body: "#e6e2d8", accent: "#e9a825", legs: "#4a4a52", extra: "beret", hasBrush: true },
  webtree: { skin: "#cfae94", hair: "#777", body: "#6a5f58", accent: "#8a8278", legs: "#2f2a26", extra: "glasses" },
  henrysuso: { skin: "#e0b898", hair: "#5a3a22", body: "#2e2a38", accent: "#e8e2d0", legs: "#26222e", extra: "wifhat" },
  snassy: { skin: "#d8c4b0", hair: "#d6d6ee", body: "#4a2a6a", accent: "#2a1440", legs: "#1a1226", extra: "warlock" },
  oldlady: { skin: "#e6c4a8", hair: "#d8d8de", body: "#7a4a7e", accent: "#4a2a52", legs: "#3a2a3e", extra: "glasses" },
  oldman: { skin: "#e0bc9e", hair: "#d8d8de", body: "#8a6a4a", accent: "#5a4430", legs: "#4a4a56", extra: "none" },
  cow: { skin: "#efe9dc", hair: "#2a2a2a", body: "#f4f0e6", accent: "#2a2a2a", legs: "#3a3a3a", extra: "cowhead" },
  georgia: { skin: "#e6bd98", hair: "#6a3a22", body: "#7a5a2a", accent: "#4a3418", legs: "#2e2a24", extra: "glasses" },
  charm: { skin: "#d9b08a", hair: "#1e1e24", body: "#3a5a6a", accent: "#22343e", legs: "#2a2a30", extra: "cap" },
  agnostic: { skin: "#e0b898", hair: "#8a8a8a", body: "#5a5a5e", accent: "#3a3a3e", legs: "#2c2c30", extra: "fedora" },
  mechanisus: { skin: "#cfae94", hair: "#2a2018", body: "#5a2a2a", accent: "#3a1a1a", legs: "#26222a", extra: "hood" },
  spoon: { skin: "#cfd3d8", hair: "#8a8f96", body: "#b9bec6", accent: "#7a8088", legs: "#5a5f66", extra: "spoonhead" },
};

const BASE = [
  "...hhhh...",
  "..hhhhhh..",
  "..hssssh..",
  "..sesses..",
  "..ssssss..",
  "...bbbb...",
  ".bbbbbbbb.",
  ".bbaaaabb.",
  ".sbaaaabs.",
  "..bbbbbb..",
  "..bb..bb..",
  "..ll..ll..",
  "..ll..ll..",
  ".kkk..kkk.",
];
const BIG = [
  "....hhhhhh....",
  "...hhhhhhhh...",
  "...hssssssh...",
  "...sesssses...",
  "...ssssssss...",
  "..bbbbbbbbbb..",
  ".bbbbbbbbbbbb.",
  ".bbaaaaaaaabb.",
  ".sbaaaaaaaabs.",
  ".sbbbbbbbbbbs.",
  "..bbbbbbbbbb..",
  "..bbb....bbb..",
  "..lll....lll..",
  "..lll....lll..",
  ".kkkk....kkkk.",
];

/**
 * The hero's powers (godhood, the whirlwind spin) change how he is drawn. The map screens use this hook; the mazes,
 * the death scenes and the bus stop switch it off while they are shown (`blockHeroFx`).
 */
export const heroFx: { handler: ((g: Ctx, x: number, y: number, face: number, step: number, bob: number) => boolean) | null; blocked: number } = { handler: null, blocked: 0 };
export function blockHeroFx(): () => void {
  heroFx.blocked++;
  return () => {
    heroFx.blocked--;
  };
}

/** Draw a person with their feet at (x, y). `step` animates the walk, 0 for standing. */
export function drawPerson(g: Ctx, look: Look, x: number, y: number, face: number, step: number, bob = 0) {
  if (look === LOOKS.hero && heroFx.handler && heroFx.blocked === 0 && heroFx.handler(g, x, y, face, step, bob)) return;
  drawPersonRaw(g, look, x, y, face, step, bob);
}

/** The hero in his ordinary clothes, whatever his powers. */
export function drawPersonRaw(g: Ctx, look: Look, x: number, y: number, face: number, step: number, bob = 0) {
  const rows = look.big ? BIG : BASE;
  const w = rows[0].length;
  const h = rows.length;
  const ox = Math.round(x - w / 2), oy = Math.round(y - h + bob);
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fillRect(ox + 1, Math.round(y) - 1, w - 2, 2);
  const pal: Record<string, string> = { h: look.hair, s: look.skin, b: look.body, a: look.accent, l: look.legs, k: "#1a1512", e: "#1a1a1a" };
  const legShift = step === 1 ? -1 : step === 2 ? 1 : 0;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const ch = rows[j][face < 0 ? w - 1 - i : i];
      if (ch === ".") continue;
      const ci = face < 0 ? w - 1 - i : i;
      if (look.noArms && !look.big && j >= 6 && j <= 8 && (ci === 1 || ci === w - 2)) continue;
      let dy = 0;
      if (j >= h - 4 && legShift) dy = (i < w / 2 ? legShift : -legShift) < 0 ? -1 : 0;
      g.fillStyle = pal[ch] ?? "#f0f";
      g.fillRect(ox + i, oy + j + dy, 1, 1);
    }
  }
  const px = (cx: number, cy: number, cw: number, ch2: number, col: string) => {
    g.fillStyle = col;
    g.fillRect(ox + cx, oy + cy, cw, ch2);
  };
  // The Quest hero plays as a woman when the player chose so on the login page (long hair, a small bow).
  const extra = look.extra === "longhair" || (look === LOOKS.hero && heroIsFemale()) ? "longhair" : look.extra;
  switch (extra) {
    case "longhair":
      px(1, 1, 1, 5, look.hair); px(8, 1, 1, 5, look.hair); px(2, 5, 1, 1, look.hair); px(7, 5, 1, 1, look.hair); px(2, 1, 6, 1, look.hair);
      px(face < 0 ? 7 : 2, 0, 1, 1, "#e8708f"); px(face < 0 ? 8 : 1, 0, 1, 1, "#e8708f");
      break;
    case "tophat": px(2, -4, 6, 5, "#17121c"); px(1, 0, 8, 1, "#17121c"); px(2, -2, 6, 1, "#8a3a5a"); break;
    case "cap": px(2, 0, 6, 2, "#2a4a26"); px(face < 0 ? 0 : 6, 1, 4, 1, "#2a4a26"); break;
    case "hood": px(1, 0, 8, 6, "#3a3d42"); px(3, 2, 4, 3, look.skin); px(4, 3, 1, 1, "#1a1a1a"); px(6, 3, 1, 1, "#1a1a1a"); break;
    case "warlock":
      // A tall pointed purple hat with a pale band, and a long white beard.
      px(4, -5, 2, 1, "#3a1f5a"); px(3, -4, 4, 1, "#3a1f5a"); px(3, -3, 4, 1, "#4a2a6a"); px(2, -2, 6, 1, "#4a2a6a"); px(1, -1, 8, 1, "#3a1f5a"); px(2, -1, 6, 1, "#e8d878");
      px(2, 3, 1, 2, "#e4e4f0"); px(7, 3, 1, 2, "#e4e4f0"); px(3, 4, 4, 2, "#e4e4f0");
      break;
    case "straw": px(0, 1, 10, 1, "#c8a85a"); px(2, -1, 6, 2, "#d9bb6a"); break;
    case "fedora": px(1, 0, 8, 1, "#4a2e1a"); px(2, -3, 6, 3, "#7a5230"); px(2, -1, 6, 1, "#d9c08a"); break;
    case "beret": px(1, 0, 8, 2, "#7a2a3a"); px(4, -1, 1, 1, "#7a2a3a"); break;
    case "apron": px(3, 7, 4, 6, "#4a3422"); break;
    case "glasses": px(3, 3, 4, 1, "#c8c8d0"); break;
    case "cowhead":
      // A cow's head on an ordinary body: horns, floppy ears, black patches and a pink muzzle.
      px(2, -2, 1, 2, "#e8dcc0"); px(7, -2, 1, 2, "#e8dcc0"); px(1, -3, 1, 1, "#e8dcc0"); px(8, -3, 1, 1, "#e8dcc0");
      px(0, 1, 2, 2, "#2a2a2a"); px(8, 1, 2, 2, "#2a2a2a"); px(1, 2, 1, 1, "#f0a8a8"); px(8, 2, 1, 1, "#f0a8a8");
      px(2, 0, 6, 5, "#f6f3ec");
      px(2, 0, 3, 2, "#1f1f1f"); px(6, 2, 2, 2, "#2a2a2a");
      px(3, 2, 1, 1, "#ffffff"); px(6, 2, 1, 1, "#ffffff"); px(3, 2, 1, 1, "#111111"); px(6, 2, 1, 1, "#111111");
      px(3, 3, 4, 2, "#f2a8ad"); px(4, 4, 1, 1, "#a04a5a"); px(5, 4, 1, 1, "#a04a5a");
      break;
    case "spoonhead":
      // A silver spoon's bowl for a head, with a shine and a tiny upside-down smile.
      px(3, -3, 4, 1, "#9aa2b0"); px(2, -2, 6, 1, "#aab2c0");
      px(2, -1, 6, 6, "#c9cfd9"); px(3, 5, 4, 0, "#9aa2b0");
      px(2, -1, 1, 6, "#aab2c0"); px(7, -1, 1, 6, "#8a92a0");
      px(3, -1, 2, 3, "#f2f5fa"); px(3, -1, 1, 1, "#ffffff");
      px(3, 1, 1, 1, "#2a2f3a"); px(6, 1, 1, 1, "#2a2f3a");
      px(4, 3, 2, 1, "#2a2f3a"); px(3, 2, 1, 1, "#2a2f3a"); px(6, 2, 1, 1, "#2a2f3a");
      px(2, 4, 6, 1, "#8a92a0"); px(4, 5, 2, 1, "#9aa2b0");
      break;
    case "wifhat":
      // The dog-wif-hat beanie: pink knit with a rolled brim, and a gentleman's bow tie.
      px(2, -2, 6, 1, "#f08fb4");
      px(1, -1, 8, 2, "#f08fb4");
      px(1, 1, 8, 1, "#d86a96");
      px(3, -1, 1, 1, "#ffc0d8");
      px(6, -2, 1, 1, "#d86a96");
      px(3, 5, 4, 1, "#7a1f3a");
      px(4, 5, 2, 1, "#c93a5a");
      break;
    case "hat": px(1, -2, 12, 3, "#1a1a1a"); px(3, -4, 8, 3, "#1a1a1a"); px(3, -2, 8, 1, "#d9a82a"); break;
    default: break;
  }
  if (look.hasRod) {
    const dir = face < 0 ? -1 : 1;
    g.fillStyle = "#6a4a28";
    for (let k = 0; k < 14; k++) g.fillRect(Math.round(x + dir * (5 + k)), Math.round(y - 10 - k * 0.8), 1, 1);
  }
  if (look.hasBrush) {
    const dir = face < 0 ? -1 : 1;
    g.fillStyle = "#6a4a28";
    for (let k = 0; k < 6; k++) g.fillRect(Math.round(x + dir * (4 + k)), Math.round(y - 9 - k), 1, 1);
    g.fillStyle = "#f6d24a";
    g.fillRect(Math.round(x + dir * 10), Math.round(y - 16), 2, 2);
  }
}

// ----------------------------------------------------------- atmosphere

/** A tileable cloud of fog, drawn once and scrolled slowly across the screen. */
export function makeFog(): Cvs {
  const S = 128;
  const { cv, g } = mk(S, S);
  const img = g.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      // Wrap the noise so the tile repeats.
      const f = (a: number, b: number, sc: number, s: number) => {
        const gx = (a / S) * sc, gy = (b / S) * sc;
        const xi = Math.floor(gx), yi = Math.floor(gy), xf = gx - xi, yf = gy - yi;
        const m = sc | 0;
        const h = (i: number, j: number) => hash(((i % m) + m) % m, ((j % m) + m) % m, s);
        const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
        const A = h(xi, yi), B = h(xi + 1, yi), C = h(xi, yi + 1), D = h(xi + 1, yi + 1);
        return A + (B - A) * u + (C - A) * v + (A - B - C + D) * u * v;
      };
      const n = f(x, y, 4, 21) * 0.6 + f(x, y, 8, 22) * 0.4;
      const a = Math.max(0, n - 0.38) * 1.6;
      const i = (y * S + x) * 4;
      img.data[i] = 150; img.data[i + 1] = 160; img.data[i + 2] = 170; img.data[i + 3] = Math.floor(a * 90);
    }
  }
  g.putImageData(img, 0, 0);
  return cv;
}

export { BUILDINGS, DECOR, riverLeft };
export type { Tree, World };
