/**
 * The bus stop of Limbo, drawn isometrically: a small slab of pavement floating in the sky, with a shelter, a bench
 * with two people really sitting on it, a kerb, a road and a bus that comes. 288 x 162.
 * World units are tiles: x runs down to the right on the screen, y down to the left, z is up in pixels.
 */
import { LOOKS } from "./art";
import { heroIsFemale } from "../hero-gender";
import type { TimeOfDay } from "./scene";

type G = CanvasRenderingContext2D;
export const LIMBO_W = 288;
export const LIMBO_H = 162;
const OX = 136;
const OY = 34;
export const P = (x: number, y: number, z = 0): [number, number] => [Math.round(OX + (x - y) * 13), Math.round(OY + (x + y) * 6.5 - z)];

const poly = (g: G, col: string, pts: [number, number][]) => {
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(...pts[0]);
  for (let i = 1; i < pts.length; i++) g.lineTo(...pts[i]);
  g.closePath();
  g.fill();
};
const px = (g: G, c: string, x: number, y: number, w: number, h: number) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};

/** The ground point under a spot on the picture (for taps). */
export const unproject = (sx: number, sy: number): [number, number] => {
  const a = (sx - OX) / 13;
  const b = (sy - OY) / 6.5;
  return [(a + b) / 2, (b - a) / 2];
};
/** Where the hero may walk (the pavement), the bench he must go round, and where the bus door will be. */
export const WALK = { x0: 0.5, x1: 8.5, y0: 0.8, y1: 5.2 };
export const BENCH_RECT = { x0: 2.8, x1: 6.5, y0: 1.05, y1: 2.15 };
export const HERO_SEAT = { x: 3.6, y: 1.65 };
export const DOOR_WORLD = { x: 3.8, y: 5.2 };

/** A box standing on the ground at (x, y), z up: top, the face toward the lower left (+y) and the face toward the lower right (+x). */
function box(g: G, x: number, y: number, z: number, w: number, d: number, h: number, top: string, left: string, right: string) {
  poly(g, left, [P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)]);
  poly(g, right, [P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)]);
  poly(g, top, [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)]);
}

/** Where the two sit, in picture pixels (for the speech bubbles): the hero on the left, the old lady beside him. */
const HX = 3.6;
const LX = 5.3;
const SY = 1.65;
const SEAT_Z = 9;
const seatPx = (x: number) => P(x, SY, SEAT_Z);
export const SEAT = {
  hero: { x: seatPx(HX)[0], feet: seatPx(HX)[1] + 16 },
  lady: { x: seatPx(LX)[0], feet: seatPx(LX)[1] + 16 },
  /** The old man in the park, on his stool behind the chess podium. */
  man: { x: P(4.9, 2.5, SEAT_Z)[0], feet: P(4.9, 2.5, SEAT_Z)[1] + 16 },
};
/** The bus's front, in tiles along x, when it has stopped (its door is then in front of the hero), and where it comes from. */
export const BUS_STOP_X = 5.5;

export const BUS_START_X = -7;
const BUS_LEN = 5.6;
const BUS_Y = 6.45;
const BUS_W = 1.5;
const BUS_H = 30;

const SKY: Record<TimeOfDay, [string, string, string, string]> = {
  dawn: ["#6a78b8", "#d8909a", "#f4c090", "#f8d8a0"],
  midday: ["#4a98e0", "#78bcf0", "#a8dcf8", "#d0eefc"],
  dusk: ["#2e2440", "#6a3f58", "#b06a52", "#f0c878"],
  night: ["#05070f", "#0a0e20", "#121830", "#1a2240"],
};

export function drawSky(g: G, tod: TimeOfDay, t: number) {
  sky(g, tod, t);
}

function sky(g: G, tod: TimeOfDay, t: number) {
  const [a, b, c, d] = SKY[tod];
  px(g, a, 0, 0, LIMBO_W, 40);
  px(g, b, 0, 40, LIMBO_W, 30);
  px(g, c, 0, 70, LIMBO_W, 30);
  px(g, d, 0, 100, LIMBO_W, 62);
  if (tod === "night") {
    for (let i = 0; i < 60; i++) px(g, Math.sin(t * 2 + i) > 0.6 ? "#fff" : "#8a96d0", (i * 97) % LIMBO_W, (i * 53) % 90, 1, 1);
    px(g, "#e8ecff", 30, 18, 14, 14);
    px(g, "#0a0e20", 35, 16, 12, 13);
  } else if (tod === "midday") px(g, "#fff8d8", 30, 16, 14, 14);
  else {
    px(g, tod === "dawn" ? "#fff0b0" : "#ffcf70", 22, 88, 16, 16);
    px(g, tod === "dawn" ? "#f8d890" : "#e8a850", 20, 94, 20, 6);
  }
  // Soft clouds drifting in the empty sky.
  const cloud = tod === "night" ? "rgba(60,70,120,0.35)" : tod === "dusk" ? "rgba(255,200,170,0.45)" : "rgba(255,255,255,0.7)";
  for (let i = 0; i < 4; i++) {
    const cx = ((t * (2 + i) + i * 90) % (LIMBO_W + 80)) - 50;
    const cy = 12 + i * 20;
    px(g, cloud, cx, cy, 40, 6);
    px(g, cloud, cx + 8, cy - 4, 24, 5);
  }
}

