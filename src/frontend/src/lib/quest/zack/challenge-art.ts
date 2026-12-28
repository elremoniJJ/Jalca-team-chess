/**
 * The crocodile's challenge: the two swimmers on the bank, seen from behind, and the great crocodile rising out of the
 * river, standing up, looking down on them. Painted with paths and gradients at 960 x 540, lit for the time of day.
 */
import { LOOKS } from "../forum/art";

type G = CanvasRenderingContext2D;
export const CW = 960;
export const CH = 540;
export type ChallengeTime = "dawn" | "midday" | "dusk" | "night";

/** When things happen (seconds). */
export const T_HAND = 0.5;
export const T_ZACK = 1.9;
export const T_ZACK_OFF = 4.4;
export const T_TURN = 4.45;
export const T_RISE = 4.8;
export const T_ROAR = 6.5;
export const T_CROC_TALK = 6.9;
export const ZACK_LINE = "Oh, my hook. You found it!";
export const CROC_LINE = "Spell chess. You and the fisherman, against me. Play, or I eat you both.";
export const ZACK_CPS = 26;
export const CROC_CPS = 20;
export const T_BUTTONS = T_CROC_TALK + CROC_LINE.length / CROC_CPS + 0.5;

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const ease = (k: number) => k * k * (3 - 2 * k);
const hash = (a: number, b = 0) => {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

interface Pal {
  top: string;
  hor: string;
  far: string;
  near: string;
  water: string;
  waterHi: string;
  grass: string;
  /** Multiplied over the whole picture. */
  tint: string;
  /** Rim light colour and the brightness of the crocodile's skin. */
  rim: string;
  lum: number;
}
const PAL: Record<ChallengeTime, Pal> = {
  midday: { top: "#4f86d6", hor: "#cfe7f6", far: "#5f7f70", near: "#3c5a40", water: "#2a6670", waterHi: "#9fd6dc", grass: "#4a7a3a", tint: "#ffffff", rim: "#fffbe0", lum: 1 },
  dawn: { top: "#5b6aa8", hor: "#f6b98c", far: "#6a6a7a", near: "#44504a", water: "#40607a", waterHi: "#f2c8a0", grass: "#506a3c", tint: "#ffe0d0", rim: "#ffd9a8", lum: 0.82 },
  dusk: { top: "#34336e", hor: "#ee8658", far: "#443a48", near: "#2e3236", water: "#34465a", waterHi: "#f0966a", grass: "#3a4a30", tint: "#ffc0a8", rim: "#ff9a62", lum: 0.62 },
  night: { top: "#050818", hor: "#1b2a55", far: "#101826", near: "#0b1218", water: "#10223a", waterHi: "#7a90c0", grass: "#14221a", tint: "#7f8cc8", rim: "#a8b8ff", lum: 0.36 },
};

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const mixc = (a: string, b: string, k: number) => {
  const x = rgb(a), y = rgb(b);
  return `rgb(${Math.round(x[0] + (y[0] - x[0]) * k)},${Math.round(x[1] + (y[1] - x[1]) * k)},${Math.round(x[2] + (y[2] - x[2]) * k)})`;
};
const shade = (c: [number, number, number], k: number, pal: Pal) => {
  const t = rgb(pal.tint);
  return `rgb(${Math.round(c[0] * k * (0.55 + 0.45 * (t[0] / 255)))},${Math.round(c[1] * k * (0.55 + 0.45 * (t[1] / 255)))},${Math.round(c[2] * k * (0.55 + 0.45 * (t[2] / 255)))})`;
};

/** A rough, many-sided outline in place of a smooth ellipse: raw, faceted, a little wrong. */
function jag(g: G, cx: number, cy: number, rx: number, ry: number, n: number, j: number, seed: number): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const m = 1 + (hash(seed, i) - 0.5) * 2 * j;
    pts.push([cx + Math.cos(a) * rx * m, cy + Math.sin(a) * ry * m]);
  }
  return pts;
}

function poly(g: G, pts: [number, number][], fill: string | CanvasGradient, stroke?: string, lw = 2) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = lw;
    g.stroke();
  }
}

function lin(g: G, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) gr.addColorStop(o, c);
  return gr;
}

const WATER_Y = 392;

