/**
 * Level 4 (mountains) terrain art. Builds the whole 256x256 backdrop once per
 * map (ground, paths, mountains with ridges/snow/cliffs, chasm, cave doors)
 * and hands out 16x16 tile blits. Mountains are shaded from a height field
 * so neighbouring M tiles join into one massif instead of repeated triangles.
 */
const S = 256;
type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

function h2(x: number, y: number, s: number): number {
  let n = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  n = ((n ^ (n >> 13)) * 1274126177) | 0;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}
function vn(x: number, y: number, s: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = h2(xi, yi, s), b = h2(xi + 1, yi, s), c = h2(xi, yi + 1, s), d = h2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x: number, y: number, s: number) => vn(x, y, s) * 0.5 + vn(x * 2, y * 2, s + 1) * 0.3 + vn(x * 4, y * 4, s + 2) * 0.2;

/** Distance from every pixel to the nearest set pixel of `m` (0 on set pixels). */
function dist(m: Uint8Array): Float32Array {
  const d = new Float32Array(S * S).fill(1e4);
  for (let i = 0; i < S * S; i++) if (m[i]) d[i] = 0;
  const D = 1.414;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x; let v = d[i];
    if (x > 0) v = Math.min(v, d[i - 1] + 1);
    if (y > 0) { v = Math.min(v, d[i - S] + 1); if (x > 0) v = Math.min(v, d[i - S - 1] + D); if (x < S - 1) v = Math.min(v, d[i - S + 1] + D) }
    d[i] = v;
  }
  for (let y = S - 1; y >= 0; y--) for (let x = S - 1; x >= 0; x--) {
    const i = y * S + x; let v = d[i];
    if (x < S - 1) v = Math.min(v, d[i + 1] + 1);
    if (y < S - 1) { v = Math.min(v, d[i + S] + 1); if (x < S - 1) v = Math.min(v, d[i + S + 1] + D); if (x > 0) v = Math.min(v, d[i + S - 1] + D) }
    d[i] = v;
  }
  return d;
}

const dist1 = (_x: number, _y: number) => 99;
const GROUND = 0, MTN = 1, CHASM = 2;
const RAMP = ["#1f2026", "#2d2f36", "#3f424a", "#52555e", "#666973", "#7c7f89", "#969aa3", "#b2b5bc", "#ced1d6"].map(hex);
const SNOW = hex("#f6f9fc"), SNOWSH = hex("#b7c6d8"), SNOWMID = hex("#dbe5f0");
const FOOT = hex("#6e604c");

const cache = new Map<string, HTMLCanvasElement>();
const chasmMasks = new Map<string, Uint8Array>();