function slab(g: G, tod: TimeOfDay) {
  const dim = tod === "night" ? 0.62 : tod === "dusk" ? 0.85 : 1;
  const sh = (c: [number, number, number]) => `rgb(${Math.round(c[0] * dim)},${Math.round(c[1] * dim)},${Math.round(c[2] * dim)})`;
  const T = 12;
  // Rock hanging under the slab.
  poly(g, sh([70, 66, 74]), [P(0, 8, -T), P(9, 8, -T), P(7.5, 8, -T - 22), P(5.5, 8, -T - 14), P(4, 8, -T - 30), P(2.4, 8, -T - 12), P(1, 8, -T - 22)]);
  poly(g, sh([52, 48, 58]), [P(9, 0, -T), P(9, 8, -T), P(9, 6.5, -T - 16), P(9, 4.5, -T - 26), P(9, 2.5, -T - 12), P(9, 1, -T - 18)]);
  // The sides of the slab.
  poly(g, sh([96, 92, 100]), [P(0, 8, 0), P(9, 8, 0), P(9, 8, -T), P(0, 8, -T)]);
  poly(g, sh([72, 68, 78]), [P(9, 0, 0), P(9, 8, 0), P(9, 8, -T), P(9, 0, -T)]);
  // Pavement slabs, in two greys.
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 5.5; j++) {
      const hy = Math.min(1, 5.5 - j);
      poly(g, (i + j) % 2 ? sh([138, 138, 148]) : sh([126, 126, 136]), [P(i, j, 0), P(i + 1, j, 0), P(i + 1, j + hy, 0), P(i, j + hy, 0)]);
    }
  // The road, with a dashed line along the middle.
  poly(g, sh([64, 64, 76]), [P(0, 6, 0), P(9, 6, 0), P(9, 8, 0), P(0, 8, 0)]);
  for (let i = 0.3; i < 9; i += 1.6) poly(g, sh([216, 216, 160]), [P(i, 7.05, 0), P(i + 0.9, 7.05, 0), P(i + 0.9, 7.2, 0), P(i, 7.2, 0)]);
  // The kerb: a low raised strip between pavement and road.
  box(g, 0, 5.5, 0, 9, 0.5, 2, sh([196, 196, 206]), sh([160, 160, 172]), sh([130, 130, 142]));
}

function shelterBack(g: G, tod: TimeOfDay) {
  const glass = tod === "night" ? "rgba(120,160,220,0.2)" : "rgba(190,226,255,0.3)";
  // The back glass panel and its frame.
  poly(g, glass, [P(1, 0.5, 0), P(8, 0.5, 0), P(8, 0.5, 34), P(1, 0.5, 34)]);
  poly(g, "rgba(255,255,255,0.18)", [P(2, 0.5, 4), P(2.5, 0.5, 4), P(2.5, 0.5, 36), P(2, 0.5, 36)]);
  poly(g, "rgba(255,255,255,0.14)", [P(5, 0.5, 4), P(5.8, 0.5, 4), P(5.8, 0.5, 36), P(5, 0.5, 36)]);
  // The timetable pinned on the glass, to the right.
  poly(g, "#e8e0c8", [P(6.3, 0.5, 14), P(7.3, 0.5, 14), P(7.3, 0.5, 30), P(6.3, 0.5, 30)]);
  for (let i = 0; i < 4; i++) poly(g, "#8a8470", [P(6.45, 0.5, 17 + i * 3), P(7.15, 0.5, 17 + i * 3), P(7.15, 0.5, 18 + i * 3), P(6.45, 0.5, 18 + i * 3)]);
  box(g, 0.9, 0.4, 0, 0.2, 0.2, 34, "#56666e", "#3a4a52", "#2e3c44");
  box(g, 7.9, 0.4, 0, 0.2, 0.2, 34, "#56666e", "#3a4a52", "#2e3c44");
}

function shelterFront(g: G, tod: TimeOfDay) {
  box(g, 0.9, 2.7, 0, 0.2, 0.2, 34, "#56666e", "#3a4a52", "#2e3c44");
  box(g, 7.9, 2.7, 0, 0.2, 0.2, 34, "#56666e", "#3a4a52", "#2e3c44");
  // The right-hand glass side.
  poly(g, tod === "night" ? "rgba(120,160,220,0.16)" : "rgba(180,220,255,0.22)", [P(8.1, 0.5, 0), P(8.1, 2.9, 0), P(8.1, 2.9, 34), P(8.1, 0.5, 34)]);
  // The roof is seen from above, so it is a pane of tinted glass on a thin frame: the people under it must show.
  const rz = 34;
  g.globalAlpha = 0.34;
  poly(g, "#6a8a98", [P(0.6, 0.2, rz), P(8.4, 0.2, rz), P(8.4, 3.0, rz), P(0.6, 3.0, rz)]);
  g.globalAlpha = 1;
  poly(g, "#2c3a40", [P(0.6, 3.0, rz - 2), P(8.4, 3.0, rz - 2), P(8.4, 3.0, rz + 1), P(0.6, 3.0, rz + 1)]);
  poly(g, "#1c262a", [P(8.4, 0.2, rz - 2), P(8.4, 3.0, rz - 2), P(8.4, 3.0, rz + 1), P(8.4, 0.2, rz + 1)]);
  poly(g, "#4a5c64", [P(0.6, 0.2, rz + 1), P(8.4, 0.2, rz + 1), P(8.4, 0.2, rz - 1), P(0.6, 0.2, rz - 1)]);
}