function sky(g: G, pal: Pal, tod: ChallengeTime, t: number, dark: number) {
  g.fillStyle = lin(g, 0, 0, 0, WATER_Y, [[0, pal.top], [1, pal.hor]]);
  g.fillRect(0, 0, CW, CH);
  // The sun or the moon, low behind the crocodile's head.
  const sx = tod === "dusk" ? 720 : tod === "dawn" ? 220 : tod === "night" ? 700 : 690;
  const sy = tod === "midday" ? 70 : tod === "night" ? 80 : 250;
  const glow = g.createRadialGradient(sx, sy, 4, sx, sy, 230);
  glow.addColorStop(0, tod === "night" ? "rgba(190,205,255,.55)" : "rgba(255,235,190,.8)");
  glow.addColorStop(1, "rgba(255,200,140,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, CW, CH);
  poly(g, jag(g, sx, sy, tod === "night" ? 22 : 30, tod === "night" ? 22 : 30, 11, 0.03, 91), tod === "night" ? "#dfe4f0" : "#f0dcb4");
  // Streaks of dark cloud across the sky.
  g.fillStyle = "rgba(10,6,14,.38)";
  for (let i = 0; i < 6; i++) {
    const y = 60 + i * 42 + hash(i, 77) * 20;
    const x = hash(i, 78) * CW - 120;
    poly(g, [[x, y], [x + 360 + hash(i, 79) * 200, y - 6], [x + 300, y + 10 + hash(i, 80) * 14], [x + 40, y + 6]], g.fillStyle);
  }
  if (tod === "night") {
    for (let i = 0; i < 70; i++) {
      const tw = 0.5 + 0.5 * Math.sin(t * 2 + i);
      g.fillStyle = `rgba(255,255,255,${0.35 + 0.5 * tw})`;
      g.fillRect(hash(i, 1) * CW, hash(i, 2) * 260, 2, 2);
    }
  }
  // Hills and a line of dead trees.
  g.fillStyle = pal.far;
  g.beginPath();
  g.moveTo(0, WATER_Y);
  for (let x = 0; x <= CW; x += 40) g.lineTo(x, 300 + 36 * Math.sin(x * 0.011 + 1) + 18 * Math.sin(x * 0.03));
  g.lineTo(CW, WATER_Y);
  g.fill();
  g.fillStyle = pal.near;
  g.beginPath();
  g.moveTo(0, WATER_Y);
  for (let x = 0; x <= CW; x += 30) g.lineTo(x, 338 + 22 * Math.sin(x * 0.017 + 4) + 9 * Math.sin(x * 0.05));
  g.lineTo(CW, WATER_Y);
  g.fill();
  g.strokeStyle = pal.near;
  g.lineWidth = 5;
  for (const x of [70, 150, 820, 900]) {
    g.beginPath();
    g.moveTo(x, 360);
    g.lineTo(x + 6, 320);
    g.lineTo(x - 4, 280);
    g.lineTo(x + 3, 240 - (x % 3) * 12);
    g.moveTo(x - 4, 280);
    g.lineTo(x + 30, 254);
    g.lineTo(x + 44, 262);
    g.moveTo(x + 5, 318);
    g.lineTo(x - 26, 296);
    g.lineTo(x - 36, 270);
    g.moveTo(x + 3, 250);
    g.lineTo(x - 14, 224);
    g.stroke();
  }
  if (dark > 0) {
    g.fillStyle = `rgba(0,6,12,${dark})`;
    g.fillRect(0, 0, CW, WATER_Y);
  }
}

/** The crocodile, standing in the river, head tilted down to look at whoever is on the bank. */
function croc(g: G, pal: Pal, t: number, rise: number, open: number, roar: number, calm = 0) {
  const k = pal.lum;
  const dark: [number, number, number] = [30, 78, 40];
  const mid: [number, number, number] = [56, 112, 52];
  const lite: [number, number, number] = [104, 158, 72];
  const belly: [number, number, number] = [206, 196, 128];
  const oy = (1 - ease(rise)) * 440 + Math.sin(t * 1.3) * 3 + calm * 34;
  const shake = roar > 0 ? (Math.sin(t * 60) * 2.2 + Math.sin(t * 37) * 1.5) * roar : 0;
  g.save();
  g.translate(shake, oy);
  // --- Torso and neck.
  const body = lin(g, 370, 0, 590, 0, [[0, shade(dark, k, pal)], [0.35, shade(lite, k * 0.95, pal)], [0.7, shade(mid, k, pal)], [1, shade(dark, k * 0.8, pal)]]);
  poly(g, [[404, 190], [556, 190], [606, 262], [584, 372], [560, 500], [400, 500], [376, 372], [354, 262]], body, shade([14, 40, 20], k, pal), 3);
  // Belly scutes.
  const bg = lin(g, 430, 0, 530, 0, [[0, shade([150, 140, 90], k, pal)], [0.5, shade(belly, k, pal)], [1, shade([150, 140, 90], k, pal)]]);
  poly(g, [[432, 236], [528, 236], [534, 372], [526, 500], [434, 500], [426, 372]], bg, shade([90, 80, 50], k, pal), 2);
  g.strokeStyle = shade([110, 100, 62], k, pal);
  g.lineWidth = 2;
  for (let y = 252; y < 500; y += 15) {
    g.beginPath();
    g.moveTo(436, y);
    g.quadraticCurveTo(480, y + 8, 524, y);
    g.stroke();
  }
  // Scales on the flanks.
  for (let i = 0; i < 130; i++) {
    const side = i % 2 ? 1 : -1;
    const y = 200 + hash(i, 3) * 290;
    const half = 74 + (y - 200) * 0.05;
    const x = 480 + side * (50 + hash(i, 4) * (half - 56));
    const w = 7 + hash(i, 7) * 6, h2 = 4 + hash(i, 8) * 3;
    poly(g, [[x - w, y], [x, y - h2], [x + w, y], [x, y + h2]], shade(hash(i, 5) > 0.5 ? dark : lite, k * (0.8 + hash(i, 6) * 0.4), pal));
  }
  // Bony ridges down both sides.
  for (let i = 0; i < 11; i++) {
    const y = 214 + i * 26;
    for (const s of [-1, 1]) {
      const x = 480 + s * (112 + i * 0.8 + (i < 3 ? i * 7 : 21));
      poly(g, [[x, y - 11], [x + s * 18, y], [x, y + 11]], shade(i % 2 ? dark : mid, k, pal), shade([12, 34, 18], k, pal), 1.5);
    }
  }
  // --- Arms, bent, with claws.
  for (const s of [-1, 1]) {
    const sx = 480 + s * 112;
    poly(g, [[sx, 244], [sx + s * 58, 276], [sx + s * 78, 338], [sx + s * 62, 352], [sx + s * 40, 300], [sx - s * 6, 292]], shade(mid, k, pal), shade([12, 34, 18], k, pal), 2.5);
    poly(g, [[sx + s * 62, 336], [sx + s * 96, 352], [sx + s * 92, 392], [sx + s * 56, 382]], shade(dark, k, pal), shade([12, 34, 18], k, pal), 2.5);
    for (let c = 0; c < 3; c++) {
      const cx = sx + s * (62 + c * 13);
      poly(g, [[cx - 5, 380 + c * 2], [cx + 5, 380 + c * 2], [cx + s * 9, 424 + c * 3]], shade([214, 204, 170], k, pal), shade([40, 34, 20], k, pal), 1);
    }
  }
  // --- The head, from the front, tipped forward.
  const hy = 0;
  const neck = lin(g, 0, 170, 0, 260, [[0, shade(mid, k * 0.8, pal)], [1, shade(dark, k * 0.7, pal)]]);
  poly(g, [[408, 160], [552, 160], [572, 214], [388, 214]], neck);
  // Skull.
  const skull = lin(g, 330, 0, 630, 0, [[0, shade(dark, k, pal)], [0.4, shade(lite, k, pal)], [0.75, shade(mid, k, pal)], [1, shade(dark, k * 0.8, pal)]]);
  // Cheeks: the head narrows like a wedge from the brow down to the corners of the mouth.
  for (const sd of [-1, 1]) {
    poly(g, [[480 + sd * 138, 100], [480 + sd * 110, 238], [480 + sd * 40, 150], [480 + sd * 90, 90]], shade(mid, k * 0.85, pal), shade([12, 34, 18], k, pal), 3);
  }
  poly(g, jag(g, 480, 112 + hy, 132, 66, 22, 0.08, 5), skull, shade([8, 24, 12], k, pal), 3);
  // Horns of bone above the brow.
  for (const sd of [-1, 1]) poly(g, [[480 + sd * 96, 66], [480 + sd * 118, 30], [480 + sd * 126, 70]], shade([150, 140, 104], k, pal), shade([30, 26, 16], k, pal), 2);
  // Rim light along the top of the skull.
  g.strokeStyle = pal.rim;
  g.globalAlpha = 0.35 * k;
  g.lineWidth = 3;
  g.beginPath();
  g.ellipse(480, 112, 126, 60, 0, Math.PI * 1.1, Math.PI * 1.5);
  g.stroke();
  g.globalAlpha = 1;
  // Snout.
  const snout = lin(g, 0, 130, 0, 250, [[0, shade(mid, k, pal)], [1, shade(lite, k * 0.9, pal)]]);
  poly(g, [[404, 138], [556, 138], [590, 238], [370, 238]], snout, shade([12, 34, 18], k, pal), 3);
  g.fillStyle = shade([20, 50, 26], k, pal);
  for (const nx of [446, 514]) poly(g, [[nx - 11, 166], [nx - 2, 156], [nx + 10, 162], [nx + 4, 172]], shade([8, 20, 10], k, pal));
  for (let i = 0; i < 34; i++) {
    const x = 398 + hash(i, 12) * 184, y = 140 + hash(i, 13) * 80, r = 3 + hash(i, 14) * 4;
    poly(g, [[x, y - r], [x + r * 1.3, y], [x, y + r], [x - r * 1.3, y]], shade(hash(i, 11) > 0.5 ? dark : lite, k * 0.9, pal));
  }
  // Old scars: one raked across the snout, one through the left eye.
  g.strokeStyle = shade([176, 170, 130], k, pal);
  g.lineWidth = 2.2;
  g.beginPath();
  g.moveTo(420, 146); g.lineTo(452, 190); g.lineTo(470, 226);
  g.moveTo(430, 142); g.lineTo(458, 184);
  g.moveTo(540, 82); g.lineTo(562, 118); g.lineTo(574, 150);
  g.stroke();
  // Brows and eyes: narrow, slanted, cruel.
  for (const sd of [-1, 1]) {
    const ex = 480 + sd * 74;
    const eye: [number, number][] = [[ex - sd * 38, 120], [ex - sd * 14, 98], [ex + sd * 20, 100], [ex + sd * 40, 122], [ex + sd * 12, 128], [ex - sd * 18, 130]];
    // Heavy brow, slanting down towards the nose.
    poly(g, [[ex + sd * 52, 82], [ex - sd * 34, 104], [ex - sd * 40, 122], [ex + sd * 46, 100]], shade(dark, k * 0.8, pal), shade([6, 18, 8], k, pal), 2.5);
    g.save();
    g.shadowColor = roar > 0.3 ? "rgba(255,30,10,.95)" : "rgba(220,170,30,.85)";
    g.shadowBlur = 24;
    const eg = g.createRadialGradient(ex, 114, 2, ex, 114, 30);
    eg.addColorStop(0, roar > 0.3 ? "#ff9a6a" : "#f6e58a");
    eg.addColorStop(0.55, roar > 0.3 ? "#d41a10" : "#c8981a");
    eg.addColorStop(1, roar > 0.3 ? "#4a0606" : "#6a4a06");
    poly(g, eye, eg, shade([6, 18, 8], k, pal), 3);
    g.restore();
    poly(g, [[ex - 2, 98], [ex + 4, 114], [ex - 1, 130], [ex - 6, 114]], "#030303");
    // Calm: heavy lids half close over the eyes.
    if (calm > 0) poly(g, [[ex - 46, 86], [ex + 46, 86], [ex + 46, 100 + calm * 22], [ex - 46, 106 + calm * 24]], shade(mid, k * 0.85, pal), shade([6, 18, 8], k, pal), 2.5);
  }
  // --- The mouth: the upper jaw's edge and teeth, the dark inside, the lower jaw.
  const mo = open * 112;
  g.save();
  g.beginPath();
  g.moveTo(374, 238);
  g.quadraticCurveTo(480, 252, 586, 238);
  g.quadraticCurveTo(570, 238 + mo + 36, 480, 238 + mo + 52);
  g.quadraticCurveTo(390, 238 + mo + 36, 374, 238);
  g.closePath();
  const inner = g.createRadialGradient(480, 250 + mo * 0.5, 6, 480, 250 + mo * 0.5, 120);
  inner.addColorStop(0, roar > 0 ? "#7a0c0c" : "#4a1010");
  inner.addColorStop(1, "#120404");
  g.fillStyle = inner;
  g.fill();
  g.clip();
  // Tongue.
  g.fillStyle = shade([150, 60, 70], k * 0.9, pal);
  poly(g, jag(g, 480, 246 + mo * 0.8, 62, 14 + mo * 0.16, 12, 0.14, 8), g.fillStyle);
  g.restore();
  // Lower jaw: the chin and the teeth pointing up.
  const chin = lin(g, 0, 238 + mo, 0, 300 + mo, [[0, shade(lite, k * 0.9, pal)], [1, shade(mid, k * 0.8, pal)]]);
  g.beginPath();
  g.moveTo(372, 236 + mo * 0.85);
  g.quadraticCurveTo(388, 250 + mo + 46, 480, 252 + mo + 56);
  g.quadraticCurveTo(572, 250 + mo + 46, 588, 236 + mo * 0.85);
  g.quadraticCurveTo(570, 238 + mo + 36, 480, 238 + mo + 52);
  g.quadraticCurveTo(390, 238 + mo + 36, 372, 236 + mo * 0.85);
  g.fillStyle = chin;
  g.fill();
  g.strokeStyle = shade([10, 28, 14], k, pal);
  g.lineWidth = 3;
  g.stroke();
  const tooth = shade([240, 234, 214], k, pal);
  for (let i = 0; i < 12; i++) {
    const f = i / 11;
    const x = 392 + f * 176;
    const y = 238 + mo + 36 + 14 * Math.sin(f * Math.PI) - 4;
    if (hash(i, 22) > 0.88) continue;
    const h = 14 + 22 * hash(i, 21);
    const lean = (hash(i, 23) - 0.5) * 12;
    poly(g, [[x - 6, y], [x + 7, y], [x + lean, y - h]], mixc("#d8cfae", "#6a5a3a", hash(i, 24) * 0.5), shade([60, 50, 30], k, pal), 1);
  }
  for (let i = 0; i < 13; i++) {
    const f = i / 12;
    const x = 380 + f * 200;
    const y = 238 + 12 * Math.sin(f * Math.PI) * 0.4;
    if (hash(i, 32) > 0.9) continue;
    const h = 18 + 26 * hash(i, 31) + (i === 3 || i === 9 ? 16 : 0);
    const lean = (hash(i, 33) - 0.5) * 10;
    poly(g, [[x - 8, y], [x + 8, y], [x + lean, y + h]], mixc("#e6dcbc", "#6a5a3a", hash(i, 34) * 0.55), shade([60, 50, 30], k, pal), 1);
  }
  // Drool in long strings from the teeth.
  g.strokeStyle = "rgba(210,225,215,.55)";
  g.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    const x = 400 + i * 32 + hash(i, 91) * 10;
    const len = 20 + 24 * (0.5 + 0.5 * Math.sin(t * 1.6 + i * 1.7)) * open + 12;
    g.beginPath();
    g.moveTo(x, 238 + mo + 38);
    g.lineTo(x + Math.sin(t * 2 + i) * 2, 238 + mo + 38 + len);
    g.stroke();
  }
  g.restore();
}

