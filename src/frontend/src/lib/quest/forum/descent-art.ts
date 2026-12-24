/** The pictures of the descent: the canyon wall seen from behind the climber, 192 x 144 pixels, 6 pixels to the metre. */
import { LOOKS, hash, mk } from "./art";
import { heroIsFemale } from "../hero-gender";
import { drawCourageAura } from "./courage";
import { drawItem } from "../inventory-art";
import { DEPTH, PX_PER_M, SWING_TIME, darkness, type Crow, type Descent, type Segment } from "./descent";

export const DW = 192;
export const DH = 144;
/** Where the climber hangs on the screen. */
export const CX = 96;
export const CY = 50;

const yOf = (s: Descent, depth: number) => CY + (depth - s.depth) * PX_PER_M;
const lerp = (a: number, b: number, k: number) => Math.round(a + (b - a) * k);
let dark: { cv: HTMLCanvasElement; g: CanvasRenderingContext2D } | null = null;

const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
const rgb = (r: number, g: number, b: number) => `rgb(${clamp(r)},${clamp(g)},${clamp(b)})`;

/** A boulder with a rounded outline, a lit upper left, a shaded lower right, facets, cracks, specks and some moss. */
function boulder(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, shade: number, seed: number, moss: boolean) {
  if (w < 3 || h < 3) return;
  const r = Math.max(1, Math.min(4, Math.floor(Math.min(w, h) / 3)));
  const base = [lerp(124, 70, shade), lerp(104, 60, shade), lerp(84, 60, shade)];
  const tone = (d: number) => rgb(base[0] + d, base[1] + d * 0.92, base[2] + d * 0.8);
  const inset = (j: number) => (j < r ? r - j : j >= h - r ? j - (h - r - 1) : 0);
  // The body, row by row: lighter above, darker below.
  for (let j = 0; j < h; j++) {
    const ins = Math.min(inset(j), Math.floor(w / 3));
    const k = j / (h - 1);
    g.fillStyle = tone(k < 0.3 ? 14 : k < 0.62 ? 0 : k < 0.85 ? -16 : -30);
    g.fillRect(x + ins, y + j, w - 2 * ins, 1);
  }
  // The lit edge (upper left) and the shaded edge (lower right).
  g.fillStyle = tone(36);
  g.fillRect(x + r, y, Math.max(1, Math.floor(w * 0.55)), 1);
  for (let j = r; j < h - r - 1; j++) if (j < h * 0.6) g.fillRect(x, y + j, 1, 1);
  g.fillStyle = tone(-46);
  g.fillRect(x + r, y + h - 1, w - 2 * r, 1);
  for (let j = r; j < h - r; j++) g.fillRect(x + w - 1, y + j, 1, 1);
  // A facet: a lighter plane on the upper left and a darker one on the right.
  const fx = x + Math.floor(w * (0.3 + hash(seed, 3, 31) * 0.2));
  g.fillStyle = tone(22);
  g.fillRect(x + 2, y + 2, Math.max(2, fx - x - 2), Math.max(1, Math.floor(h * 0.3)));
  g.fillStyle = tone(-22);
  g.fillRect(fx + Math.floor(w * 0.25), y + Math.floor(h * 0.4), Math.max(2, Math.floor(w * 0.3)), Math.max(1, Math.floor(h * 0.3)));
  // A crack running down and across, one pixel at a time.
  if (w > 14 && h > 8) {
    let cx = x + 3 + Math.floor(hash(seed, 4, 32) * (w - 8));
    let cy = y + 1;
    g.fillStyle = tone(-62);
    for (let i = 0; i < h - 3; i++) {
      g.fillRect(cx, cy, 1, 1);
      cy++;
      const d = hash(seed, i, 33);
      if (d < 0.35) cx -= 1;
      else if (d > 0.65) cx += 1;
      cx = Math.max(x + 2, Math.min(x + w - 3, cx));
    }
  }
  // Specks of grit, light and dark, and moss on the top.
  const n = Math.floor((w * h) / 34);
  for (let i = 0; i < n; i++) {
    const px = x + 1 + Math.floor(hash(seed, i, 34) * (w - 2));
    const py = y + 1 + Math.floor(hash(seed, i, 35) * (h - 2));
    const q = hash(seed, i, 36);
    g.fillStyle = q < 0.45 ? tone(30) : q < 0.9 ? tone(-34) : rgb(150, 138, 110);
    g.fillRect(px, py, 1, 1);
  }
  if (moss && shade < 0.75) {
    const m = 2 + Math.floor(hash(seed, 7, 37) * 4);
    for (let i = 0; i < m; i++) {
      const px = x + r + Math.floor(hash(seed, i, 38) * Math.max(1, w - 2 * r - 2));
      g.fillStyle = rgb(80 - shade * 20, 104 - shade * 30, 56);
      g.fillRect(px, y + 1, 2, 1);
      if (hash(seed, i, 39) < 0.5) g.fillRect(px, y + 2, 1, 1);
    }
  }
}