function sign(g: G) {
  // The bus stop pole and its round blue sign, out at the end of the pavement.
  box(g, 2.6, 5.0, 0, 0.12, 0.12, 40, "#8a8a96", "#3a3a44", "#2a2a32");
  const [sx, sy] = P(2.66, 5.06, 46);
  g.fillStyle = "#2a6ac0";
  g.beginPath();
  g.arc(sx, sy, 8, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#fff";
  g.lineWidth = 1;
  g.beginPath();
  g.arc(sx, sy, 6.4, 0, Math.PI * 2);
  g.stroke();
  px(g, "#fff", sx - 4, sy - 2, 9, 4);
  px(g, "#2a6ac0", sx - 3, sy - 1, 7, 2);
  px(g, "#fff", sx - 3, sy - 1, 2, 2);
}

function lamp(g: G, tod: TimeOfDay, t: number) {
  box(g, 0.5, 5.0, 0, 0.14, 0.14, 44, "#8a8a96", "#2a2a32", "#1e1e24");
  const [lx, ly] = P(0.57, 5.07, 46);
  px(g, "#2a2a32", lx - 4, ly, 9, 2);
  if (tod === "night" || tod === "dusk") {
    const flick = 0.6 + Math.sin(t * 9) * 0.04 + (Math.sin(t * 1.3) > 0.97 ? -0.3 : 0);
    g.globalAlpha = (tod === "night" ? 0.3 : 0.16) * flick;
    px(g, "#ffd88a", lx - 18, ly - 4, 36, 44);
    g.globalAlpha = 1;
    px(g, "#ffe8a8", lx - 3, ly + 2, 6, 2);
  } else px(g, "#c8c0a8", lx - 3, ly + 2, 6, 2);
}

function bench(g: G, tod: TimeOfDay) {
  const wood = tod === "night" ? ["#5e4630", "#4a3626", "#382818"] : ["#b88a52", "#8a6038", "#6a4828"];
  const dark = "#241a14";
  // The back rest, behind the people.
  box(g, 3.0, 1.2, 9, 3.2, 0.12, 2, wood[0], wood[1], wood[2]);
  box(g, 3.0, 1.2, 13, 3.2, 0.12, 2, wood[0], wood[1], wood[2]);
  box(g, 3.0, 1.2, 9, 0.14, 0.14, 8, dark, dark, dark);
  box(g, 6.1, 1.2, 9, 0.14, 0.14, 8, dark, dark, dark);
  // The seat, with legs.
  box(g, 3.0, 1.3, 7, 3.25, 0.7, 2, wood[0], wood[1], wood[2]);
  for (const x of [3.1, 6.3]) box(g, x, 1.35, 0, 0.14, 0.6, 7, dark, dark, dark);
  poly(g, "rgba(0,0,0,0.25)", [P(2.9, 1.5, 0), P(6.6, 1.5, 0), P(6.6, 2.2, 0), P(2.9, 2.2, 0)]);
}

/** A person really sitting: hips on the seat, thighs forward, shins down. (x, y) is the seat point on the screen. */
const FIG = 1.4;
type LookT = (typeof LOOKS)[string];
/** The plain, flat face of the game's own hero: a block of hair, two dark eyes, nothing else. */
function youngHead(g: G, L: LookT, sx: number, hy: number, female: boolean) {
  px(g, L.hair, sx - 2, hy - 1, 4, 1);
  px(g, L.hair, sx - 3, hy, 6, 1);
  px(g, L.skin, sx - 3, hy + 1, 6, 5);
  px(g, L.hair, sx - 3, hy + 1, 1, 1);
  px(g, L.hair, sx + 2, hy + 1, 1, 1);
  px(g, "#1a1a1a", sx - 2, hy + 2, 1, 1);
  px(g, "#1a1a1a", sx + 1, hy + 2, 1, 1);
  void female;
}
function seated(g: G, look: keyof typeof LOOKS, ox: number, oy: number, t: number, who: "hero" | "lady" | "man", calling = false) {
  g.save();
  g.translate(ox, oy);
  g.scale(FIG, FIG);
  const sx = 0;
  const sy = 0;
  const L = LOOKS[look];
  const br = Math.round(Math.sin(t * 1.6) * 0.5);
  const female = who === "hero" && heroIsFemale();
  // Shadow on the seat.
  px(g, "rgba(0,0,0,0.22)", sx - 5, sy - 1, 10, 2);
  // Shins and shoes hang down in front of the seat, thighs come forward toward the viewer.
  px(g, L.legs, sx - 4, sy, 8, 3);
  px(g, "rgba(255,255,255,0.12)", sx - 4, sy, 8, 1);
  px(g, L.legs, sx - 4, sy + 3, 3, 7);
  px(g, L.legs, sx + 1, sy + 3, 3, 7);
  px(g, "#1c1818", sx - 5, sy + 9, 4, 2);
  px(g, "#1c1818", sx + 1, sy + 9, 4, 2);
  // The body: arms in the lap.
  px(g, L.body, sx - 4, sy - 9 + br, 8, 9 - br);
  px(g, L.accent, sx - 4, sy - 5, 8, 1);
  px(g, L.body, sx - 6, sy - 8 + br, 2, 7);
  px(g, L.body, sx + 4, sy - 8 + br, 2, 7);
  px(g, L.skin, sx - 6, sy - 2, 2, 2);
  px(g, L.skin, sx + 4, sy - 2, 2, 2);
  // The head.
  const hy = sy - 16 + br;
  if (who === "hero") youngHead(g, L, sx, hy, female);
  else {
    px(g, L.skin, sx - 3, hy, 6, 6);
    px(g, L.hair, sx - 3, hy - 1, 6, 2);
    px(g, L.hair, sx - 4, hy, 1, 4);
    px(g, L.hair, sx + 3, hy, 1, 4);
    px(g, "#1a1210", sx - 2, hy + 3, 1, 1);
    px(g, "#1a1210", sx + 1, hy + 3, 1, 1);
  }
  if (female) {
    px(g, L.hair, sx - 4, hy, 1, 8);
    px(g, L.hair, sx + 3, hy, 1, 8);
    px(g, "#e8708f", sx + 2, hy - 1, 2, 2);
  }
  if (who === "man") {
    px(g, L.hair, sx - 4, hy + 1, 1, 3); // white hair at the sides, bald on top
    px(g, L.hair, sx + 3, hy + 1, 1, 3);
    px(g, "#f2f2f2", sx - 2, hy + 4, 4, 2); // a white moustache
    px(g, "#c8c8d0", sx - 3, hy + 2, 6, 1); // spectacles
    px(g, "#5a4430", sx - 4, sy - 9, 8, 2); // cardigan collar
    px(g, "#6a4a2a", sx + 5, sy - 10, 1, 12); // a cane against the knee
    px(g, "#6a4a2a", sx + 4, sy - 10, 3, 1);
  }
  if (who === "lady") {
    px(g, "#d8d8de", sx - 2, hy - 3, 4, 3); // a bun
    px(g, "#c8c8d0", sx - 3, hy + 2, 6, 1); // glasses
    px(g, "#9a5aa0", sx - 4, sy - 9, 8, 2); // shawl
    px(g, "#5a3a22", sx + 5, sy - 3, 4, 4); // a handbag on her lap
    px(g, "#7a5a32", sx + 5, sy - 4, 4, 1);
    if (calling) {
      // An arm up with her walking stick, hailing the bus.
      const w = Math.round(Math.sin(t * 9) * 1);
      px(g, "#7a4a7e", sx + 3, sy - 15, 2, 7);
      px(g, L.skin, sx + 3 + w, sy - 17, 2, 2);
      px(g, "#6a4a2a", sx + 4 + w, sy - 26, 1, 10);
      px(g, "#6a4a2a", sx + 3 + w, sy - 26, 3, 1);
    }
  }
  g.restore();
}

export interface LimboFrame {
  t: number;
  tod: TimeOfDay;
  /** The bus's front along x, in tiles (null when it is not there). */
  bus: number | null;
  /** 0 shut .. 1 open. */
  door: number;
  /** The hero: seated, or walking toward the road (walk 0..1), or gone (null). */
  hero: { seated: true } | { seated: false; x: number; y: number; face: 1 | -1; moving: boolean } | null;
  /** The old lady holds up her stick to call the bus. */
  calling: boolean;
  fade: number;
  /** Leave out the sky (the picture is being turned over on a clear background). */
  noSky?: boolean;
}

export function drawLimbo(g: G, f: LimboFrame) {
  g.imageSmoothingEnabled = false;
  if (!f.noSky) sky(g, f.tod, f.t);
  slab(g, f.tod);
  shelterBack(g, f.tod);
  // Whoever stands nearer the viewer is drawn later: the hero walks in front of or behind the poles, the roof's edge, the lamp and the sign.
  const walking = f.hero && !f.hero.seated ? f.hero : null;
  const hyw = walking ? walking.y : 0;
  const frontFirst = !!walking && hyw > 3.0;
  const signFirst = !!walking && hyw > 5.0;
  const lampFirst = !!walking && hyw > 5.0;
  if (!lampFirst) lamp(g, f.tod, f.t);
  bench(g, f.tod);
  const [lx, ly] = seatPx(LX);
  seated(g, "oldlady", lx, ly, f.t, "lady", f.calling);
  if (f.hero?.seated) {
    const [hx, hy] = seatPx(HX);
    seated(g, "hero", hx, hy, f.t, "hero");
  }
  if (frontFirst) shelterFront(g, f.tod);
  if (signFirst) sign(g);
  if (lampFirst) lamp(g, f.tod, f.t);
  if (walking) walker(g, f.t, walking.x, walking.y, walking.face, walking.moving);
  if (!frontFirst) shelterFront(g, f.tod);
  if (!signFirst) sign(g);
  if (f.bus !== null) drawBus(g, f.bus, f.door, f.tod);
  // A little mist drifting under and round the slab: this is not quite anywhere.
  g.globalAlpha = 0.16;
  for (let i = 0; i < 5; i++) px(g, "#e8ecff", ((f.t * 5 + i * 70) % (LIMBO_W + 90)) - 70, 128 + i * 6, 80, 5);
  g.globalAlpha = 1;
  if (f.fade > 0) {
    g.globalAlpha = f.fade;
    px(g, "#000", 0, 0, LIMBO_W, LIMBO_H);
    g.globalAlpha = 1;
  }
}

/** The hero on his feet at (wx, wy) on the pavement. */
function walker(g: G, t: number, wx: number, wy: number, face: 1 | -1, moving: boolean) {
  const [x0, y0] = P(wx, wy, 0);
  g.save();
  g.translate(x0, y0);
  g.scale(FIG, FIG);
  const x = 0;
  const yy = 0;
  const step = moving ? Math.floor(t * 8) % 2 : 0;
  const L = LOOKS.hero;
  px(g, "rgba(0,0,0,0.25)", x - 5, yy - 1, 10, 3);
  px(g, L.legs, x - 3, yy - 8, 3, 8 - step);
  px(g, L.legs, x + 1, yy - 8, 3, 7 + step);
  px(g, "#1c1818", x - 4, yy - 1 - step, 4, 2);
  px(g, "#1c1818", x + 1, yy - 2 + step, 4, 2);
  px(g, L.body, x - 4, yy - 17, 8, 9);
  px(g, L.accent, x - 4, yy - 12, 8, 1);
  px(g, L.body, x - 6, yy - 16, 2, 6);
  px(g, L.body, x + 4, yy - 16, 2, 6);
  px(g, L.skin, x - 6, yy - 10, 2, 2);
  px(g, L.skin, x + 4, yy - 10, 2, 2);
  youngHead(g, L, x, yy - 24, heroIsFemale());
  if (heroIsFemale()) {
    px(g, L.hair, x - 4, yy - 24, 1, 8);
    px(g, L.hair, x + 3, yy - 24, 1, 8);
    px(g, "#e8708f", x + 2, yy - 25, 2, 2);
  }
  void face;
  g.restore();
}

function drawBus(g: G, front: number, door: number, tod: TimeOfDay) {
  const lit = tod === "night" || tod === "dusk";
  const x0 = front - BUS_LEN;
  const glass = lit ? "#f4d890" : "#a8d4ec";
  const dark = "#1c2a34";
  // Shadow on the road.
  poly(g, "rgba(0,0,0,0.28)", [P(x0 - 0.1, BUS_Y, 0), P(front + 0.2, BUS_Y, 0), P(front + 0.2, BUS_Y + BUS_W + 0.3, 0), P(x0 - 0.1, BUS_Y + BUS_W + 0.3, 0)]);
  box(g, x0, BUS_Y, 4, BUS_LEN, BUS_W, BUS_H - 4, "#f0ecd8", "#d8d4c0", "#c4c0ac");
  // Wheels, under the body, on the side we can see.
  for (const u of [0.9, BUS_LEN - 1.1]) {
    poly(g, "#14141a", [P(x0 + u, BUS_Y + BUS_W + 0.02, 0), P(x0 + u + 0.8, BUS_Y + BUS_W + 0.02, 0), P(x0 + u + 0.8, BUS_Y + BUS_W + 0.02, 9), P(x0 + u, BUS_Y + BUS_W + 0.02, 9)]);
    poly(g, "#4a4a54", [P(x0 + u + 0.25, BUS_Y + BUS_W + 0.02, 2), P(x0 + u + 0.55, BUS_Y + BUS_W + 0.02, 2), P(x0 + u + 0.55, BUS_Y + BUS_W + 0.02, 6), P(x0 + u + 0.25, BUS_Y + BUS_W + 0.02, 6)]);
  }
  const yf = BUS_Y + BUS_W + 0.01; // the side we can see
  const face = (u0: number, u1: number, v0: number, v1: number, col: string) => poly(g, col, [P(x0 + u0, yf, v0), P(x0 + u1, yf, v0), P(x0 + u1, yf, v1), P(x0 + u0, yf, v1)]);
  face(0, BUS_LEN, 10, 14, "#2a6a8a"); // the blue stripe along the side
  face(0, BUS_LEN, 8, 10, "#1e4a62");
  // Windows, lit from inside at dusk and night.
  for (let i = 0; i < 3; i++) {
    const u = 0.25 + i * 1.0;
    face(u, u + 0.8, 18, 29, dark);
    face(u + 0.05, u + 0.75, 19, 28, glass);
  }
  for (let i = 0; i < 1; i++) {
    const u = 0.25 + 3 * 1.0;
    face(u, u + 0.8, 18, 29, dark);
    face(u + 0.05, u + 0.75, 19, 28, glass);
  }
  // The door, near the front: two panels that slide apart as it stops.
  const du = BUS_LEN - 2.2;
  face(du, du + 1.0, 4, 29, dark);
  const open = 0.5 * door;
  face(du + 0.04, du + 0.04 + 0.46 * (1 - door * 0.9), 5, 28, glass);
  face(du + 0.96 - 0.46 * (1 - door * 0.9), du + 0.96, 5, 28, glass);
  void open;
  // The front, with its windscreen, headlights and the destination board.
  const fp = (v: number, y: number) => P(front, y, v);
  poly(g, dark, [fp(16, BUS_Y + 0.15), fp(16, BUS_Y + BUS_W - 0.15), fp(29, BUS_Y + BUS_W - 0.15), fp(29, BUS_Y + 0.15)]);
  poly(g, glass, [fp(17, BUS_Y + 0.25), fp(17, BUS_Y + BUS_W - 0.25), fp(28, BUS_Y + BUS_W - 0.25), fp(28, BUS_Y + 0.25)]);
  poly(g, "#101418", [fp(29.5, BUS_Y + 0.3), fp(29.5, BUS_Y + BUS_W - 0.3), fp(32, BUS_Y + BUS_W - 0.3), fp(32, BUS_Y + 0.3)]);
  poly(g, "#ffb030", [fp(30, BUS_Y + 0.5), fp(30, BUS_Y + 1.0), fp(31, BUS_Y + 1.0), fp(31, BUS_Y + 0.5)]);
  poly(g, "#fff0a0", [fp(8, BUS_Y + 0.2), fp(8, BUS_Y + 0.5), fp(11, BUS_Y + 0.5), fp(11, BUS_Y + 0.2)]);
  poly(g, "#fff0a0", [fp(8, BUS_Y + BUS_W - 0.5), fp(8, BUS_Y + BUS_W - 0.2), fp(11, BUS_Y + BUS_W - 0.2), fp(11, BUS_Y + BUS_W - 0.5)]);
}


// ---------------------------------------------------------------------------------------------------------------
// The park on the other side of the platform: a round plaza with a gravel ring path, and in the middle an old
// man on a stool before a stone podium with a chessboard on it, like the chess park in New York.
// ---------------------------------------------------------------------------------------------------------------

/** The plaza's middle and the ring path (world tiles). The path comes in from the left edge and joins the ring. */
export const PLAZA = { cx: 4.9, cy: 3.4, rIn: 1.55, rOut: 2.3 };
/** The square where the path starts and ends, at the left edge of the platform. */
export const PARK_ENTRY_Y = 3.4;
/** Where the old man sits, and where the player stands to speak to him. */
export const MAN_SEAT = { x: 4.9, y: 2.5 };
/** The stool the player sits on, facing the old man across the podium, and where he stands to walk up to it. */
export const PLAYER_STOOL = { x: 4.9, y: 4.3 };
export const MAN_TALK = { x: 4.9, y: 5.0 };
/** Where the hero may walk in the park (it is wider than the bus stop's pavement). */
export const PARK_WALK = { x0: 0.5, x1: 8.5, y0: 0.8, y1: 6.6 };
/** The solid things in the park: the podium with the old man behind it. */
export const PARK_BLOCKS = [{ x0: 4.25, x1: 5.55, y0: 2.1, y1: 3.85 }, { x0: 4.55, x1: 5.25, y0: 4.0, y1: 4.6 }];

function ring(g: G, col: string, r0: number, r1: number, a0: number, a1: number) {
  const n = Math.max(3, Math.round(((a1 - a0) / (Math.PI * 2)) * 56));
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    pts.push(P(PLAZA.cx + Math.cos(a) * r1, PLAZA.cy + Math.sin(a) * r1, 0));
  }
  for (let i = n; i >= 0; i--) {
    const a = a0 + ((a1 - a0) * i) / n;
    pts.push(P(PLAZA.cx + Math.cos(a) * r0, PLAZA.cy + Math.sin(a) * r0, 0));
  }
  poly(g, col, pts);
}