function waterFront(g: G, pal: Pal, t: number, rise: number) {
  const wy = WATER_Y;
  const wg = lin(g, 0, wy, 0, 480, [[0, mixc(pal.water, "#ffffff", 0.15)], [1, pal.water]]);
  g.fillStyle = wg;
  g.beginPath();
  g.moveTo(0, wy);
  for (let x = 0; x <= CW; x += 16) g.lineTo(x, wy + Math.sin(x * 0.05 + t * 2) * 3 + Math.sin(x * 0.13 - t * 3) * 1.6);
  g.lineTo(CW, 490);
  g.lineTo(0, 490);
  g.fill();
  // Sparkles and ripples.
  g.strokeStyle = pal.waterHi;
  g.globalAlpha = 0.55;
  g.lineWidth = 2;
  for (let i = 0; i < 40; i++) {
    const x = hash(i, 41) * CW;
    const y = wy + 10 + hash(i, 42) * 80;
    const w = 14 + hash(i, 43) * 40 + Math.sin(t * 2 + i) * 6;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + w, y);
    g.stroke();
  }
  g.globalAlpha = 1;
  // Foam and rings round the crocodile as it rises, and a spray of drops.
  if (rise > 0 && rise < 1.01) {
    const k = ease(rise);
    for (let r = 0; r < 3; r++) {
      const q = (t * 0.7 + r / 3) % 1;
      g.strokeStyle = `rgba(230,246,250,${0.55 * (1 - q) * (rise < 1 ? 1 : 0.5)})`;
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(480, wy + 24, 70 + q * 190, 12 + q * 30, 0, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = "rgba(235,248,252,.85)";
    for (let i = 0; i < 46; i++) {
      const a = hash(i, 51) * Math.PI;
      const sp = 70 + hash(i, 52) * 190;
      const q = clamp(rise * 1.1 - hash(i, 53) * 0.2);
      const x = 480 + Math.cos(a) * sp * q * (i % 2 ? 1 : -1) * 0.9;
      const y = wy + 10 - Math.sin(a) * sp * q * 1.15 + 260 * q * q;
      if (q > 0 && q < 0.95) g.fillRect(x, y, 3, 3);
    }
    void k;
  }
}

function bank(g: G, pal: Pal) {
  const bg = lin(g, 0, 470, 0, 540, [[0, mixc(pal.grass, "#000000", 0.25)], [1, mixc(pal.grass, "#000000", 0.6)]]);
  g.fillStyle = bg;
  g.beginPath();
  g.moveTo(0, 492);
  for (let x = 0; x <= CW; x += 24) g.lineTo(x, 482 + Math.sin(x * 0.02) * 5 + (x % 48 ? 3 : 0));
  g.lineTo(CW, CH);
  g.lineTo(0, CH);
  g.fill();
  g.strokeStyle = mixc(pal.grass, "#000000", 0.5);
  g.lineWidth = 2;
  for (let i = 0; i < 90; i++) {
    const x = hash(i, 61) * CW;
    const y = 500 + hash(i, 62) * 40;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (hash(i, 63) - 0.5) * 8, y - 12 - hash(i, 64) * 14);
    g.stroke();
  }
}

