/**
 * Pixel scenes for the Quest prologue, drawn in code on a 256x144 canvas.
 * Each scene is a function of the animation frame `t` (about 10 per second),
 * so lightning, the candle, rain, blinking eyes and shivering villagers move.
 */
import { drawScene } from "./draw";
import { newLevel } from "./engine";
import type { PrologueScene } from "./intro-script";

export const SCENE_W = 256;
export const SCENE_H = 144;

let c: CanvasRenderingContext2D;

function R(x: number, y: number, w: number, h: number, col: string): void {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** A filled pixel ellipse. */
function E(cx: number, cy: number, rx: number, ry: number, col: string): void {
  c.fillStyle = col;
  for (let y = -ry; y <= ry; y++) {
    const half = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
    c.fillRect(Math.round(cx - half), Math.round(cy + y), half * 2 + 1, 1);
  }
}

/** Repeatable pseudo-random number in 0..1. */
function rnd(a: number, b = 0): number {
  let x = (a * 374761393 + b * 668265263) | 0;
  x = ((x ^ (x >> 13)) * 1274126177) | 0;
  return ((x ^ (x >> 16)) >>> 0) / 4294967295;
}

function skyBands(top: string[], height: number): void {
  const band = Math.ceil(height / top.length);
  top.forEach((col, i) => R(0, i * band, SCENE_W, band + 1, col));
}

function vignette(strength: number): void {
  const g = c.createRadialGradient(128, 72, 40, 128, 72, 170);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(0,0,0,${strength})`);
  c.fillStyle = g;
  c.fillRect(0, 0, SCENE_W, SCENE_H);
}

/** Scene 1: the mad king on his balcony, seen from behind. */
function king(t: number): void {
  skyBands(
    ["#070913", "#0a0d1c", "#0e1224", "#12172c", "#171c33", "#1b2038"],
    104,
  );
  // Storm clouds.
  for (let i = 0; i < 7; i++) {
    E(10 + i * 40, 10 + (i % 3) * 5, 30, 9, "#0c0e1b");
  }
  // Far kingdom: towers and walls in silhouette, a few lit windows.
  const towers = [8, 38, 70, 112, 148, 186, 220];
  R(0, 98, SCENE_W, 8, "#0a0b16");
  for (const x of towers) {
    const h = 14 + Math.floor(rnd(x) * 18);
    R(x, 98 - h, 12, h + 2, "#0a0b16");
    for (let k = 0; k < 3; k++) R(x + 1 + k * 4, 97 - h, 2, 3, "#0a0b16");
    R(x + 5, 98 - h + 6, 2, 3, rnd(x, 3) > 0.3 ? "#e8b44a" : "#0a0b16");
  }
  // Lightning far away.
  const flash = t % 70 < 3;
  const flash2 = (t + 33) % 110 < 2;
  if (flash || flash2) {
    c.fillStyle = flash ? "rgba(190,205,255,0.30)" : "rgba(190,205,255,0.16)";
    c.fillRect(0, 0, SCENE_W, 104);
    const x0 = flash ? 205 : 38;
    let x = x0;
    for (let y = 0; y < 64; y += 4) {
      x += (y / 4) % 2 === 0 ? 4 : -3;
      R(x, y, 2, 5, "#f4f7ff");
    }
  }
  // Rain.
  for (let i = 0; i < 46; i++) {
    const x = (rnd(i, 1) * 300 + t * 2) % 270;
    const y = (rnd(i, 2) * 150 + t * 7) % 150;
    R(x - 8, y, 1, 4, "rgba(150,170,220,0.35)");
  }
  // Balcony floor and railing.
  R(0, 118, SCENE_W, 26, "#14121c");
  R(0, 116, SCENE_W, 3, "#262233");
  R(0, 100, SCENE_W, 3, "#262233");
  for (let x = 4; x < SCENE_W; x += 14) R(x, 103, 4, 13, "#1c1928");
  // The king, from behind: cape, head, crown and raised arms.
  for (let y = 0; y < 34; y++) {
    const half = 9 + Math.floor(y * 0.32);
    R(128 - half, 84 + y, half * 2, 1, y % 6 < 3 ? "#4a1220" : "#3d0e1a");
  }
  R(114, 82, 28, 4, "#5a1727");
  for (let i = 0; i < 18; i++) {
    R(120 - i * 0.6, 86 - i, 4, 2, "#4a1220");
    R(132 + i * 0.6, 86 - i, 4, 2, "#4a1220");
  }
  E(109, 66, 3, 3, "#1b1420");
  E(147, 66, 3, 3, "#1b1420");
  E(128, 76, 5, 5, "#1b1420");
  R(122, 68, 12, 3, "#b98c2c");
  for (let i = 0; i < 5; i++) R(122 + i * 3, 64, 2, 4, "#d6a838");
  // Candle on a little table, lit; the only light in the room.
  const flick = Math.floor(t / 2) % 3;
  c.fillStyle = "rgba(255,190,90,0.07)";
  for (let r = 38; r > 6; r -= 8) {
    E(30, 103, r, Math.floor(r * 0.8), "rgba(255,190,90,0.05)");
  }
  R(18, 108, 24, 3, "#2c2236");
  R(21, 111, 3, 8, "#2c2236");
  R(36, 111, 3, 8, "#2c2236");
  R(28, 98, 4, 10, "#e9e1cf");
  R(29, 94 - flick, 2, 4 + flick, "#f2b84a");
  R(29, 95 - flick, 2, 2, "#fff1c4");
  // Warm light on the left edge of the cape.
  for (let y = 84; y < 116; y += 2) {
    const half = 9 + Math.floor((y - 84) * 0.32);
    R(128 - half, y, 1, 1, "#9a4a4a");
  }
  vignette(0.55);
}

interface Region {
  x: number;
  draw: (x: number) => void;
}

const HORIZON = 58;

function village(x: number): void {
  R(x, HORIZON, 64, 86, "#4a7a38");
  R(x, HORIZON + 40, 64, 46, "#3f6b30");
  R(x + 26, HORIZON, 8, 86, "#b79b67");
  R(x, HORIZON + 50, 64, 6, "#b79b67");
  const houses: [number, number][] = [
    [x + 6, HORIZON + 14],
    [x + 44, HORIZON + 22],
    [x + 8, HORIZON + 58],
    [x + 42, HORIZON + 62],
  ];
  for (const [hx, hy] of houses) {
    R(hx, hy, 14, 9, "#8c7a5a");
    for (let i = 0; i < 6; i++) R(hx - 1 + i, hy - 6 + i, 16 - i * 2, 1, "#9c3a2a");
    R(hx + 5, hy + 3, 3, 6, "#4a3520");
    R(hx + 10, hy + 2, 3, 3, "#d9b25a");
  }
  for (const [tx, ty] of [[x + 20, HORIZON + 30], [x + 52, HORIZON + 46], [x + 12, HORIZON + 78]]) {
    R(tx + 2, ty + 6, 2, 4, "#5b3b20");
    E(tx + 3, ty + 3, 4, 4, "#2f6a35");
  }
}

function forest(x: number): void {
  R(x, HORIZON, 64, 86, "#254a26");
  for (let i = 0; i < 26; i++) {
    const tx = x + 3 + Math.floor(rnd(i, 21) * 58);
    const ty = HORIZON + 6 + Math.floor(rnd(i, 22) * 72);
    R(tx + 3, ty + 11, 2, 4, "#2a1a10");
    for (let k = 0; k < 4; k++) R(tx + 3 - k - 1, ty + k * 3, k * 2 + 3, 3, k % 2 ? "#17361d" : "#1d4426");
  }
}

function delta(x: number): void {
  R(x, HORIZON, 64, 86, "#58864a");
  const river = "#3a6ea5";
  for (let y = 0; y < 86; y++) {
    const a = 18 + Math.floor(8 * Math.sin(y / 9));
    const b = 42 + Math.floor(7 * Math.sin(y / 7 + 2));
    R(x + a, HORIZON + y, 5, 1, river);
    if (y > 20) R(x + b, HORIZON + y, 4, 1, river);
    if (y > 40 && y < 70) R(x + a + 5, HORIZON + y, Math.max(0, b - a - 5), 1, y % 5 === 0 ? "#5a8ec2" : river);
  }
  for (const [bx, by] of [[x + 20, HORIZON + 22], [x + 42, HORIZON + 50]]) {
    R(bx - 4, by, 14, 3, "#8a5a2a");
    R(bx - 4, by + 3, 14, 1, "#5a3a1a");
  }
  for (const [tx, ty] of [[x + 6, HORIZON + 40], [x + 52, HORIZON + 14], [x + 30, HORIZON + 72]]) {
    E(tx + 3, ty + 3, 4, 4, "#2f6a35");
  }
}

function mountains(x: number): void {
  R(x, HORIZON, 64, 86, "#5a5e6b");
  const peaks: [number, number, number][] = [
    [x + 14, HORIZON + 38, 22],
    [x + 44, HORIZON + 30, 26],
    [x + 28, HORIZON + 70, 24],
    [x + 54, HORIZON + 80, 18],
  ];
  for (const [px, py, h] of peaks) {
    for (let i = 0; i < h; i++) {
      const half = Math.floor(i * 0.7);
      R(px - half, py - h + i, half * 2 + 1, 1, "#8a8f9c");
      R(px - half, py - h + i, Math.floor(half * 0.8), 1, "#6d7280");
      if (i < 6) R(px - Math.floor(i * 0.55), py - h + i, Math.floor(i * 1.1) + 1, 1, "#f1f3f8");
    }
  }
}

const REGIONS: Region[] = [
  { x: 0, draw: village },
  { x: 64, draw: forest },
  { x: 128, draw: delta },
  { x: 192, draw: mountains },
];

function land(): void {
  for (const r of REGIONS) r.draw(r.x);
  // Haze where the land meets the sky.
  for (let i = 0; i < 10; i++) {
    c.fillStyle = `rgba(44,36,56,${0.6 - i * 0.06})`;
    c.fillRect(0, HORIZON + i, SCENE_W, 1);
  }
}

/** A cloud with angry eyes; `size` scales it, `alpha` dims it. */
function angryCloud(cx: number, cy: number, size: number, t: number, alpha: number): void {
  c.save();
  c.globalAlpha = alpha;
  const rx = Math.round(34 * size);
  const ry = Math.round(14 * size);
  E(cx, cy, rx, ry, "#1d1a2b");
  E(cx - rx * 0.55, cy + 2, Math.round(rx * 0.55), Math.round(ry * 0.8), "#22203a");
  E(cx + rx * 0.55, cy + 2, Math.round(rx * 0.55), Math.round(ry * 0.8), "#22203a");
  E(cx, cy - ry * 0.4, Math.round(rx * 0.6), Math.round(ry * 0.8), "#2b2744");
  const blink = (t + Math.floor(cx)) % 75 < 3;
  for (const dx of [-1, 1]) {
    const ex = cx + dx * Math.round(10 * size);
    const ey = cy + 1;
    if (blink) {
      R(ex - 4, ey, 9, 1, "#f2b84a");
    } else {
      E(ex, ey, Math.round(5 * size), Math.round(3 * size) + 1, "#f6e7a8");
      const look = Math.round(Math.sin(t * 0.05) * 1.5);
      R(ex - 1 + look, ey - 1, 3, 3, "#b3201c");
    }
    // Angry brow, slanting down toward the middle.
    for (let i = 0; i < 8; i++) {
      R(ex + dx * 4 - dx * i, ey - 7 + Math.floor(i * 0.5), 2, 2, "#0a0813");
    }
  }
  c.restore();
}

/** Scene 2: dark clouds with angry eyes over the four free regions. */
function eyes(t: number): void {
  skyBands(["#1a1626", "#201a2e", "#262035", "#2c2438"], HORIZON + 8);
  land();
  // Faint red gaze from each cloud.
  for (const cx of [48, 128, 208]) {
    for (let y = 0; y < 60; y++) {
      const half = 8 + Math.floor(y * 0.5);
      R(cx - half, 34 + y, half * 2, 1, "rgba(200,50,50,0.045)");
    }
  }
  angryCloud(46, 20, 1, t, 1);
  angryCloud(128, 14, 1.2, t + 20, 1);
  angryCloud(210, 22, 1, t + 40, 1);
  if (t % 90 < 2) {
    c.fillStyle = "rgba(200,190,255,0.12)";
    c.fillRect(0, 0, SCENE_W, 56);
  }
  vignette(0.35);
}

function person(x: number, y: number, col: string, shiver: number): void {
  const px = x + shiver;
  R(px + 1, y, 4, 4, "#c8b8a8");
  R(px, y + 4, 6, 7, col);
  R(px - 1, y + 5, 1, 5, col);
  R(px + 6, y + 5, 1, 5, col);
  R(px + 1, y + 11, 2, 3, "#3a3a4a");
  R(px + 3, y + 11, 2, 3, "#3a3a4a");
}

/** Scene 3: everyone is frozen with fear. */
function frozen(t: number): void {
  skyBands(["#1a1626", "#201a2e", "#262035", "#2c2438"], HORIZON + 8);
  land();
  c.fillStyle = "rgba(40,50,90,0.38)";
  c.fillRect(0, HORIZON, SCENE_W, 86);
  const spots: [number, number][] = [
    [18, 84], [40, 104], [8, 120],
    [74, 76], [96, 98], [112, 124],
    [140, 70], [160, 110], [182, 90],
    [200, 86], [226, 104], [210, 126],
  ];
  const cols = ["#7d8aa8", "#8a7da8", "#7da895", "#a89a7d"];
  spots.forEach(([x, y], i) => {
    const shiver = Math.floor(t / 3 + i * 5) % 17 === 0 ? 1 : 0;
    person(x, y, cols[i % cols.length], shiver);
    // Frost glints.
    if ((t + i * 7) % 24 < 2) R(x + 6, y + 1, 1, 1, "#e8f4ff");
  });
  angryCloud(46, 14, 0.7, t, 0.55);
  angryCloud(128, 10, 0.8, t + 20, 0.55);
  angryCloud(210, 14, 0.7, t + 40, 0.55);
  vignette(0.45);
}

let offscreen: HTMLCanvasElement | null = null;
/** The last scene's village is built once: a new level every frame put the leprechaun somewhere new each time. */
let sceneState: ReturnType<typeof newLevel> | null = null;

/** Scene 4: the quiet village entrance where the game begins. */
function you(t: number): void {
  if (!offscreen) {
    offscreen = document.createElement("canvas");
    offscreen.width = 256;
    offscreen.height = 256;
  }
  const octx = offscreen.getContext("2d");
  if (octx) {
    if (!sceneState) sceneState = newLevel(1);
    const st = sceneState;
    st.tick = t;
    drawScene(octx, st, { shroud: true, beacon: false });
    c.imageSmoothingEnabled = false;
    c.drawImage(offscreen, 0, 80, 256, 144, 0, 0, 256, 144);
  }
  vignette(0.3);
}

const SCENES: Record<PrologueScene["id"], (t: number) => void> = {
  king,
  eyes,
  frozen,
  you,
};

/** Draw one prologue scene at animation frame t. */
export function drawPrologueScene(
  ctx: CanvasRenderingContext2D,
  id: PrologueScene["id"],
  t: number,
): void {
  c = ctx;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, SCENE_W, SCENE_H);
  SCENES[id](t);
}