function parkSlab(g: G, tod: TimeOfDay) {
  const dim = tod === "night" ? 0.62 : tod === "dusk" ? 0.85 : 1;
  const sh = (c: [number, number, number]) => `rgb(${Math.round(c[0] * dim)},${Math.round(c[1] * dim)},${Math.round(c[2] * dim)})`;
  const T = 12;
  poly(g, sh([70, 56, 44]), [P(0, 8, -T), P(9, 8, -T), P(7.5, 8, -T - 22), P(5.5, 8, -T - 14), P(4, 8, -T - 30), P(2.4, 8, -T - 12), P(1, 8, -T - 22)]);
  poly(g, sh([54, 42, 34]), [P(9, 0, -T), P(9, 8, -T), P(9, 6.5, -T - 16), P(9, 4.5, -T - 26), P(9, 2.5, -T - 12), P(9, 1, -T - 18)]);
  poly(g, sh([110, 82, 56]), [P(0, 8, 0), P(9, 8, 0), P(9, 8, -T), P(0, 8, -T)]);
  poly(g, sh([84, 62, 42]), [P(9, 0, 0), P(9, 8, 0), P(9, 8, -T), P(9, 0, -T)]);
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 8; j++) {
      const hy = 1;
      poly(g, (i + j) % 2 ? sh([88, 150, 72]) : sh([78, 138, 64]), [P(i, j, 0), P(i + 1, j, 0), P(i + 1, j + hy, 0), P(i, j + hy, 0)]);
    }
  const gravel = sh([196, 182, 146]);
  // The path in from the left edge, then the ring: it starts and ends at the same place.
  poly(g, gravel, [P(0, PARK_ENTRY_Y - 0.32, 0), P(PLAZA.cx - PLAZA.rOut, PARK_ENTRY_Y - 0.32, 0), P(PLAZA.cx - PLAZA.rOut, PARK_ENTRY_Y + 0.32, 0), P(0, PARK_ENTRY_Y + 0.32, 0)]);
  ring(g, gravel, PLAZA.rIn, PLAZA.rOut, 0, Math.PI * 2);
  // A lighter edge on the outside of the ring, and the lawn in the middle.
  ring(g, sh([150, 136, 104]), PLAZA.rOut - 0.06, PLAZA.rOut, 0, Math.PI * 2);
  ring(g, sh([98, 164, 82]), 0, PLAZA.rIn - 0.05, 0, Math.PI * 2);
  for (let i = 0; i < 60; i++) {
    const a = i * 2.399;
    const r = PLAZA.rIn + ((i * 37) % 100) / 100 * (PLAZA.rOut - PLAZA.rIn);
    const [qx, qy] = P(PLAZA.cx + Math.cos(a) * r, PLAZA.cy + Math.sin(a) * r, 0);
    px(g, sh([164, 150, 116]), qx, qy, 2, 1);
  }
  for (let i = 0; i < 14; i++) {
    const [qx, qy] = P(0.5 + ((i * 61) % 80) / 10, 0.4 + ((i * 29) % 70) / 10, 0);
    const dx = (qx - 0) ;
    void dx;
    px(g, ["#f08aa0", "#f4e070", "#ffffff", "#c8a0f0"][i % 4], qx, qy - 1, 2, 2);
  }
}