/** A silver fish hook hanging from a point, with a short snapped line and a glint. */
function drawHook(g: G, x: number, y: number, sc: number, t: number) {
  g.save();
  g.translate(x, y);
  g.scale(sc, sc);
  g.strokeStyle = "rgba(235,235,220,.8)";
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(3, 14 + Math.sin(t * 2) * 2);
  g.stroke();
  g.strokeStyle = "#f4f8fc";
  g.lineWidth = 4.5;
  g.lineJoin = "miter";
  g.beginPath();
  g.moveTo(3, 14);
  g.lineTo(3, 42);
  g.lineTo(-8, 54);
  g.lineTo(-17, 42);
  g.stroke();
  g.globalCompositeOperation = "lighter";
  g.strokeStyle = `rgba(255,255,255,${0.5 + 0.4 * Math.sin(t * 5)})`;
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(3, 18); g.lineTo(3, 42);
  g.moveTo(-9, 30); g.lineTo(15, 30);
  g.stroke();
  g.restore();
}

interface SideOpts {
  x: number;
  foot: number;
  h: number;
  kind: "hero" | "zack";
  female: boolean;
  /** +1 faces right, -1 faces left. */
  face: number;
  /** How far the near hand reaches towards the other person (0..1). */
  reach: number;
  t: number;
  /** Squash for the turn. */
  sx: number;
}

