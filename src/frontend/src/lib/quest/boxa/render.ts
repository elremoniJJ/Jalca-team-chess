/**
 * The boxa, seen through the player's eyes: a small ray caster painted with old, stained, rotten textures, and a
 * lantern whose light does not reach far. Everything is drawn at 256 x 144 and scaled up with hard pixels.
 */
import { type Boxa, CARD_SPOT, LADDER, MH, MW, cellAt } from "./world";

export const RW = 256;
export const RH = 144;
const TEX = 32;
const FOV = 1.05;
const REACH = 7.2;

const hs = (a: number, b: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const vn = (x: number, y: number, s: number, f: number) => {
  const X = Math.floor(x / f);
  const Y = Math.floor(y / f);
  const fx = x / f - X;
  const fy = y / f - Y;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hs(X, Y + s);
  const b = hs(X + 1, Y + s);
  const c = hs(X, Y + 1 + s);
  const d = hs(X + 1, Y + 1 + s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
type RGB = [number, number, number];
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** Old logs: vertical planks with grain, knots, damp stains, moss. */
function logWall(x: number, y: number): RGB {
  const plank = Math.floor(x / 8);
  const gx = x % 8;
  let c = mix([70, 50, 32], [104, 76, 48], hs(plank, 3));
  c = mix(c, [40, 28, 18], vn(x * 2, y, 1, 6) * 0.5);
  if (gx === 0 || gx === 7) c = mix(c, [20, 13, 8], 0.7);
  if (hs(x, y + plank * 7) > 0.92) c = mix(c, [30, 20, 12], 0.6);
  const knot = Math.hypot(((plank * 13) % 5) + 2 + plank * 8 - x, 14 - y);
  if (knot < 3) c = mix(c, [24, 16, 10], 0.75);
  if (vn(x, y, 5, 9) > 0.7) c = mix(c, [58, 80, 44], 0.5 * Math.min(1, (vn(x, y, 5, 9) - 0.7) * 6));
  c = mix(c, [24, 20, 16], Math.max(0, (y - 16) / 40) * vn(x, y, 9, 10));
  return c;
}
/** Shelves with dusty jars and boxes. */
function shelf(x: number, y: number): RGB {
  const row = Math.floor(y / 11);
  const ly = y % 11;
  if (ly >= 9) return mix([74, 54, 34], [40, 28, 18], hs(x, row));
  if (ly === 0 && row > 0) return [30, 20, 12];
  const item = Math.floor(x / 5);
  const lx = x % 5;
  const empty = hs(item, row + 4) < 0.22;
  let c: RGB = [24, 17, 12];
  if (!empty) {
    const kind = Math.floor(hs(item, row) * 3);
    const h = 4 + Math.floor(hs(item, row + 9) * 5);
    if (ly >= 9 - h && lx < 4) {
      if (kind === 0) c = mix([90, 110, 70], [50, 70, 50], hs(x, y)); // a jar of green stuff
      else if (kind === 1) c = mix([110, 40, 40], [60, 24, 24], hs(x, y)); // something red
      else c = mix([92, 86, 64], [60, 54, 40], hs(x, y)); // a dusty box
      if (ly === 9 - h) c = [150, 146, 130];
    }
  }
  c = mix(c, [60, 56, 50], vn(x, y, 11, 5) * 0.35);
  return c;
}
/** Stacked crates with bands and broken slats. */
function crate(x: number, y: number): RGB {
  const bx = x % 16;
  const by = y % 16;
  let c = mix([96, 72, 44], [70, 50, 30], hs(Math.floor(x / 16), Math.floor(y / 16)));
  c = mix(c, [50, 36, 22], vn(x, y * 3, 13, 5) * 0.6);
  if (bx < 2 || bx > 13 || by < 2 || by > 13) c = mix(c, [30, 20, 12], 0.75);
  if (Math.abs(bx - by) < 2 || Math.abs(bx - (15 - by)) < 1) c = mix(c, [38, 26, 16], 0.6);
  if (hs(x, y) > 0.96) c = [20, 14, 8];
  return c;
}
/** The ladder going up into a square of grey light. */
function ladder(x: number, y: number): RGB {
  const sky: RGB = [120, 126, 132];
  let c = y < 10 ? sky : logWall(x, y);
  if (x === 8 || x === 9 || x === 22 || x === 23) c = mix([110, 78, 44], [70, 50, 28], hs(x, y));
  if (x > 9 && x < 22 && y % 7 === 3) c = [96, 68, 40];
  if (x > 9 && x < 22 && y >= 10 && y % 7 !== 3) c = mix(c, [10, 8, 6], 0.55);
  return c;
}

const mkTex = (f: (x: number, y: number) => RGB): Uint8ClampedArray => {
  const d = new Uint8ClampedArray(TEX * TEX * 3);
  for (let y = 0; y < TEX; y++)
    for (let x = 0; x < TEX; x++) {
      const c = f(x, y);
      const k = (y * TEX + x) * 3;
      d[k] = c[0];
      d[k + 1] = c[1];
      d[k + 2] = c[2];
    }
  return d;
};
let TEXS: Record<string, Uint8ClampedArray> | null = null;
const texs = () => {
  if (TEXS) return TEXS;
  TEXS = {
    "#": mkTex(logWall),
    S: mkTex(shelf),
    C: mkTex(crate),
    L: mkTex(ladder),
    floor: mkTex((x, y) => {
      let c = mix([52, 38, 26], [70, 52, 34], hs(Math.floor(x / 8), Math.floor(y / 32)));
      if (x % 8 === 0) c = mix(c, [16, 10, 6], 0.7);
      c = mix(c, [30, 22, 14], vn(x, y, 3, 7) * 0.6);
      if (vn(x + 40, y, 7, 8) > 0.78) c = mix(c, [44, 40, 24], 0.5);
      return c;
    }),
    ceil: mkTex((x, y) => {
      let c: RGB = [28, 22, 16];
      if (y % 16 < 3) c = [46, 34, 22];
      c = mix(c, [16, 12, 8], vn(x, y, 4, 6) * 0.5);
      return c;
    }),
  };
  return TEXS;
};

export interface Extras {
  /** Where Freddy's hand or face shows, for later parts of the quest; none yet. */
  none?: true;
}

/** The view. `card` says whether the lost card is still lying there. */
export function drawBoxa(g: CanvasRenderingContext2D, b: Boxa, card: boolean, img: ImageData): void {
  const T = texs();
  const px = img.data;
  const zbuf = new Float32Array(RW);
  const flick = 0.92 + 0.08 * Math.sin(b.t * 13) * Math.sin(b.t * 7.3) + 0.04 * Math.sin(b.t * 31);
  const bob = Math.round(Math.sin(b.walk * 5) * 1.2);
  const dirX = Math.cos(b.a);
  const dirY = Math.sin(b.a);
  const planeK = Math.tan(FOV / 2);
  const plX = -dirY * planeK;
  const plY = dirX * planeK;
  const horizon = RH / 2 + bob;
  const light = (d: number) => {
    const k = Math.max(0, 1 - d / REACH);
    return (0.05 + 0.95 * k * k) * flick;
  };
  // Floor and ceiling.
  const fl = T.floor;
  const ce = T.ceil;
  for (let y = 0; y < RH; y++) {
    const p0 = y - horizon;
    const p = Math.abs(p0) < 0.6 ? (p0 < 0 ? -0.6 : 0.6) : p0;
    const rowDist = (RH * 0.5) / Math.abs(p);
    const br = light(rowDist);
    const tex = p > 0 ? fl : ce;
    const lx0 = b.x + (dirX - plX) * rowDist;
    const ly0 = b.y + (dirY - plY) * rowDist;
    const sx = ((plX * 2) * rowDist) / RW;
    const sy = ((plY * 2) * rowDist) / RW;
    let fx = lx0;
    let fy = ly0;
    for (let x = 0; x < RW; x++) {
      const tx = Math.floor((fx - Math.floor(fx)) * TEX) & (TEX - 1);
      const ty = Math.floor((fy - Math.floor(fy)) * TEX) & (TEX - 1);
      const k = (ty * TEX + tx) * 3;
      const o = (y * RW + x) * 4;
      px[o] = tex[k] * br * (p > 0 ? 1 : 0.7);
      px[o + 1] = tex[k + 1] * br * (p > 0 ? 1 : 0.7);
      px[o + 2] = tex[k + 2] * br * (p > 0 ? 1 : 0.7);
      px[o + 3] = 255;
      fx += sx;
      fy += sy;
    }
  }
  // Walls.
  for (let x = 0; x < RW; x++) {
    const cam = (2 * x) / RW - 1;
    const rdx = dirX + plX * cam;
    const rdy = dirY + plY * cam;
    let mx = Math.floor(b.x);
    let my = Math.floor(b.y);
    const ddx = Math.abs(1 / (rdx || 1e-9));
    const ddy = Math.abs(1 / (rdy || 1e-9));
    let sdx: number;
    let sdy: number;
    const stx = rdx < 0 ? -1 : 1;
    const sty = rdy < 0 ? -1 : 1;
    sdx = (rdx < 0 ? b.x - mx : mx + 1 - b.x) * ddx;
    sdy = (rdy < 0 ? b.y - my : my + 1 - b.y) * ddy;
    let side = 0;
    let hit = "#";
    for (let i = 0; i < 40; i++) {
      if (sdx < sdy) {
        sdx += ddx;
        mx += stx;
        side = 0;
      } else {
        sdy += ddy;
        my += sty;
        side = 1;
      }
      if (mx < 0 || my < 0 || mx >= MW || my >= MH) break;
      const c = cellAt(mx, my);
      if (c === "#" || c === "S" || c === "C" || c === "L") {
        hit = c;
        break;
      }
    }
    const perp = side === 0 ? sdx - ddx : sdy - ddy;
    zbuf[x] = perp;
    const h = Math.min(RH * 3, Math.floor(RH / Math.max(0.05, perp)));
    const y0 = Math.floor(horizon - h / 2);
    let wx = side === 0 ? b.y + perp * rdy : b.x + perp * rdx;
    wx -= Math.floor(wx);
    const tx = Math.min(TEX - 1, Math.floor(wx * TEX));
    const tex = T[hit];
    const br = light(perp) * (side ? 0.78 : 1);
    for (let y = Math.max(0, y0); y < Math.min(RH, y0 + h); y++) {
      const ty = Math.min(TEX - 1, Math.floor(((y - y0) / h) * TEX));
      const k = (ty * TEX + tx) * 3;
      const o = (y * RW + x) * 4;
      // The ladder's hole of light is not dimmed by the dark.
      const lit = hit === "L" && ty < 10 ? Math.max(br, 0.55) : br;
      px[o] = tex[k] * lit;
      px[o + 1] = tex[k + 1] * lit;
      px[o + 2] = tex[k + 2] * lit;
    }
  }
  // The lost card: a pale shape on the floor, with a glint.
  if (card) sprite(px, zbuf, b, CARD_SPOT.x, CARD_SPOT.y, dirX, dirY, plX, plY, horizon, 0.25, (u, v, t) => {
    // u,v in 0..1 over the sprite. A card lying flat (drawn as an upright glow above the floor).
    const cardBody = u > 0.28 && u < 0.72 && v > 0.5 && v < 0.95;
    const glint = Math.abs(u - 0.5) + Math.abs(v - 0.55) < 0.42 + 0.08 * Math.sin(t * 5);
    if (cardBody) return [214, 200, 150, 1];
    if (glint) return [240, 220, 150, 0.22];
    return null;
  }, b.t);
  g.putImageData(img, 0, 0);
  // Vignette and the lantern's warm tint.
  const gr = g.createRadialGradient(RW / 2, RH / 2 + 8, 20, RW / 2, RH / 2, RW * 0.62);
  gr.addColorStop(0, "rgba(255,170,70,0.10)");
  gr.addColorStop(1, "rgba(0,0,0,0.6)");
  g.fillStyle = gr;
  g.fillRect(0, 0, RW, RH);
}

/** A flat picture standing up in the room, seen from the player (drawn behind nearer walls). */
function sprite(
  px: Uint8ClampedArray,
  zbuf: Float32Array,
  b: Boxa,
  sx: number,
  sy: number,
  dirX: number,
  dirY: number,
  plX: number,
  plY: number,
  horizon: number,
  size: number,
  pix: (u: number, v: number, t: number) => [number, number, number, number] | null,
  t: number,
): void {
  const rx = sx - b.x;
  const ry = sy - b.y;
  const inv = 1 / (plX * dirY - dirX * plY);
  const tx = inv * (dirY * rx - dirX * ry);
  const ty = inv * (-plY * rx + plX * ry);
  if (ty <= 0.15) return;
  const screenX = Math.floor((RW / 2) * (1 + tx / ty));
  const size2 = Math.abs(Math.floor((RH / ty) * size * 1.6));
  const top = Math.floor(horizon + (RH / ty) * 0.5 - size2);
  const br = Math.max(0.08, Math.pow(Math.max(0, 1 - ty / REACH), 1.6));
  for (let x = Math.max(0, screenX - size2 / 2); x < Math.min(RW, screenX + size2 / 2); x++) {
    const xi = Math.floor(x);
    if (ty >= zbuf[xi]) continue;
    const u = (xi - (screenX - size2 / 2)) / size2;
    for (let y = Math.max(0, top); y < Math.min(RH, top + size2); y++) {
      const v = (y - top) / size2;
      const c = pix(u, v, t);
      if (!c) continue;
      const o = (y * RW + xi) * 4;
      const a = c[3];
      px[o] = px[o] * (1 - a) + c[0] * br * a;
      px[o + 1] = px[o + 1] * (1 - a) + c[1] * br * a;
      px[o + 2] = px[o + 2] * (1 - a) + c[2] * br * a;
    }
  }
}
export const ladderSpot = LADDER;

/** Seconds a jump scare lasts. */
export const SCARE_SECS = 1.5;
/**
 * Freddy Longarms comes out of the dark: the picture dims, a pale face with wide eyes and a grin swells up from the
 * middle, and two long hands reach in from the sides. `k` is the seconds since it began.
 */
export function drawScare(g: CanvasRenderingContext2D, k: number): void {
  const grow = Math.min(1, k / 0.22);
  const fade = k > SCARE_SECS - 0.35 ? Math.max(0, (SCARE_SECS - k) / 0.35) : 1;
  g.save();
  g.globalAlpha = fade;
  g.fillStyle = `rgba(0,0,0,${0.78 * Math.min(1, k / 0.08)})`;
  g.fillRect(0, 0, RW, RH);
  const sh = k < 0.7 ? Math.round(Math.sin(k * 90) * 2) : 0;
  const cx = RW / 2 + sh;
  const cy = RH / 2 + 4;
  const s = 0.35 + 0.95 * grow;
  const P = (x: number, y: number, w: number, h: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(Math.round(cx + x * s), Math.round(cy + y * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)));
  };
  // Long arms and hands reaching in from both sides.
  for (const sg of [-1, 1]) {
    for (let i = 0; i < 6; i++) P(sg * (46 + i * 11) - 5, 14 - i * 3 - Math.sin(k * 20 + i) * 2, 12, 6, "#4f7a3a");
    P(sg * 106 - 8, -22, 16, 20, "#d9a67c");
    for (let f = 0; f < 4; f++) P(sg * 106 - 8 + f * 4.5, -36, 3, 15, "#d9a67c");
  }
  // Hair, head.
  P(-30, -58, 60, 16, "#7a3a1e");
  P(-32, -46, 64, 72, "#d9a67c");
  P(-32, -46, 6, 72, "#b88862");
  P(26, -46, 6, 72, "#b88862");
  // Eyes: white, with small, wild pupils.
  P(-24, -28, 18, 14, "#f4f0e2");
  P(6, -28, 18, 14, "#f4f0e2");
  const wob = Math.sin(k * 30) * 1.5;
  P(-16 + wob, -24, 5, 6, "#160808");
  P(14 + wob, -24, 5, 6, "#160808");
  P(-26, -32, 22, 3, "#3a1a0c");
  P(4, -32, 22, 3, "#3a1a0c");
  // A wide grin of crooked teeth.
  P(-22, 2, 44, 20, "#2a0c0c");
  for (let i = 0; i < 8; i++) {
    P(-21 + i * 5.3, 2 + (i % 2) * 1, 4, 7, "#efe6c8");
    P(-21 + i * 5.3, 15 - (i % 2) * 1, 4, 6, "#efe6c8");
  }
  g.restore();
  if (k < 0.16) {
    g.fillStyle = `rgba(255,255,255,${0.7 - k * 4})`;
    g.fillRect(0, 0, RW, RH);
  }
}