function tree(g: G, tod: TimeOfDay, x: number, y: number, big: number) {
  const leaf = tod === "night" ? ["#1e3a26", "#2a4a30"] : tod === "dusk" ? ["#3a6a3a", "#4a7a40"] : ["#3f8a3a", "#58a548"];
  box(g, x, y, 0, 0.35, 0.35, 22 * big, "#6a4a2c", "#4a3220", "#3a281a");
  const [cx, cy] = P(x + 0.17, y + 0.17, 22 * big);
  for (const [dx, dy, r, c] of [[-10, 2, 12, leaf[0]], [10, 2, 12, leaf[0]], [0, -8, 15, leaf[1]], [-4, 6, 10, leaf[1]]] as [number, number, number, string][]) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(cx + dx * big, cy + dy * big, r * big, 0, Math.PI * 2);
    g.fill();
  }
}

/** The podium: a stone pedestal with a chessboard on top, at waist height. */
function podium(g: G, tod: TimeOfDay) {
  const stone = tod === "night" ? ["#6a6a72", "#52525a", "#44444c"] : ["#b8b8c0", "#8e8e98", "#74747e"];
  const c = PLAZA;
  box(g, c.cx - 0.55, c.cy - 0.35, 0, 1.1, 0.7, 4, stone[0], stone[1], stone[2]);
  box(g, c.cx - 0.38, c.cy - 0.22, 4, 0.76, 0.44, 10, stone[0], stone[1], stone[2]);
  box(g, c.cx - 0.62, c.cy - 0.62, 14, 1.24, 1.24, 2, stone[0], stone[1], stone[2]);
  const z = 16;
  const x0 = c.cx - 0.54;
  const y0 = c.cy - 0.54;
  const cell = 1.08 / 6;
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 6; j++) {
      const a = x0 + i * cell;
      const b = y0 + j * cell;
      poly(g, (i + j) % 2 ? (tod === "night" ? "#4a3a2a" : "#6a4a2c") : tod === "night" ? "#a89878" : "#e8d8b0", [P(a, b, z), P(a + cell, b, z), P(a + cell, b + cell, z), P(a, b + cell, z)]);
    }
  for (const [i, j, col] of [[1, 1, "#f2f2f2"], [3, 2, "#f2f2f2"], [4, 4, "#222222"], [2, 4, "#222222"], [0, 3, "#222222"], [5, 1, "#f2f2f2"]] as [number, number, string][]) {
    const [qx, qy] = P(x0 + (i + 0.5) * cell, y0 + (j + 0.5) * cell, z);
    px(g, col, qx - 1, qy - 4, 2, 4);
    px(g, col, qx - 1, qy - 5, 2, 1);
  }
}