/** A person in profile, for the moment the hook is handed over. */
function personSide(g: G, pal: Pal, o: SideOpts) {
  const look = o.kind === "zack" ? LOOKS.zackds : LOOKS.hero;
  const s = o.h / 170;
  const k = Math.max(0.5, pal.lum);
  const col = (hex: string, m = 1) => shade(rgb(hex), k * m, pal);
  const f = o.face;
  const female = o.kind === "hero" && o.female;
  g.save();
  g.translate(o.x, o.foot);
  g.scale(o.sx * s, s);
  poly(g, jag(g, 0, 0, 44, 9, 10, 0.12, 3), "rgba(0,0,0,.45)");
  // Legs: one a little forward.
  if (female) {
    poly(g, [[-8 * f, -62], [8 * f, -62], [9 * f, -6], [-6 * f, -6]], col(look.skin, 0.9));
    poly(g, [[2 * f, -62], [16 * f, -62], [20 * f, -6], [6 * f, -6]], col(look.skin, 0.8));
    poly(g, [[-8 * f, -8], [12 * f, -8], [16 * f, 0], [-10 * f, 0]], col("#3a2a22"));
  } else {
    poly(g, [[-10 * f, -70], [8 * f, -70], [8 * f, -8], [-8 * f, -8]], col(look.legs));
    poly(g, [[0, -70], [16 * f, -70], [20 * f, -8], [4 * f, -8]], col(look.legs, 0.8));
    poly(g, [[-10 * f, -10], [16 * f, -10], [24 * f, 0], [-10 * f, 0]], col("#241a14"));
  }
  // Torso.
  const bg = lin(g, -24, 0, 24, 0, [[0, col(look.accent)], [1, col(look.body, 1.1)]]);
  if (female) poly(g, [[-18, -150], [20, -150], [38 * 1, -58], [-38, -58]], bg, "#000", 1);
  else poly(g, [[-22, -156], [22, -156], [26, -64], [-26, -64]], bg, "#000", 1);
  // Neck and head in profile.
  poly(g, [[-6, -168], [8, -168], [8, -150], [-6, -150]], col(look.skin, 0.85));
  g.save();
  g.translate(0, -186);
  poly(g, jag(g, 0, 0, 24, 27, 9, 0.04, 14), col(look.skin));
  // Nose, eye, brow: angular.
  poly(g, [[22 * f, -2], [34 * f, 8], [22 * f, 10]], col(look.skin, 0.95));
  poly(g, [[10 * f, -6], [17 * f, -7], [17 * f, -2], [10 * f, -2]], "#120c0a");
  poly(g, [[8 * f, -12], [20 * f, -11], [20 * f, -9], [8 * f, -9]], col(look.hair, 0.8));
  // Hair on the back and top of the head.
  poly(g, [[-26 * f, 6], [-22 * f, -22], [0, -30], [18 * f, -22], [22 * f, -14], [0, -12], [-10 * f, 4]], col(look.hair, 0.9));
  if (female) {
    poly(g, [[-26 * f, 0], [-8 * f, -4], [-10 * f, 64], [-30 * f, 70], [-34 * f, 30]], col(look.hair, 0.9));
    poly(g, [[-14 * f, -26], [-28 * f, -38], [-30 * f, -20]], col("#e0608a"));
    poly(g, [[-14 * f, -26], [0, -38], [2 * f, -18]], col("#e0608a"));
  }
  if (o.kind === "zack") {
    poly(g, [[-50, -12], [-26, -24], [26, -24], [50, -12], [42, -6], [-42, -6]], col("#c9a24e", 1.05), col("#8a6a2a"), 2);
    poly(g, [[-22, -24], [-18, -44], [18, -44], [22, -24]], col("#d8b868", 1.05), col("#8a6a2a"), 1.5);
    g.fillStyle = col("#5a3a22");
    g.fillRect(-22, -32, 44, 6);
  }
  g.restore();
  // The far arm hangs; ZackDS's far hand holds the snapped rod behind him.
  if (o.kind === "zack") {
    g.strokeStyle = col("#6a4a2a");
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(-6 * f, -90);
    g.lineTo(-44 * f, -196);
    g.stroke();
    g.strokeStyle = "rgba(235,235,220,.7)";
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(-44 * f, -196);
    g.lineTo(-38 * f, -170 + Math.sin(o.t * 3) * 3);
    g.stroke();
  }
  // The near arm reaches out, hand open; the hook hangs from the hero's fist.
  const r = o.reach;
  const hx = f * (18 + 40 * r);
  const hy = -140 + 22 * (1 - r) + (o.kind === "zack" ? 8 : 0);
  const sxp = 2 * f, syp = -146;
  const dx = hx - sxp, dy = hy - syp;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * 7, ny = (dx / len) * 7;
  poly(g, [[sxp + nx, syp + ny], [sxp - nx, syp - ny], [hx - nx, hy - ny], [hx + nx, hy + ny]], col(look.body, 0.95), "#000", 1);
  poly(g, [[hx - 6, hy - 6], [hx + 8, hy - 6], [hx + 8, hy + 8], [hx - 6, hy + 8]], col(look.skin));
  g.restore();
}