/** The pictures of the wall are drawn once for each segment and kept, as the wall only scrolls. */
const segCache = new WeakMap<Segment, HTMLCanvasElement>();

function paintSegment(seg: Segment): HTMLCanvasElement {
  const hh = Math.max(4, Math.round((seg.to - seg.from) * PX_PER_M));
  const { cv, g } = mk(DW, hh + 2);
  const shade = Math.min(1, seg.from / DEPTH);
  const seed = Math.round(seg.from * 7 + 3);
  const dim = (r: number, gg: number, b: number) => rgb(lerp(r, r * 0.5, shade), lerp(gg, gg * 0.5, shade), lerp(b, b * 0.55, shade));
  if (seg.kind === "large" || seg.kind === "crack") {
    const crack = seg.kind === "crack";
    const spans: [number, number][] = crack ? [[14, 92], [100, 178]] : [[18, 174]];
    for (const [x0, x1] of spans) {
      // Shadow between the boulders first, then the boulders over it.
      g.fillStyle = dim(60, 48, 38);
      g.fillRect(x0, 0, x1 - x0, hh);
      let x = x0;
      let i = 0;
      while (x < x1 - 2) {
        const rest = x1 - x;
        const w = rest < 44 ? rest : Math.min(rest - 20, 30 + Math.floor(hash(seed, i, 41) * 34));
        const top = Math.floor(hash(seed, i, 42) * 2);
        const bot = Math.floor(hash(seed, i, 43) * 2);
        boulder(g, x, top, w + 1, hh - top - bot, shade, seed * 13 + i, true);
        x += w - 1;
        i++;
      }
    }
    if (crack) {
      // The crack between the two large rocks: a dark gap with ragged edges.
      g.fillStyle = "#0e0b10";
      g.fillRect(92, 0, 8, hh);
      for (let j = 0; j < hh; j++) {
        const l = Math.floor(hash(seed, j, 44) * 3);
        const r2 = Math.floor(hash(seed, j, 45) * 3);
        g.fillRect(90 + l - 1, j, 2, 1);
        g.fillRect(98 - r2 + 1, j, 2, 1);
      }
      g.fillStyle = "#2a2230";
      g.fillRect(94, 1, 1, hh - 2);
      g.fillStyle = "#3a3042";
      g.fillRect(96, 2, 1, Math.max(1, hh - 6));
    }
  } else {
    // Small rock: loose stones and gravel packed on a ledge, with more to hold on to.
    g.fillStyle = dim(92, 76, 60);
    g.fillRect(0, 0, DW, hh);
    g.fillStyle = dim(70, 58, 46);
    for (let i = 0; i < hh * 3; i++) g.fillRect(Math.floor(hash(seed, i, 51) * DW), Math.floor(hash(seed, i, 52) * hh), 2, 1);
    const stones = Math.round((seg.to - seg.from) * 11);
    for (let i = 0; i < stones; i++) {
      const w = 5 + Math.floor(hash(seed, i, 53) * 8);
      const h = 4 + Math.floor(hash(seed, i, 54) * 4);
      const px = Math.floor(hash(seed, i, 55) * (DW - w));
      const py = Math.floor(hash(seed, i, 56) * Math.max(1, hh - h));
      boulder(g, px, py, w, h, shade, seed * 17 + i, false);
    }
    // A few lit ledges that look good to grip.
    g.fillStyle = dim(168, 148, 118);
    for (let i = 0; i < 3; i++) g.fillRect(Math.floor(hash(seed, i, 57) * (DW - 20)), Math.floor(hash(seed, i, 58) * (hh - 1)), 10 + Math.floor(hash(seed, i, 59) * 10), 1);
  }
  return cv as HTMLCanvasElement;
}