/** A round stool: a short stone drum. */
function stool(g: G, tod: TimeOfDay, x: number, y: number) {
  const wood = tod === "night" ? ["#5e4630", "#4a3626", "#382818"] : ["#b88a52", "#8a6038", "#6a4828"];
  box(g, x - 0.2, y - 0.2, 0, 0.4, 0.4, 7, wood[0], wood[1], wood[2]);
  box(g, x - 0.34, y - 0.34, 7, 0.68, 0.68, 2, wood[0], wood[1], wood[2]);
}

const LAMPS: [number, number][] = [200, 340].map((d) => [PLAZA.cx + Math.cos((d * Math.PI) / 180) * (PLAZA.rOut + 0.3), PLAZA.cy + Math.sin((d * Math.PI) / 180) * (PLAZA.rOut + 0.3)]);

function parkLamp(g: G, tod: TimeOfDay, t: number, x: number, y: number) {
  box(g, x, y, 0, 0.14, 0.14, 32, "#2e3a34", "#1e2622", "#161c1a");
  const [lx, ly] = P(x + 0.07, y + 0.07, 34);
  px(g, "#2e3a34", lx - 4, ly, 9, 2);
  if (tod === "night" || tod === "dusk") {
    const flick = 0.6 + Math.sin(t * 7 + x) * 0.04;
    g.globalAlpha = (tod === "night" ? 0.3 : 0.16) * flick;
    px(g, "#ffd88a", lx - 18, ly - 4, 36, 44);
    g.globalAlpha = 1;
    px(g, "#ffe8a8", lx - 3, ly + 2, 6, 2);
  } else px(g, "#c8c0a8", lx - 3, ly + 2, 6, 2);
}

