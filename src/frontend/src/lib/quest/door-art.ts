/**
 * The old door of the ghost town, drawn pixel by pixel (no flat colours): wormy planks with grain, knots, cracks, damp
 * and moss, rusted iron bands and rivets, a tarnished ring handle, a chipped and mossy stone arch, weathered pillars and
 * a dented brass plaque. Every function paints into a small canvas that is shown scaled up without smoothing.
 */
import type { Tod } from "../login-scene";

type G = CanvasRenderingContext2D;
type RGB = [number, number, number];

const hs = (x: number, y: number, s: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
/** Smooth value noise; `f` is the size of one noise cell in pixels. */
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
const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v | 0);
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];

/** How bright the stone is in the light of the hour. */
const LIGHT: Record<Tod, number> = { night: 0.62, dusk: 0.8, dawn: 0.95, midday: 1.05 };

function paint(g: G, W: number, H: number, f: (x: number, y: number) => RGB | null) {
  g.imageSmoothingEnabled = false;
  const img = g.createImageData(W, H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = f(x, y);
      const i = (y * W + x) * 4;
      if (!c) continue;
      img.data[i] = clamp(c[0]);
      img.data[i + 1] = clamp(c[1]);
      img.data[i + 2] = clamp(c[2]);
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
}

const MOSS: RGB = [64, 92, 44];

/** Stone with blocks, mortar, grain, chips and moss: one pixel of it. `bx`,`by`: position in the block, `bi`: block id. */
function stone(x: number, y: number, seed: number, bi: number, mortar: boolean, base: RGB, damp: number): RGB {
  if (mortar) return mul(base, 0.34 + 0.14 * hs(x, y, seed));
  const grain = 0.72 + 0.5 * vn(x, y, seed, 3) + 0.14 * hs(x, y, seed + 1);
  let c = mul(base, grain * (0.86 + 0.24 * hs(bi, 3, seed)));
  // Dark pits and pale flecks, like old sandstone.
  const fl = hs(x, y, seed + 9);
  if (fl > 0.965) c = mul(c, 0.55);
  else if (fl < 0.03) c = mul(c, 1.25);
  // Damp streaks and moss.
  const m = vn(x, y, seed + 5, 5);
  if (m > 0.62 - damp) c = mix(c, mul(MOSS, 0.8 + 0.5 * hs(x, y, seed + 2)), Math.min(0.85, (m - (0.62 - damp)) * 6));
  return c;
}

/** The stone archway: a ring of wedge-shaped stones round an opening, standing on a sill. W x H in pixels. */
export function drawArchFrame(g: G, W: number, H: number, tod: Tod) {
  const base = mul([140, 132, 116] as RGB, LIGHT[tod]);
  const R = W / 2;
  const T = 5;
  const SILL = 7;
  const inside = (x: number, y: number, r: number, side: number, bottom: number) => {
    if (y >= H - bottom) return false;
    if (y < R) return (x + 0.5 - R) ** 2 + (y + 0.5 - R) ** 2 <= r * r;
    return x >= side && x < W - side;
  };
  paint(g, W, H, (x, y) => {
    const out = inside(x, y, R, 0, 0);
    if (!out) return null;
    if (inside(x, y, R - T, T, SILL)) return null;
    let bi: number;
    let mortar: boolean;
    if (y >= H - SILL) {
      const bw = 15;
      bi = 100 + Math.floor(x / bw);
      mortar = x % bw === 0 || y === H - SILL;
    } else if (y < R) {
      const t = (Math.atan2(y + 0.5 - R, x + 0.5 - R) + Math.PI) / Math.PI;
      const n = 11;
      bi = Math.floor(t * n);
      const fr = t * n - bi;
      const ring = Math.hypot(x + 0.5 - R, y + 0.5 - R) > R - T * 0.55;
      // Two courses in the ring: the joints of the outer course are shifted.
      const t2 = ring ? t * n + 0.5 : t * n;
      mortar = t2 - Math.floor(t2) < 0.07 || (fr < 0.0 && false) || Math.abs(Math.hypot(x + 0.5 - R, y + 0.5 - R) - (R - T * 0.55)) < 0.5;
      bi += ring ? 40 : 0;
    } else {
      const bh = 10;
      const row = Math.floor((y - R) / bh);
      bi = 200 + row * 2 + (x < T ? 0 : 1);
      mortar = (y - R) % bh === 0 || x === T - 3;
    }
    let c = stone(x, y, 11, bi, mortar, base, 0.0 + (y > H * 0.6 ? 0.1 : 0));
    // Bevel: light on the inner upper edge, shadow on the outer edge.
    const edgeIn = !inside(x - 1, y, R - T, T, SILL) || !inside(x, y - 1, R - T, T, SILL) ? 1 : 0;
    const edgeOut = !inside(x + 1, y, R, 0, 0) || !inside(x, y + 1, R, 0, 0) ? 1 : 0;
    if (edgeIn && inside(x - 1, y, R - T, T, SILL) === false && hs(x, y, 3) > 0.3) c = mul(c, 1.18);
    if (edgeOut) c = mul(c, 0.6);
    // Chipped corners: a few missing bites.
    if (hs(Math.floor(x / 3), Math.floor(y / 3), 21) > 0.93 && !mortar) c = mul(c, 0.5);
    // The keystone at the top is lighter and carved.
    if (Math.abs(x + 0.5 - R) <= 4 && y < T + 3) {
      c = mul(c, 1.16);
      if (Math.abs(x + 0.5 - R) < 2 && y > 1 && y < 6) c = mul(c, 0.55);
      if (Math.abs(x + 0.5 - R) >= 3.5) c = mul(c, 0.5);
    }
    return c;
  });
  // Cracks running through the stones.
  g.fillStyle = "rgba(20,16,10,0.85)";
  for (const [sx, sy, dir] of [[3, Math.round(H * 0.45), 1], [W - 4, Math.round(H * 0.62), -1], [Math.round(R * 0.42), Math.round(R * 0.28), 1]] as const) {
    let x = sx;
    let y = sy;
    for (let i = 0; i < 9; i++) {
      g.fillRect(x, y, 1, 1);
      y += 1;
      x += Math.round((hs(i, sx, 7) - 0.4) * 2) * dir;
    }
  }
}

/** A weathered stone pillar of stacked blocks. */
export function drawPillar(g: G, W: number, H: number, tod: Tod, seed: number) {
  const base = mul([136, 128, 112] as RGB, LIGHT[tod]);
  paint(g, W, H, (x, y) => {
    const bh = 9 + Math.floor(hs(Math.floor(y / 9), 0, seed) * 4);
    const row = Math.floor(y / 11);
    const mortar = y % 11 === 0;
    let c = stone(x, y, seed, row + seed, mortar, base, y > H * 0.7 ? 0.14 : 0.0);
    if (x === 0) c = mul(c, 1.2);
    if (x === W - 1) c = mul(c, 0.55);
    void bh;
    return c;
  });
}

/** One leaf of the door. `side`: 0 for the left leaf, 1 for the right. */
export function drawLeaf(g: G, W: number, H: number, side: 0 | 1, tod: Tod) {
  const seed = 40 + side * 17;
  const wood: RGB = [96, 64, 36];
  const L = LIGHT[tod] * 0.95 + 0.1;
  const PW = 9;
  // Knots and cracks are placed once, then looked up for every pixel.
  const knots = Array.from({ length: 4 }, (_, i) => ({ x: hs(i, 1, seed) * W, y: H * (0.12 + hs(i, 2, seed) * 0.76), r: 2 + hs(i, 3, seed) * 2 }));
  const cracks = [0, 1].map((i) => ({ x: Math.floor(hs(i, 5, seed) * (W - 6)) + 3, y0: H * (0.05 + hs(i, 6, seed) * 0.3), len: H * (0.3 + hs(i, 7, seed) * 0.35), s: i }));
  const bands = [H * 0.2, H * 0.7];
  paint(g, W, H, (x, y) => {
    const p = Math.floor((x + side * 3) / PW);
    const plank = 0.78 + 0.42 * hs(p, 1, seed);
    const grain = 0.7 + 0.55 * vn(x + p * 13, y * 0.22, seed + p, 2.5);
    let c = mul(wood, plank * grain * (0.92 + 0.16 * hs(x, y, seed)) * L);
    // Worm holes and rot pits.
    if (hs(x, y, seed + 31) > 0.985) c = mul(c, 0.3);
    // Sun-bleached, greying wood near the top; damp and dark near the bottom.
    const bleach = Math.max(0, 1 - y / (H * 0.45)) * vn(x, y, seed + 2, 7);
    c = mix(c, [150, 140, 122], bleach * 0.45);
    if (y > H * 0.72) c = mul(c, 1 - ((y - H * 0.72) / (H * 0.28)) * 0.35);
    // Faded flakes of old green paint.
    const pf = vn(x, y, seed + 8, 4);
    if (pf > 0.8 && y < H * 0.5 && hs(p, 9, seed) > 0.6) c = mix(c, [58, 74, 58], 0.7);
    // Plank edges.
    const px = (x + side * 3) % PW;
    if (px === 0) c = mul(c, 0.3);
    else if (px === 1) c = mul(c, 1.12);
    for (const k of knots) {
      const d = Math.hypot(x - k.x, (y - k.y) * 0.6);
      if (d < k.r) c = mul(c, 0.55 + 0.35 * Math.abs(Math.sin(d * 1.7)));
    }
    for (const cr of cracks) {
      const yy = y - cr.y0;
      if (yy >= 0 && yy < cr.len && Math.abs(x - (cr.x + Math.round(Math.sin(yy * 0.5 + cr.s) * 1.4))) < 1) c = mul(c, 0.22);
    }
    // Mossy foot, and damp creeping up the outer edge.
    const mo = vn(x, y, seed + 40, 5);
    if (y > H * 0.86 && mo > 0.5) c = mix(c, mul(MOSS, 0.7 + 0.5 * hs(x, y, 4)), Math.min(0.9, (mo - 0.5) * 3));
    // Iron bands with rivets and rust.
    for (const by of bands) {
      const d = y - by;
      if (d >= 0 && d < 6) {
        let m = mul([54, 54, 60] as RGB, (0.8 + 0.4 * hs(x, y, seed + 5)) * L);
        if (d === 0) m = mul(m, 1.7);
        if (d === 5) m = mul(m, 0.5);
        const rust = vn(x, y, seed + 6, 3);
        if (rust > 0.52) m = mix(m, [140, 70, 30], Math.min(0.85, (rust - 0.52) * 3));
        if (x % 14 === 6 && (d === 2 || d === 3)) m = [170, 160, 140];
        return m;
      }
      // Rust drips under the rivets.
      if (d >= 6 && d < 15 && x % 14 >= 5 && x % 14 <= 7 && hs(Math.floor(x / 14), 1, seed) > 0.35) c = mix(c, [110, 56, 26], 0.5 * (1 - (d - 6) / 9));
    }
    return c;
  });
  // A bronze ring handle on an iron plate, green with age.
  const hx = side === 0 ? W - 10 : 9;
  const hy = Math.round(H * 0.5);
  const id = g.getImageData(hx - 8, hy - 8, 16, 16);
  for (let j = 0; j < 16; j++)
    for (let i = 0; i < 16; i++) {
      const dx = i - 8;
      const dy = j - 8 + 1;
      const d = Math.hypot(dx, dy);
      let col: RGB | null = null;
      if (Math.abs(dx) + Math.abs(j - 8) < 3) col = [50, 50, 56];
      if (Math.abs(d - 5) < 0.9 && j > 2) {
        col = mix([176, 128, 56], [86, 140, 104], vn(i, j, seed + 3, 2.5) > 0.5 ? 0.7 : 0.15);
        if (dy > 0) col = mul(col, 0.8);
      }
      if (col) {
        const k = (j * 16 + i) * 4;
        id.data[k] = clamp(col[0]);
        id.data[k + 1] = clamp(col[1]);
        id.data[k + 2] = clamp(col[2]);
      }
    }
  g.putImageData(id, hx - 8, hy - 8);
}

/** The brass plaque: bevelled, dented, tarnished, with verdigris in the corners and a rivet at each corner. */
export function drawPlaque(g: G, W: number, H: number, tod: Tod) {
  const L = LIGHT[tod] * 0.8 + 0.3;
  paint(g, W, H, (x, y) => {
    const base: RGB = [188, 146, 58];
    const n = 0.72 + 0.5 * vn(x, y, 61, 4) + 0.12 * hs(x, y, 62);
    let c = mul(base, n * L);
    // Tarnish: brown blotches, green at the edges.
    const t = vn(x, y, 63, 6);
    if (t > 0.62) c = mix(c, [120, 84, 34], Math.min(0.5, (t - 0.62) * 2.5));
    const edge = Math.min(x, y, W - 1 - x, H - 1 - y);
    const ve = vn(x, y, 64, 3);
    if (edge < 4 && ve > 0.62) c = mix(c, [82, 132, 100], Math.min(0.55, (ve - 0.62) * 3 + (4 - edge) * 0.05));
    // Bevel.
    if (edge === 0) c = mul(c, 0.4);
    else if (edge === 1) c = x === 1 || y === 1 ? mul(c, 1.35) : mul(c, 0.65);
    // Scratches and dents.
    if (hs(Math.floor(x / 2), Math.floor((y + x) / 3), 65) > 0.955) c = mul(c, 1.3);
    if (hs(Math.floor(x / 4), Math.floor(y / 4), 66) > 0.95) c = mul(c, 0.7);
    // Rivets.
    for (const [rx, ry] of [[4, 4], [W - 5, 4], [4, H - 5], [W - 5, H - 5]]) {
      const d = Math.hypot(x - rx, y - ry);
      if (d < 1.8) c = d < 1 ? [226, 200, 130] : mul(c, 0.5);
    }
    return c;
  });
}