let groundPic: HTMLCanvasElement | null = null;
/** The canyon floor at the foot of the wall: packed earth, stones and a few dry tufts. */
function paintGround(): HTMLCanvasElement {
  const { cv, g } = mk(DW, DH);
  g.fillStyle = "#1c1714";
  g.fillRect(0, 0, DW, DH);
  g.fillStyle = "#2c241e";
  g.fillRect(0, 0, DW, 3);
  g.fillStyle = "#120f0d";
  g.fillRect(0, 3, DW, 1);
  for (let i = 0; i < 220; i++) {
    const px = Math.floor(hash(i, 1, 61) * DW);
    const py = 4 + Math.floor(hash(i, 2, 62) * (DH - 4));
    g.fillStyle = hash(i, 3, 63) < 0.5 ? "#3a3028" : "#0e0b09";
    g.fillRect(px, py, 2, 1);
  }
  for (let i = 0; i < 26; i++) {
    const w = 4 + Math.floor(hash(i, 4, 64) * 9);
    const h = 3 + Math.floor(hash(i, 5, 65) * 5);
    boulder(g, Math.floor(hash(i, 6, 66) * (DW - w)), 3 + Math.floor(hash(i, 7, 67) * 50), w, h, 0.9, 900 + i, false);
  }
  g.fillStyle = "#4a4630";
  for (let i = 0; i < 12; i++) {
    const px = Math.floor(hash(i, 8, 68) * DW);
    g.fillRect(px, 1, 1, 3);
    g.fillRect(px + 1, 0, 1, 3);
  }
  return cv as HTMLCanvasElement;
}

function drawWall(g: CanvasRenderingContext2D, s: Descent) {
  // The face, with strata that change colour with depth.
  for (let y = 0; y < DH; y++) {
    const d = s.depth + (y - CY) / PX_PER_M;
    const k = Math.max(0, Math.min(1, d / DEPTH));
    const n = (hash(0, Math.floor(d * 3), 3) - 0.5) * 14;
    g.fillStyle = `rgb(${lerp(104, 52, k) + n},${lerp(86, 44, k) + n},${lerp(66, 52, k) + n})`;
    g.fillRect(0, y, DW, 1);
  }
  const lo = s.depth - CY / PX_PER_M - 1;
  const hi = s.depth + (DH - CY) / PX_PER_M + 1;
  for (const seg of s.wall) {
    if (seg.to < lo || seg.from > hi) continue;
    let pic = segCache.get(seg);
    if (!pic) {
      pic = paintSegment(seg);
      segCache.set(seg, pic);
    }
    const y0 = Math.round(yOf(s, seg.from));
    g.drawImage(pic, 0, seg.kind === "crack" ? y0 - 1 : y0);
  }
  // The floor, once it comes into view.
  const gy = Math.round(yOf(s, DEPTH));
  if (gy < DH) {
    if (!groundPic) groundPic = paintGround();
    g.drawImage(groundPic, 0, gy);
  }
}

function drawRope(g: CanvasRenderingContext2D, s: Descent, t: number) {
  if (s.phase === "falling" || s.phase === "dead") return;
  g.fillStyle = "#cdb784";
  g.fillRect(CX - 1, 0, 2, CY - 14);
  g.fillStyle = "#8a7448";
  for (let y = 0; y < CY - 14; y += 3) g.fillRect(CX, y, 1, 1);
  for (const a of s.anchors) {
    const y = Math.round(yOf(s, a.depth));
    if (a.depth === 0 && !a.solid) continue;
    if (y < -6 || y > DH + 6) continue;
    if (!a.solid && a.age > 3 && Math.floor(t * 10) % 2 === 0) continue;
    if (a.depth === 0) {
      g.fillStyle = "#555a66";
      g.fillRect(CX - 6, y - 3, 12, 3);
      continue;
    }
    g.fillStyle = "#c4c8d4";
    g.fillRect(CX - 3, y - 1, 6, 2);
    g.fillStyle = "#6a6e7c";
    g.fillRect(CX - 1, y + 1, 2, 3);
    g.fillStyle = "#e8d070";
    g.fillRect(CX + 3, y - 2, 2, 4);
  }
}