export interface ParkFrame {
  t: number;
  tod: TimeOfDay;
  hero: { x: number; y: number; face: 1 | -1; moving: boolean; seated?: boolean } | null;
  fade: number;
  noSky?: boolean;
}

export function drawPark(g: G, f: ParkFrame) {
  g.imageSmoothingEnabled = false;
  if (!f.noSky) sky(g, f.tod, f.t);
  parkSlab(g, f.tod);
  // Things behind the old man first, then he, the podium, and whatever stands nearer the viewer.
  tree(g, f.tod, 1.0, 0.25, 1.1);
  tree(g, f.tod, 3.0, 0.1, 0.9);
  tree(g, f.tod, 7.5, 0.35, 1.2);

  const hy = f.hero ? f.hero.y : 99;
  const heroBehind = !!f.hero && hy < MAN_SEAT.y;
  const lamps = LAMPS.slice().sort((a, b) => a[1] - b[1]);
  for (const [lx, ly] of lamps) if (!f.hero || ly <= hy) parkLamp(g, f.tod, f.t, lx, ly);
  stool(g, f.tod, MAN_SEAT.x, MAN_SEAT.y);
  if (f.hero && heroBehind) walker(g, f.t, f.hero.x, f.hero.y, f.hero.face, f.hero.moving);
  const [mx, my] = P(MAN_SEAT.x, MAN_SEAT.y, SEAT_Z);
  seated(g, "oldman", mx, my, f.t, "man");
  podium(g, f.tod);
  stool(g, f.tod, PLAYER_STOOL.x, PLAYER_STOOL.y);
  if (f.hero && !heroBehind) {
    if (f.hero.seated) {
      const [sx, sy] = P(PLAYER_STOOL.x, PLAYER_STOOL.y, SEAT_Z);
      seated(g, "hero", sx, sy, f.t, "hero");
    } else walker(g, f.t, f.hero.x, f.hero.y, f.hero.face, f.hero.moving);
  }
  for (const [lx, ly] of lamps) if (f.hero && ly > hy) parkLamp(g, f.tod, f.t, lx, ly);
  g.globalAlpha = 0.16;
  for (let i = 0; i < 5; i++) px(g, "#e8ecff", ((f.t * 5 + i * 70) % (LIMBO_W + 90)) - 70, 128 + i * 6, 80, 5);
  g.globalAlpha = 1;
  if (f.fade > 0) {
    g.globalAlpha = f.fade;
    px(g, "#000", 0, 0, LIMBO_W, LIMBO_H);
    g.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Turning the platform over. The bus stop and the park are the two faces of one square slab: it pivots about its
// right-hand edge (the road side) and swings up and over, and the park comes round on its other face.
// ---------------------------------------------------------------------------------------------------------------

/** Pixels per tile when the slab swings up. */
const FLIP_K = 14;

/**
 * The canvas transform that draws the bus stop ("stop") or the park ("park") when the slab has turned through
 * `theta` (0 to PI). Going to the park (`forward`), the slab swings about its right edge; coming back it swings
 * about the park's left edge. The picture is treated as lying on its ground plane.
 */
export function flipMatrix(face: "stop" | "park", forward: boolean, theta: number): [number, number, number, number, number, number] {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const x0 = forward ? 9 : 0;
  const sg = forward ? 1 : -1;
  const t = theta / Math.PI;
  const dest = (x: number, y: number): [number, number] => {
    const xi = face === "stop" ? 9 - x : x;
    const [px0, py0] = P(x0 - sg * xi * c, y, 0);
    const pan = -sg * 9 * t;
    return [px0 + pan * 13, py0 - xi * s * FLIP_K + pan * 6.5];
  };
  const S0 = P(0, 0, 0);
  const S1 = P(1, 0, 0);
  const S2 = P(0, 1, 0);
  const D0 = dest(0, 0);
  const D1 = dest(1, 0);
  const D2 = dest(0, 1);
  const sx1 = S1[0] - S0[0];
  const sy1 = S1[1] - S0[1];
  const sx2 = S2[0] - S0[0];
  const sy2 = S2[1] - S0[1];
  const det = sx1 * sy2 - sx2 * sy1;
  const dx1 = D1[0] - D0[0];
  const dy1 = D1[1] - D0[1];
  const dx2 = D2[0] - D0[0];
  const dy2 = D2[1] - D0[1];
  // M * [sx1 sx2; sy1 sy2] = [dx1 dx2; dy1 dy2]
  const a = (dx1 * sy2 - dx2 * sy1) / det;
  const cc = (dx2 * sx1 - dx1 * sx2) / det;
  const b = (dy1 * sy2 - dy2 * sy1) / det;
  const d = (dy2 * sx1 - dy1 * sx2) / det;
  const e = D0[0] - a * S0[0] - cc * S0[1];
  const f = D0[1] - b * S0[0] - d * S0[1];
  return [a, b, cc, d, e, f];
}

/** The angle at which the slab is edge-on to the viewer: the near face is replaced by the far one. */
export function flipEdgeOn(forward: boolean): number {
  const face = forward ? "stop" : "park";
  let prev = 0;
  for (let i = 1; i <= 400; i++) {
    const th = (i / 400) * Math.PI;
    const m = flipMatrix(face, forward, th);
    const det = m[0] * m[3] - m[1] * m[2];
    if (i > 1 && Math.sign(det) !== Math.sign(prev)) return th;
    prev = det;
  }
  return Math.PI / 2;
}