interface PersonOpts {
  x: number;
  foot: number;
  h: number;
  kind: "hero" | "zack";
  female: boolean;
  /** The body tipped away (frightened). */
  flinch: number;
  t: number;
}

/** A person seen from behind, head tipped back to look up. */
function person(g: G, pal: Pal, o: PersonOpts) {
  const look = o.kind === "zack" ? LOOKS.zackds : LOOKS.hero;
  const s = o.h / 170;
  const k = Math.max(0.5, pal.lum);
  const col = (hex: string, m = 1) => shade(rgb(hex), k * m, pal);
  g.save();
  g.translate(o.x, o.foot + o.flinch * 4);
  g.scale(s, s);
  g.rotate(-o.flinch * 0.025);
  const female = o.kind === "hero" && o.female;
  // Shadow.
  poly(g, jag(g, 0, 0, 44, 9, 10, 0.12, 3), "rgba(0,0,0,.45)");
  // Legs and feet.
  if (female) {
    for (const sx of [-13, 13]) {
      g.fillStyle = col(look.skin, 0.9);
      g.fillRect(sx - 7, -62, 14, 58);
      g.fillStyle = col("#3a2a22");
      g.fillRect(sx - 9, -9, 18, 9);
    }
  } else {
    for (const sx of [-13, 13]) {
      g.fillStyle = col(look.legs);
      g.fillRect(sx - 10, -70, 20, 64);
      g.fillStyle = col("#241a14");
      g.fillRect(sx - 12, -10, 24, 10);
    }
  }
  // Torso.
  const bodyG = lin(g, -34, 0, 34, 0, [[0, col(look.accent, 1)], [0.5, col(look.body, 1.1)], [1, col(look.accent, 0.9)]]);
  if (female) {
    g.fillStyle = bodyG;
    g.beginPath();
    g.moveTo(-26, -150);
    g.lineTo(26, -150);
    g.lineTo(44, -58);
    g.lineTo(-44, -58);
    g.closePath();
    g.fill();
  } else {
    g.fillStyle = bodyG;
    poly(g, [[-30, -156], [30, -156], [38, -128], [34, -64], [-34, -64], [-38, -128]], bodyG, col("#000000"), 1.5);
    g.fillStyle = col(look.accent, 0.9);
    g.fillRect(-34, -80, 68, 9);
  }
  // Arms and hands. ZackDS holds up the snapped rod; the hero holds the hook, silver, out in front of the dark.
  for (const sx of [-1, 1]) {
    g.fillStyle = col(look.body, 0.95);
    if (o.kind === "zack" && sx === 1) {
      g.save();
      g.translate(32, -146);
      g.rotate(-0.55 - Math.sin(o.t * 1.5) * 0.03);
      poly(g, [[-7, 0], [7, 0], [6, 56], [-6, 56]], g.fillStyle);
      poly(g, [[-7, 52], [7, 52], [6, 66], [-6, 66]], col(look.skin));
      g.strokeStyle = col("#6a4a2a");
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(0, 60);
      g.lineTo(-6, -64);
      g.stroke();
      g.strokeStyle = "rgba(235,235,220,.7)";
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(-6, -64);
      g.lineTo(2, -46 + Math.sin(o.t * 3) * 3);
      g.lineTo(-3, -28);
      g.stroke();
      g.restore();
    } else {
      g.save();
      g.translate(sx * 38, -148);
      g.rotate(sx * 0.1);
      poly(g, [[-7, 0], [7, 0], [6, 60], [-6, 60]], g.fillStyle);
      poly(g, [[-7, 58], [7, 58], [8, 72], [-8, 72]], col(look.skin));
      // ZackDS keeps the hook in his left hand.
      if (o.kind === "zack") drawHook(g, 0, 72, 0.7, o.t);
      g.restore();
    }
  }
  // Neck and the head, tipped back.
  g.fillStyle = col(look.skin, 0.85);
  g.fillRect(-10, -166, 20, 18);
  g.save();
  g.translate(0, -186);
  g.rotate(-0.12);
  poly(g, jag(g, 0, 0, 25, 27, 9, 0.04, 14), col(look.skin));
  // Hair covers the back of the head, in rough clumps.
  g.fillStyle = col(look.hair, 0.9);
  poly(g, jag(g, 0, -3, 27, 28, 13, 0.1, 15), g.fillStyle);
  if (female) {
    // Long hair down the back, with a pink bow.
    g.beginPath();
    g.moveTo(-26, 0);
    g.quadraticCurveTo(-34, 50, -22, 70);
    g.lineTo(22, 70);
    g.quadraticCurveTo(34, 50, 26, 0);
    g.closePath();
    g.fill();
    g.fillStyle = "rgba(255,255,255,.08)";
    g.fillRect(-4, 8, 8, 56);
    g.fillStyle = col("#e0608a");
    poly(g, [[8, -24], [24, -34], [24, -14]], g.fillStyle);
    poly(g, [[8, -24], [-8, -34], [-8, -14]], g.fillStyle);
    g.fillStyle = col("#b8406a");
    g.beginPath();
    g.arc(8, -24, 5, 0, Math.PI * 2);
    g.fill();
  } else if (o.kind === "hero") {
    // Short hair, ears.
    for (const e of [-1, 1]) poly(g, [[e * 24, -4], [e * 31, 2], [e * 28, 12], [e * 23, 10]], col(look.skin, 0.95));
  }
  if (o.kind === "zack") {
    for (const e of [-1, 1]) poly(g, [[e * 24, -4], [e * 31, 2], [e * 28, 12], [e * 23, 10]], col(look.skin, 0.95));
    // Straw hat: a ragged wide brim and a crown with a dark band.
    poly(g, [[-52, -10], [-26, -22], [26, -22], [52, -10], [44, -4], [-44, -4]], col("#c9a24e", 1.05), col("#8a6a2a"), 2);
    for (let i = -4; i <= 4; i++) {
      g.strokeStyle = col("#8a6a2a");
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(i * 10, -20);
      g.lineTo(i * 11, -5);
      g.stroke();
    }
    poly(g, [[-22, -22], [-18, -42], [18, -42], [22, -22]], col("#d8b868", 1.05), col("#8a6a2a"), 1.5);
    g.fillStyle = col("#5a3a22");
    g.fillRect(-22, -30, 44, 6);
  }
  g.restore();
  g.restore();
}