/** A straight line of pixels (the arm or the handle of a swung tool). */
function pixLine(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, c: string, th = 1) {
  g.fillStyle = c;
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), th, th);
}

/** The head of the tool at the end of the swing (the hammer head, the flame, or the stool). */
function toolHead(g: CanvasRenderingContext2D, tool: Descent["tool"], lit: boolean, ex: number, ey: number, ang: number, t: number) {
  if (tool === "hammer") {
    g.fillStyle = "#8a8e9c";
    g.fillRect(Math.round(ex - 3), Math.round(ey - 2), 6, 4);
    g.fillStyle = "#c5cad2";
    g.fillRect(Math.round(ex - 3), Math.round(ey - 2), 6, 1);
  } else if (tool === "torch") {
    if (!lit) return;
    const f = Math.floor(t * 12) % 3;
    g.fillStyle = "#ff9a2a";
    g.fillRect(Math.round(ex - 2), Math.round(ey - 3 - f), 4, 5 + f);
    g.fillStyle = "#ffe27a";
    g.fillRect(Math.round(ex - 1), Math.round(ey - 2 - f), 2, 3 + f);
  } else {
    // The stool, tumbling a little with the swing.
    drawItem(g, "chair", Math.round(ex - 6 + Math.cos(ang) * 2), Math.round(ey - 6 + Math.sin(ang) * 2), 1);
  }
}

/** The climber's arm and tool swinging at a point: wind up, strike, follow through, with a trail behind. */
function drawSwing(g: CanvasRenderingContext2D, s: Descent, t: number) {
  const sw = s.swing;
  if (!sw) return;
  const p = Math.max(0, Math.min(1, 1 - sw.t / SWING_TIME));
  const px = CX - 5;
  const py = CY - 8;
  const aim = Math.atan2(CY + sw.y - py, CX + sw.x - px);
  const a0 = aim - 1.7;
  const a1 = aim + 0.35;
  // Slow wind up for the first third, then a quick strike.
  const k = p < 0.3 ? (p / 0.3) * 0.18 : 0.18 + ((p - 0.3) / 0.7) ** 0.6 * 0.82;
  const ang = a0 + (a1 - a0) * k;
  const len = sw.tool === "chair" ? 9 : 10;
  // The trail: fading marks where the head has been.
  for (let i = 1; i <= 5; i++) {
    const aa = ang - i * 0.22;
    if (aa < a0) break;
    g.fillStyle = `rgba(255,255,255,${0.5 - i * 0.08})`;
    g.fillRect(Math.round(px + Math.cos(aa) * (len + 2)), Math.round(py + Math.sin(aa) * (len + 2)), 2, 2);
  }
  const ex = px + Math.cos(ang) * len;
  const ey = py + Math.sin(ang) * len;
  const hx = px + Math.cos(ang) * len * 0.45;
  const hy = py + Math.sin(ang) * len * 0.45;
  pixLine(g, px, py, hx, hy, LOOKS.hero.body, 2);
  g.fillStyle = LOOKS.hero.skin;
  g.fillRect(Math.round(hx) - 1, Math.round(hy) - 1, 3, 3);
  pixLine(g, hx, hy, ex, ey, sw.tool === "torch" ? "#7a5a32" : "#7a5a32", sw.tool === "chair" ? 1 : 2);
  toolHead(g, sw.tool, s.torchLit, ex, ey, ang, t);
}