export function l4Backdrop(map: string[]): HTMLCanvasElement {
  const key = map.join("|");
  const hit = cache.get(key);
  if (hit) return hit;
  const tc = (r: number, c: number) => (r < 0 || c < 0 || r > 15 || c > 15 ? "M" : map[r][c]);
  const kind = (ch: string) => (ch === "M" || ch === "U" ? MTN : ch === "^" || ch === "=" ? CHASM : GROUND);
  const isPath = (ch: string) => ch === "p" || (ch >= "1" && ch <= "6") || ch === "@" || ch === "G";

  // ---- signed distance per class (tile masks), then jittered argmax ----
  const score: Float32Array[] = [];
  for (let k = 0; k < 3; k++) {
    const inside = new Uint8Array(S * S), outside = new Uint8Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const isK = kind(tc(y >> 4, x >> 4)) === k;
      inside[y * S + x] = isK ? 1 : 0; outside[y * S + x] = isK ? 0 : 1;
    }
    const dOut = dist(inside), dIn = dist(outside);
    const sc = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) {
      const x = i % S, y = (i / S) | 0;
      const sd = inside[i] ? dIn[i] - 0.5 : -dOut[i] + 0.5;
      const amp = k === MTN ? 7 : k === CHASM ? 10 : 0;
      sc[i] = sd + (fbm(x / 9, y / 9, 11 + k * 5) - 0.5) * amp + (k === CHASM ? (vn(x / 2.6, y / 2.6, 19) - 0.5) * 5 : 0) + (k === GROUND ? 0.3 : 0);
    }
    score.push(sc);
  }
  const cls = new Uint8Array(S * S);
  for (let i = 0; i < S * S; i++) {
    const x = i % S, y = (i / S) | 0, r = y >> 4, c = x >> 4;
    const ch = tc(r, c);
    if (ch === "U") { cls[i] = MTN; continue }
    if (tc(r - 1, c) === "U" && ch !== "U") { cls[i] = GROUND; continue }
    let best = GROUND;
    if (score[MTN][i] > score[best][i]) best = MTN;
    if (score[CHASM][i] > score[best][i]) best = CHASM;
    // never let jitter cover a tile that holds a person, a door's step or the gate
    if (isPath(ch) && kind(ch) === GROUND) best = GROUND;
    cls[i] = best;
  }
  const mMask = new Uint8Array(S * S), gMask = new Uint8Array(S * S), cMask = new Uint8Array(S * S), pMask = new Uint8Array(S * S);
  for (let i = 0; i < S * S; i++) {
    mMask[i] = cls[i] === MTN ? 1 : 0; gMask[i] = cls[i] === MTN ? 0 : 1; cMask[i] = cls[i] === CHASM ? 1 : 0;
    pMask[i] = isPath(tc((i / S / 16) | 0, (i % S) >> 4)) ? 1 : 0;
  }
  const dG = dist(gMask);      // inside mountain: distance to open land
  const dM = dist(mMask);      // on land: distance to mountain
  const dC = dist(cMask);
  const dP = dist(pMask);

  // ---- mountain height field ----
  const H = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) {
    if (cls[i] !== MTN) continue;
    const x = i % S, y = (i / S) | 0;
    const base = clamp(dG[i] / 64);
    const ridge = 1 - Math.abs(2 * fbm(x / 24, y / 24, 31) - 1);
    const crag = 1 - Math.abs(2 * fbm(x / 11 + 9, y / 11, 41) - 1);
    const sm = clamp(dG[i] / 10);
    H[i] = clamp(0.44 * base + 0.44 * ridge * sm + 0.07 * crag * sm);
  }
  const hAt = (x: number, y: number) => {
    x = clamp(x, 0, S - 1); y = clamp(y, 0, S - 1);
    const v = H[y * S + x];
    return v;
  };

  const img = new ImageData(S, S);
  const put = (i: number, c: RGB) => { img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = 255 };
  const below = (x: number, y: number, want: number, max: number) => { // steps down to first pixel not of class `want`
    for (let k = 1; k <= max; k++) { if (y + k >= S) return 99; if (cls[(y + k) * S + x] !== want) return k }
    return 99;
  };
  const above = (x: number, y: number, want: number, max: number) => {
    for (let k = 1; k <= max; k++) { if (y - k < 0) return 99; if (cls[(y - k) * S + x] !== want) return k }
    return 99;
  };

  const DIRT1 = hex("#b59d6e"), DIRT2 = hex("#98825a"), PATH = hex("#e4d4a2"), PATHE = hex("#86714a");
  const GRASS1 = hex("#74864a"), GRASS2 = hex("#587338"), FLOWER = [hex("#f4f2ea"), hex("#e3b341"), hex("#c9729f")];

  for (let i = 0; i < S * S; i++) {
    const x = i % S, y = (i / S) | 0;
    if (cls[i] === MTN) {
      const h = H[i];
      const sx = hAt(x + 1, y + 1) - hAt(x - 1, y - 1);
      const sh = clamp(sx * 11, -0.4, 0.4);
      const strata = (vn(x * 0.7, y * 0.18, 51) - 0.5) * 0.1;
      const v = clamp(h * 0.95 + sh + strata + 0.02);
      const fall = below(x, y, MTN, 8); // cliff face where land lies just south
      let col: RGB;
      if (fall <= 7 && (cls[(y + fall) * S + x] !== MTN)) {
        const streak = (vn(x * 1.1, y * 0.12, 61) - 0.5) * 0.35;
        const k = clamp((8 - fall) / 8); // nearer to the base = darker
        const idx = clamp(0.42 - 0.2 * k + streak, 0, 1) * (RAMP.length - 1);
        col = mix(RAMP[Math.floor(idx)], FOOT, 0.3);
        if (fall === 1) col = mix(col, hex("#1e1b20"), 0.55);
      } else {
        const f = v * (RAMP.length - 1), lo = Math.floor(f);
        col = RAMP[clamp(lo, 0, RAMP.length - 1)];
        col = mix(col, FOOT, clamp(1 - h / 0.3) * 0.55);
        if (h > 0.74 && sh > -0.06) col = v > 0.9 ? SNOW : SNOWMID;
        else if (h > 0.8) col = SNOWSH;
      }
      put(i, col);
    } else if (cls[i] === CHASM) {
      const n = above(x, y, CHASM, 8);
      let col: RGB;
      if (n <= 7) { // the wall of the drop, facing south
        const streak = (vn(x * 1.2, y * 0.12, 71) - 0.5) * 0.25;
        const t = clamp((n - 1) / 7 + streak * 0.6);
        col = mix(hex("#8d7f68"), hex("#17131a"), clamp(t * 1.15));
      } else {
        // far below: cold mist fading into a dark river with light glints
        const m = fbm(x / 7, y / 5, 72);
        const dn = below(x, y, CHASM, 40);
        const nearBottom = dn >= 99 ? 0 : clamp(1 - dn / 14);
        col = mix(hex("#1d1b33"), hex("#3a4a6a"), clamp(m * 1.2 - 0.15) * 0.9);
        if (nearBottom > 0) col = mix(col, hex("#274a66"), nearBottom * 0.75);
        const wave = Math.sin(x * 0.9 + (vn(x / 6, y / 3, 74) * 6)) > 0.93;
        if (wave && nearBottom > 0.2) col = hex("#7fb6d4");
        if (h2(x, y, 73) > 0.994) col = hex("#9fb7d4");
        const sideD = Math.min(dM[i], dist1(x, y));
        void sideD;
      }
      if (dC[i] === 0 && (dM[i] < 1.5)) col = mix(col, hex("#000000"), 0.3);
      put(i, col);
    } else {
      // open land
      const n1 = fbm(x / 22, y / 22, 81);
      let col = mix(DIRT1, DIRT2, clamp((n1 - 0.35) * 1.6));
      const hh = h2(x, y, 82);
      if (hh > 0.96) col = mix(col, hex("#7a6a48"), 0.6);
      else if (hh < 0.012) col = mix(col, hex("#e6dbb4"), 0.6);
      const gN = fbm(x / 9 + 40, y / 9, 83);
      const isP = dP[i] < 1.5 + (vn(x / 3, y / 3, 84) - 0.5) * 3.4 && dM[i] > 1;
      if (!isP && gN > 0.47) {
        const t = clamp((gN - 0.47) * 9);
        col = mix(col, h2(x, y, 85) > 0.55 ? GRASS2 : GRASS1, t);
        if (t > 0.7 && h2(x >> 1, y >> 1, 86) > 0.965) col = FLOWER[(h2(x >> 2, y >> 2, 87) * 3) | 0];
      }
      if (isP) {
        col = mix(PATH, hex("#d9c590"), clamp((n1 - 0.4) * 1.5));
        if (h2(x, y, 88) > 0.93) col = mix(col, PATHE, 0.6);
        const edge = dP[i] > 1.5 + (vn(x / 3, y / 3, 84) - 0.5) * 3.4 - 1.1;
        if (edge) col = mix(col, PATHE, 0.7);
      }
      // shade at the foot of mountains and chasm lips
      const up = above(x, y, GROUND, 7);
      if (up <= 6 && cls[(y - up) * S + x] === MTN) col = mix(col, hex("#2a2418"), 0.42 * (1 - (up - 1) / 6));
      else if (dM[i] < 4) col = mix(col, hex("#3a3222"), 0.13 * (1 - dM[i] / 4));
      const toC = below(x, y, GROUND, 2);
      if (toC <= 2 && cls[(y + toC) * S + x] === CHASM) col = mix(col, hex("#40372a"), toC === 1 ? 0.7 : 0.35);
      // scree at the foot
      if (dM[i] > 1.5 && dM[i] < 8 && h2(x, y, 89) > 0.955) col = mix(col, hex("#7d7f85"), 0.85);
      put(i, col);
    }
  }

  const cv = document.createElement("canvas");
  cv.width = S; cv.height = S;
  const g = cv.getContext("2d") as CanvasRenderingContext2D;
  g.putImageData(img, 0, 0);
  const R = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, h) };
  const onMtn = (x: number, y: number, w: number, h: number) => {
    for (const [px, py] of [[x, y], [x + w - 1, y], [x, y + h - 1], [x + w - 1, y + h - 1], [x + (w >> 1), y + h]]) {
      if (px < 0 || py < 0 || px >= S || py >= S || cls[py * S + px] !== MTN) return false;
    }
    return true;
  };

  // ---- pines on the foothills (drawn on mountain pixels only) ----
  for (let cy = 0; cy < S; cy += 9) for (let cx = 0; cx < S; cx += 9) {
    const jx = cx + Math.floor(h2(cx, cy, 91) * 6), jy = cy + Math.floor(h2(cx, cy, 92) * 6);
    if (h2(cx, cy, 93) < 0.42) continue;
    const i = Math.min(S - 1, jy + 8) * S + Math.min(S - 1, jx + 3);
    if (!(H[i] > 0.02 && H[i] < 0.4)) continue;
    const r = jy >> 4, c = jx >> 4;
    if (tc(r, c) === "U" || tc(r, c - 1) === "U" || tc(r, c + 1) === "U" || tc(r - 1, c) === "U") continue;
    const x = jx, y = jy;
    if (!onMtn(x, y, 7, 8)) continue;
    R(x + 3, y + 6, 1, 2, "#3e2a1a");
    R(x + 3, y, 1, 1, "#3f7a4a"); R(x + 2, y + 1, 3, 2, "#2f6040"); R(x + 1, y + 3, 5, 2, "#2a5537"); R(x, y + 5, 7, 1, "#24472f");
    R(x + 2, y + 1, 1, 1, "#5a9a62"); R(x + 1, y + 3, 1, 1, "#4f8c58"); R(x, y + 5, 1, 1, "#3f7a4a");
  }

  // ---- flat land decor: stones and grass tufts (never on paths or near edges) ----
  const openAt = (x: number, y: number, w: number, h: number) => {
    for (let yy = y - 1; yy <= y + h; yy++) for (let xx = x - 1; xx <= x + w; xx++) {
      if (xx < 0 || yy < 0 || xx >= S || yy >= S) return false;
      const j = yy * S + xx;
      if (cls[j] !== GROUND || dP[j] < 3 || dM[j] < 4 || dC[j] < 4) return false;
    }
    return true;
  };
  for (let cy = 0; cy < S; cy += 13) for (let cx = 0; cx < S; cx += 13) {
    const x = cx + Math.floor(h2(cx, cy, 101) * 8), y = cy + Math.floor(h2(cx, cy, 102) * 8);
    const roll = h2(cx, cy, 103);
    if (roll < 0.14) { // stone with a light top and a shadow
      if (!openAt(x, y, 5, 4)) continue;
      R(x + 1, y + 4, 5, 1, "rgba(30,24,12,.35)");
      R(x, y + 1, 5, 3, "#7d7d83"); R(x + 1, y, 3, 1, "#7d7d83"); R(x + 1, y + 1, 2, 1, "#a8a9ae"); R(x + 3, y + 3, 2, 1, "#5e5e66");
    } else if (roll < 0.3) { // grass tuft
      if (!openAt(x, y, 3, 3)) continue;
      R(x, y + 2, 1, 1, "#4d6a30"); R(x + 1, y, 1, 3, "#5f7d3a"); R(x + 2, y + 1, 1, 2, "#4d6a30"); R(x + 1, y, 1, 1, "#86a154");
    } else if (roll < 0.36) { // small dry shrub
      if (!openAt(x, y, 5, 3)) continue;
      R(x + 1, y + 3, 4, 1, "rgba(30,24,12,.3)");
      R(x + 1, y + 1, 4, 2, "#6b7440"); R(x + 2, y, 2, 1, "#7d8a4a"); R(x, y + 2, 1, 1, "#6b7440"); R(x + 2, y + 1, 1, 1, "#949f5c");
    }
  }

  // ---- cave doors ----
  for (let r = 0; r < 16; r++) for (let c = 0; c < 16; c++) {
    if (map[r][c] !== "U") continue;
    const ox = c * 16, oy = r * 16;
    R(ox + 1, oy + 7, 14, 9, "#3c3a40"); // stone surround
    R(ox + 2, oy + 5, 12, 2, "#4c4a50"); R(ox + 4, oy + 3, 8, 3, "#555359");
    R(ox + 3, oy + 6, 10, 10, "#1a1620"); R(ox + 4, oy + 4, 8, 3, "#1a1620"); R(ox + 5, oy + 3, 6, 2, "#1a1620");
    R(ox + 3, oy + 7, 10, 9, "#5a3a1c"); R(ox + 4, oy + 6, 8, 2, "#5a3a1c"); R(ox + 5, oy + 5, 6, 1, "#5a3a1c");
    R(ox + 4, oy + 8, 8, 8, "#8f5f2e"); R(ox + 5, oy + 7, 6, 1, "#8f5f2e");
    R(ox + 7, oy + 6, 2, 10, "#6a4220"); R(ox + 4, oy + 11, 8, 1, "#3a3a44");
    R(ox + 10, oy + 12, 1, 2, "#f2d56a");
    R(ox + 1, oy + 3, 2, 4, "#3a2a1a"); R(ox + 1, oy + 4, 2, 2, "#e8c060"); // lantern
    R(ox + 2, oy + 15, 12, 1, "#8d8469"); R(ox + 3, oy + 14, 3, 1, "#a69c7e");
    R(ox + 3, oy + 5, 1, 1, "#7a787e"); R(ox + 12, oy + 6, 1, 1, "#7a787e");
  }
  chasmMasks.set(key, cMask);
  cache.set(key, cv);
  return cv;
}

export function l4Blit(ctx: CanvasRenderingContext2D, map: string[], ox: number, oy: number): void {
  ctx.drawImage(l4Backdrop(map), ox, oy, 16, 16, ox, oy, 16, 16);
}

/** Is the pixel (x, y) of this map open chasm (as drawn, jagged edges and all)? A bridge tile is never a drop. */
export function l4OnChasm(map: string[], x: number, y: number): boolean {
  const px = Math.floor(x), py = Math.floor(y);
  if (px < 0 || py < 0 || px >= S || py >= S) return false;
  if (map[py >> 4]?.[px >> 4] === "=") return false;
  l4Backdrop(map);
  return chasmMasks.get(map.join("|"))?.[py * S + px] === 1;
}