/** One frame of the challenge. `sec` runs from the start of the scene. */
export function drawChallenge(g: G, sec: number, tod: ChallengeTime, female: boolean, win?: number): void {
  const pal = PAL[tod];
  const w = win !== undefined;
  const calm = w ? ease(seg(win, WIN_CALM_FROM, WIN_CALM_TO)) : 0;
  const rise = w ? 1 : seg(sec, T_RISE, T_RISE + 1.7);
  const open = w ? (1 - calm) * 0.92 + 0.03 : ease(seg(sec, T_ROAR, T_ROAR + 0.5)) * (sec > T_CROC_TALK ? 0.82 + 0.1 * Math.sin(sec * 2.2) : 1);
  const roarK = w ? (1 - calm) * 0.9 : sec < T_ROAR ? 0 : clamp(1.2 - (sec - T_ROAR) * 0.25) * (sec < T_ROAR + 1.4 ? 1 : 0.35);
  const dark = w ? (1 - calm) * 0.16 : ease(seg(sec, T_RISE, T_RISE + 1.2)) * 0.16;
  g.clearRect(0, 0, CW, CH);
  sky(g, pal, tod, sec, dark);
  if (rise > 0) croc(g, pal, sec, rise, open, roarK, calm);
  waterFront(g, pal, sec, rise);
  bank(g, pal);
  const flinch = w ? (1 - calm) * (1 + 0.15 * Math.sin(sec * 9)) : ease(seg(sec, T_RISE + 0.6, T_RISE + 1.6)) * (1 + 0.15 * Math.sin(sec * 9));
  const bob = w && win > WIN_CHEER ? Math.abs(Math.sin((win - WIN_CHEER) * 5)) * 9 * calm : 0;
  // Before the crocodile: the two face each other and the hook is handed over; then they spin round.
  const turn = w ? 1 : seg(sec, T_TURN, T_TURN + 0.32);
  if (turn < 0.5) {
    const sq = 1 - turn * 2;
    const reach = ease(seg(sec, T_HAND, T_HAND + 0.6));
    const hand = ease(seg(sec, T_HAND + 0.8, T_HAND + 1.3));
    const heroH = { x: 556, foot: 524, h: 184 };
    const zackH = { x: 420, foot: 520, h: 190 };
    personSide(g, pal, { ...zackH, kind: "zack", female: false, face: 1, reach: reach * 0.9, t: sec, sx: sq });
    personSide(g, pal, { ...heroH, kind: "hero", female, face: -1, reach, t: sec, sx: sq });
    // The hook travels from the hero's hand to ZackDS's.
    if (sec < T_HAND + 1.5 || sq > 0) {
      const hxH = heroH.x - (18 + 40 * reach) * (heroH.h / 170) * sq;
      const hyH = heroH.foot + (-140 + 22 * (1 - reach)) * (heroH.h / 170);
      const hxZ = zackH.x + (18 + 40 * reach * 0.9) * (zackH.h / 170) * sq;
      const hyZ = zackH.foot + (-132 + 22 * (1 - reach * 0.9)) * (zackH.h / 170);
      const px = hxH + (hxZ - hxH) * hand, py = hyH + (hyZ - hyH) * hand;
      drawHook(g, px, py + 6, 0.8, sec);
    }
  } else {
    const sq = (turn - 0.5) * 2;
    for (const p of [{ x: 420, foot: 520 - bob, h: 190, kind: "zack" as const }, { x: 556, foot: 524, h: 184, kind: "hero" as const }]) {
      g.save();
      g.translate(p.x, 0);
      g.scale(sq, 1);
      g.translate(-p.x, 0);
      person(g, pal, { ...p, female: p.kind === "hero" && female, flinch, t: sec });
      g.restore();
    }
  }
  // The tint of the hour over everything.
  g.save();
  g.globalCompositeOperation = "multiply";
  g.fillStyle = pal.tint;
  g.fillRect(0, 0, CW, CH);
  g.restore();
  const vg = g.createRadialGradient(CW / 2, CH / 2, CH * 0.35, CW / 2, CH / 2, CW * 0.65);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, `rgba(0,0,0,${0.35 + dark})`);
  g.fillStyle = vg;
  g.fillRect(0, 0, CW, CH);
  if (roarK > 0.5) {
    g.fillStyle = `rgba(160,0,0,${0.08 * roarK})`;
    g.fillRect(0, 0, CW, CH);
  }
  // Drained colour, mist along the water, and film grain: a raw, bad-dream look.
  g.save();
  g.globalCompositeOperation = "saturation";
  g.fillStyle = "rgba(128,128,128,0.38)";
  g.fillRect(0, 0, CW, CH);
  g.restore();
  const mist = lin(g, 0, 330, 0, 470, [[0, "rgba(180,190,200,0)"], [0.5, `rgba(180,190,200,${0.16 + 0.05 * Math.sin(sec)})`], [1, "rgba(180,190,200,0)"]]);
  g.fillStyle = mist;
  g.fillRect(0, 330, CW, 140);
  const gseed = Math.floor(sec * 18);
  for (let i = 0; i < 520; i++) {
    const v = hash(i, gseed);
    g.fillStyle = v > 0.5 ? "rgba(255,255,255,.07)" : "rgba(0,0,0,.14)";
    g.fillRect(hash(i, gseed + 1000) * CW, hash(i, gseed + 2000) * CH, 2, 2);
  }
  if (sec > T_RISE && (!w || calm < 0.5) && hash(Math.floor(sec * 12), 9) > 0.93) {
    g.fillStyle = "rgba(0,0,0,.28)";
    g.fillRect(0, 0, CW, CH);
  }
  const fade = w ? 1 - seg(win, 0, 0.5) : 1 - seg(sec, 0, 0.7);
  if (fade > 0) {
    g.fillStyle = `rgba(0,0,0,${fade})`;
    g.fillRect(0, 0, CW, CH);
  }
}