/** The climber, seen from behind. */
function drawClimber(g: CanvasRenderingContext2D, s: Descent, t: number) {
  if (s.phase === "falling" && s.fall) {
    drawFallingClimber(g, s, t);
    return;
  }
  const L = LOOKS.hero;
  const moving = s.speed > 0.15;
  const k = moving ? Math.floor(t * 8) % 2 : 0;
  const dangle = s.dangle > 0;
  const x = CX - 6;
  let y = CY - 14;
  drawCourageAura(g, CX, CY - 2, t);
  if (dangle) y += 2 + Math.round(Math.sin(t * 6));
  const px = (a: number, b: number, w: number, h: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(x + a, y + b, w, h);
  };
  const swinging = !!s.swing;
  // Arms up to the rope.
  if (!swinging) {
    px(1, 6, 2, 8, L.body);
    px(0, 2, 3, 3, L.skin);
  }
  px(9, 6, 2, 8, L.body);
  px(9, 2, 3, 3, L.skin);
  // Head (the back of it), and the body with a pack.
  px(3, 0, 6, 6, L.hair);
  if (heroIsFemale()) {
    // Long hair down her back, and the bow.
    px(2, 1, 1, 8, L.hair);
    px(9, 1, 1, 8, L.hair);
    px(3, 6, 6, 3, L.hair);
    px(3, 0, 2, 1, "#e8708f");
    px(7, 0, 2, 1, "#e8708f");
  }
  px(4, 5, 4, 1, L.skin);
  px(2, 7, 8, 8, L.body);
  px(3, 8, 6, 6, L.accent);
  px(5, 7, 2, 8, "#7a5a32");
  // The harness.
  px(2, 13, 8, 1, "#c9a23a");
  // Legs braced against the wall.
  if (dangle) {
    px(3, 15, 2, 7, L.legs);
    px(7, 15, 2, 7, L.legs);
  } else if (k === 0) {
    px(2, 15, 3, 5, L.legs);
    px(7, 15, 3, 7, L.legs);
    px(1, 20, 4, 2, "#3a2a22");
    px(7, 22, 4, 2, "#3a2a22");
  } else {
    px(2, 15, 3, 7, L.legs);
    px(7, 15, 3, 5, L.legs);
    px(1, 22, 4, 2, "#3a2a22");
    px(7, 20, 4, 2, "#3a2a22");
  }
  // A tool in the free hand: the hammer, the torch with its flame, or the stool.
  if (swinging) {
    drawSwing(g, s, t);
  } else if (s.tool === "hammer") {
    px(-4, 4, 2, 7, "#7a5a32");
    px(-6, 2, 6, 3, "#8a8e9c");
  } else if (s.tool === "chair") {
    drawItem(g, "chair", x - 12, y - 2, 1);
  } else if (s.torchLit) {
    px(-4, 3, 2, 8, "#7a5a32");
    const f = Math.floor(t * 12) % 3;
    px(-5, -2 - f, 4, 5 + f, "#ff9a2a");
    px(-4, -1 - f, 2, 3 + f, "#ffe27a");
  }
}

/** Falling through the air (arms and legs flailing, the loose end of the rope above), or lying on the floor after landing. */
function drawFallingClimber(g: CanvasRenderingContext2D, s: Descent, t: number) {
  const f = s.fall;
  if (!f) return;
  const L = LOOKS.hero;
  const x = CX - 6;
  if (f.t < f.dur) {
    const y = CY - 14;
    const fl = Math.floor(t * 14) % 2;
    const px = (a: number, b: number, w: number, h: number, c: string) => {
      g.fillStyle = c;
      g.fillRect(x + a, y + b, w, h);
    };
    // The loose end of the rope whipping above him when it was cut.
    if (f.cut) {
      g.fillStyle = "#cdb784";
      for (let i = 0; i < 6; i++) g.fillRect(CX - 1 + Math.round(Math.sin(t * 18 + i) * 2), y - 3 - i * 4, 2, 3);
    }
    // Arms thrown up and out, legs kicking.
    px(fl ? -2 : 0, 0, 2, 9, L.body);
    px(fl ? 12 : 10, 0, 2, 9, L.body);
    px(fl ? -3 : -1, -3, 3, 3, L.skin);
    px(fl ? 12 : 10, -3, 3, 3, L.skin);
    px(3, 1, 6, 6, L.hair);
    if (heroIsFemale()) {
      // Her long hair streams up in the wind.
      px(fl ? 1 : 2, -3, 2, 6, L.hair);
      px(fl ? 9 : 8, -3, 2, 6, L.hair);
      px(3, 1, 2, 1, "#e8708f");
      px(7, 1, 2, 1, "#e8708f");
    }
    px(2, 8, 8, 8, L.body);
    px(3, 9, 6, 6, L.accent);
    px(fl ? 0 : 1, 16, 3, 7, L.legs);
    px(fl ? 9 : 8, 16, 3, 7, L.legs);
    px(fl ? -1 : 0, 23, 4, 2, "#3a2a22");
    px(fl ? 9 : 8, 23, 4, 2, "#3a2a22");
    // Streaks of air rushing past.
    g.fillStyle = "rgba(255,255,255,0.35)";
    for (let i = 0; i < 14; i++) {
      const sx = Math.floor(hash(i, 1, 71) * DW);
      const sy = Math.floor(((hash(i, 2, 72) * DH + t * 420) % (DH + 20)) - 10);
      g.fillRect(sx, sy, 1, 6 + (i % 3) * 3);
    }
    return;
  }
  // Landed: a flash, a puff of dust, and the climber lying on the ground.
  const since = f.hold;
  const gy = CY + 8;
  const lx = CX - 11;
  const ly = gy - 6;
  const px = (a: number, b: number, w: number, h: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(lx + a, ly + b, w, h);
  };
  px(0, 1, 5, 5, L.hair);
  if (heroIsFemale()) {
    px(-3, 2, 4, 3, L.hair);
    px(1, 0, 2, 1, "#e8708f");
  }
  px(1, 4, 3, 2, L.skin);
  px(5, 0, 9, 6, L.body);
  px(6, 1, 7, 4, L.accent);
  px(14, 0, 3, 3, L.legs);
  px(14, 3, 4, 3, L.legs);
  px(18, 1, 2, 2, "#3a2a22");
  px(18, 4, 2, 2, "#3a2a22");
  px(3, -3, 2, 4, L.skin);
  px(9, 6, 5, 1, "rgba(0,0,0,0.35)");
  // Dust rising and spreading.
  for (let i = 0; i < 16; i++) {
    const a = hash(i, 3, 73) * Math.PI;
    const r = Math.min(26, since * 34) * (0.4 + hash(i, 4, 74) * 0.6);
    const dx = Math.cos(a) * r * (i % 2 ? 1 : -1);
    const dy = -Math.sin(a) * r * 0.6;
    g.fillStyle = `rgba(190,170,140,${Math.max(0, 0.7 - since * 0.35)})`;
    g.fillRect(Math.round(CX + dx), Math.round(gy - 3 + dy), 3, 3);
  }
  if (!f.dies) {
    // Stars circling his head: stunned, not dead.
    g.fillStyle = "#ffe27a";
    for (let i = 0; i < 3; i++) {
      const a = t * 5 + (i * Math.PI * 2) / 3;
      g.fillRect(Math.round(lx + 2 + Math.cos(a) * 6), Math.round(ly - 5 + Math.sin(a) * 2), 2, 2);
    }
  }
  if (since < 0.15) {
    g.fillStyle = "rgba(255,255,255,0.7)";
    g.fillRect(0, 0, DW, DH);
  }
  // The end of a death: the picture fades to black.
  if (f.dies && since > 1.2) {
    g.fillStyle = `rgba(0,0,0,${Math.min(1, (since - 1.2) / 1.0)})`;
    g.fillRect(0, 0, DW, DH);
  }
}