export const WIN_CALM_FROM = 0.8;
export const WIN_CALM_TO = 3.4;
export const WIN_CHEER = 3.8;
export const WIN_ZACK_AT = 4.2;
export const WIN_ZACK_LINE = "We did it! Thank you!";
export const WIN_CROC_1_AT = 3.6;
export const WIN_CROC_1 = "You fought well, little swimmer. Both of you.";
export const WIN_CROC_2_AT = 7.6;
export const WIN_CROC_2 = "Beat me again, on your own, and I will carry you on my back, up the river or down it.";
export const WIN_CPS = 22;
export const WIN_BUTTON_AT = WIN_CROC_2_AT + WIN_CROC_2.length / WIN_CPS + 0.8;

/** The win: the crocodile, still terrifying, settles, its eyes grow heavy, and it speaks with respect. */
export function drawChallengeWin(g: G, sec: number, tod: ChallengeTime, female: boolean): void {
  drawChallenge(g, 9 + sec, tod, female, sec);
}

/** How long the end lasts when the crocodile has them. */
export const EAT_SECS = 5.2;

/** The crocodile lunges at the screen and its jaws close on the picture: the end for the swimmer and ZackDS. */
export function drawChallengeEat(g: G, sec: number, tod: ChallengeTime, female: boolean): void {
  const pal = PAL[tod];
  g.fillStyle = "#000";
  g.fillRect(0, 0, CW, CH);
  const lunge = ease(seg(sec, 0, 2.4));
  const z = 1 + lunge * 1.5;
  const shake = (1 + lunge * 3) * (Math.sin(sec * 53) + Math.sin(sec * 31));
  g.save();
  g.translate(480 + shake, 150 + shake * 0.6);
  g.scale(z, z);
  g.translate(-480, -150);
  drawChallenge(g, 9 + Math.min(sec, 0.5), tod, female);
  g.restore();
  // The jaws close from above and below.
  const c = ease(seg(sec, 2.2, 3.0));
  if (c > 0) {
    const topY = -330 + c * 600;
    const botY = 870 - c * 600;
    const dk = shade([16, 40, 20], pal.lum + 0.2, pal);
    const rim = shade([120, 30, 24], 1, pal);
    poly(g, [[-20, -400], [CW + 20, -400], [CW + 20, topY], [-20, topY]], dk);
    poly(g, [[-20, botY], [CW + 20, botY], [CW + 20, CH + 400], [-20, CH + 400]], dk);
    g.fillStyle = rim;
    g.fillRect(-20, topY - 6, CW + 40, 8);
    g.fillRect(-20, botY - 2, CW + 40, 8);
    for (let i = 0; i < 15; i++) {
      const x = 20 + i * 66 + (hash(i, 5) - 0.5) * 20;
      const h = 70 + hash(i, 6) * 70;
      poly(g, [[x - 20, topY], [x + 20, topY], [x + (hash(i, 7) - 0.5) * 14, topY + h]], "#e6dcbc", "#4a3a1e", 2);
      const x2 = x + 33;
      poly(g, [[x2 - 20, botY], [x2 + 20, botY], [x2 + (hash(i, 8) - 0.5) * 14, botY - (60 + hash(i, 9) * 70)]], "#e6dcbc", "#4a3a1e", 2);
    }
  }
  // The snap: a flash, then black.
  if (sec > 2.95 && sec < 3.1) {
    g.fillStyle = "rgba(255,240,230,.85)";
    g.fillRect(0, 0, CW, CH);
  } else if (sec >= 3.1) {
    g.fillStyle = "#000";
    g.fillRect(0, 0, CW, CH);
    const k = clamp(1 - (sec - 3.1) * 0.5) * 0.35;
    const rg = g.createRadialGradient(CW / 2, CH / 2, 10, CW / 2, CH / 2, 420);
    rg.addColorStop(0, `rgba(120,0,0,${k})`);
    rg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = rg;
    g.fillRect(0, 0, CW, CH);
  }
}