function drawCrow(g: CanvasRenderingContext2D, c: Crow, t: number, ox: number, oy: number) {
  const x = Math.round(CX + c.x) + ox;
  const y = Math.round(CY + c.y) + oy;
  const flap = Math.floor(t * 12 + c.id) % 2;
  const dead = c.state === "dead";
  g.fillStyle = "#15131c";
  g.fillRect(x - 3, y - 2, 7, 4);
  g.fillRect(x + (c.side > 0 ? -4 : 3), y - 1, 2, 2);
  if (dead) {
    g.fillRect(x - 5, y + 1, 4, 1);
    g.fillRect(x + 3, y + 1, 4, 1);
  } else if (flap === 0) {
    g.fillRect(x - 7, y - 4, 5, 2);
    g.fillRect(x + 3, y - 4, 5, 2);
  } else {
    g.fillRect(x - 7, y, 5, 2);
    g.fillRect(x + 3, y, 5, 2);
  }
  g.fillStyle = "#e8a030";
  g.fillRect(x + (c.side > 0 ? -5 : 5), y, 2, 1);
  // The knife, and a red flash just before the strike.
  if (!dead && c.state === "act") {
    g.fillStyle = c.t > 0.5 && Math.floor(t * 14) % 2 === 0 ? "#ff4040" : "#dfe4f0";
    g.fillRect(x + (c.side > 0 ? -9 : 7), y + 1, 3, 1);
  }
}

export function drawDescent(g: CanvasRenderingContext2D, s: Descent, t: number) {
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, DW, DH);
  const shake = s.dangle > 0 ? Math.round(Math.sin(t * 20)) : 0;
  g.save();
  g.translate(shake, 0);
  drawWall(g, s);
  drawRope(g, s, t);
  if (s.phase !== "falling" && s.phase !== "dead") for (const c of s.crows) drawCrow(g, c, t, 0, 0);
  drawClimber(g, s, t);
  // Where the swing landed: a flash (gold when it hit a crow), once the tool has come round.
  if (s.swing && s.swing.t < 0.12) {
    g.fillStyle = s.swing.hit ? "#ffe27a" : "rgba(255,255,255,0.55)";
    const x = CX + s.swing.x;
    const y = CY + s.swing.y;
    g.fillRect(x - 5, y - 1, 10, 2);
    g.fillRect(x - 1, y - 5, 2, 10);
  }
  g.restore();

  // Darkness: the canyon swallows the light, except around the torch when it is held.
  const falling = s.phase === "falling" || s.phase === "dead";
  const dk = darkness(s.depth) * (falling ? 0.18 : 1);
  if (dk > 0.01) {
    if (!dark) dark = mk(DW, DH);
    const d = dark.g;
    d.globalCompositeOperation = "source-over";
    d.clearRect(0, 0, DW, DH);
    d.fillStyle = `rgba(3,3,10,${dk})`;
    d.fillRect(0, 0, DW, DH);
    if (falling) {
      // A pale light around the falling climber, so the fall and the landing can be seen.
      const gr = d.createRadialGradient(CX, CY + 2, 6, CX, CY + 2, 70);
      gr.addColorStop(0, "rgba(0,0,0,1)");
      gr.addColorStop(0.6, "rgba(0,0,0,0.7)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      d.globalCompositeOperation = "destination-out";
      d.fillStyle = gr;
      d.fillRect(0, 0, DW, DH);
      d.globalCompositeOperation = "source-over";
    } else if (s.tool === "torch" && s.torchLit) {
      const r = 58 * (0.94 + 0.06 * Math.sin(t * 11));
      const gr = d.createRadialGradient(CX - 5, CY - 8, 4, CX - 5, CY - 8, r);
      gr.addColorStop(0, "rgba(0,0,0,1)");
      gr.addColorStop(0.7, "rgba(0,0,0,0.75)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      d.globalCompositeOperation = "destination-out";
      d.fillStyle = gr;
      d.fillRect(0, 0, DW, DH);
      d.globalCompositeOperation = "source-over";
    }
    g.drawImage(dark.cv, 0, 0);
    // Even in the dark, a knife flashes and an eye glints.
    for (const c of s.crows) {
      if (c.state === "dead" || falling) continue;
      const x = Math.round(CX + c.x);
      const y = Math.round(CY + c.y);
      g.fillStyle = "#ffb060";
      g.fillRect(x + (c.side > 0 ? -5 : 5), y, 1, 1);
      if (c.state === "act") {
        g.fillStyle = "#dfe4f0";
        g.fillRect(x + (c.side > 0 ? -9 : 7), y + 1, 3, 1);
      }
    }
  }
}
