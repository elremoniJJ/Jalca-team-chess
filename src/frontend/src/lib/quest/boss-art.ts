/**
 * Pixel scenes for the boss fights, drawn in code on a 384x216 canvas like the
 * death scenes. Each scene is a function of the animation frame `t` (about 10
 * per second). Peon Jalca's scenes are set in the village square.
 */
import { SPRITES } from "../sprites";

export const BOSS_W = 384;
export const BOSS_H = 216;

/** The moments of a boss fight that have a picture. */
export type BossSceneId = "start" | "resign" | "mate" | "draw" | "win";

/** The bosses that have scenes so far. */
export type BossArtId = "peon" | "sir" | "saint" | "juggernaut" | "lady" | "unchained";

/** Level number to the boss that has art, or null. */
export function bossArtFor(level: number): BossArtId | null {
  const ids: BossArtId[] = ["peon", "sir", "saint", "juggernaut", "lady", "unchained"];
  return ids[level - 1] ?? null;
}

let c: CanvasRenderingContext2D;
/** The boss being drawn, and the scale of its sprite. */
let B: BossArtId = "peon";
let BS = 6;
const GY = 152;

function R(x: number, y: number, w: number, h: number, col: string): void {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function E(cx: number, cy: number, rx: number, ry: number, col: string): void {
  c.fillStyle = col;
  for (let y = -ry; y <= ry; y++) {
    const half = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
    c.fillRect(Math.round(cx - half), Math.round(cy + y), half * 2 + 1, 1);
  }
}

type Pt = [number, number];
function P(pts: Pt[], col: string): void {
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(Math.round(pts[0][0]), Math.round(pts[0][1]));
  for (let i = 1; i < pts.length; i++) c.lineTo(Math.round(pts[i][0]), Math.round(pts[i][1]));
  c.closePath();
  c.fill();
}

function rnd(a: number, b = 0): number {
  let x = (a * 374761393 + b * 668265263) | 0;
  x = ((x ^ (x >> 13)) * 1274126177) | 0;
  return ((x ^ (x >> 16)) >>> 0) / 4294967295;
}

function bands(cols: string[], height: number): void {
  const band = Math.ceil(height / cols.length);
  cols.forEach((col, i) => R(0, i * band, BOSS_W, band + 1, col));
}

/* ---------------------------------------------------------------- */
/* The village square (Peon Jalca's setting)                         */
/* ---------------------------------------------------------------- */

function cottage(x: number, base: number, w: number, wall: string, roof: string, seed: number, t: number): void {
  R(x, base - 22, w, 22, wall);
  R(x, base - 22, w, 2, "rgba(255,255,255,.25)");
  R(x, base - 3, w, 3, "rgba(0,0,0,.18)");
  // Thatched roof, a stack of shrinking rows.
  const rows = 11;
  for (let i = 0; i < rows; i++) {
    const inset = Math.floor((i * (w / 2 + 6)) / rows);
    R(x - 6 + inset, base - 22 - i * 2 - 2, w + 12 - inset * 2, 2, i % 2 ? roof : "#b0842f");
  }
  // Door and window with a warm light.
  R(x + w / 2 - 4, base - 14, 8, 14, "#5a3a20");
  R(x + w / 2 - 4, base - 14, 8, 2, "#3e2814");
  R(x + w / 2 + 2, base - 7, 1, 1, "#e3b341");
  const lit = rnd(seed, 7) > 0.3;
  R(x + 4, base - 17, 7, 7, "#3e2814");
  R(x + 5, base - 16, 5, 5, lit ? "#f6d77a" : "#7aa3c4");
  R(x + 7, base - 16, 1, 5, "#3e2814");
  R(x + 5, base - 14, 5, 1, "#3e2814");
  // Chimney and drifting smoke.
  R(x + w - 9, base - 38, 5, 9, "#8a6a58");
  for (let k = 0; k < 3; k++) {
    const ph = (t * 0.6 + k * 9 + seed * 5) % 28;
    E(x + w - 6 + Math.sin((ph + seed) / 4) * 3, base - 40 - ph, 3 + ph / 9, 2 + ph / 12, `rgba(235,235,240,${0.55 - ph / 60})`);
  }
}

function tree(x: number, base: number, size: number): void {
  R(x - 1, base - size, 3, size, "#5b3b20");
  E(x, base - size - 4, 8 + size / 4, 8 + size / 5, "#2f6a35");
  E(x - 3, base - size - 6, 5, 5, "#3f8a45");
  E(x + 4, base - size - 2, 5, 4, "#276030");
}

function villageBackdrop(t: number): void {
  bands(["#86c2ea", "#9ccdee", "#b3d8f0", "#cde5f3", "#e7efdc", "#f3eecd"], 112);
  // Sun with a soft halo.
  E(322, 36, 22, 22, "rgba(255,244,190,.25)");
  E(322, 36, 15, 15, "#fff3b0");
  E(322, 36, 11, 11, "#ffe678");
  // Clouds drift slowly.
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 118 + t * 0.18) % 470) - 40;
    const cy = 16 + (i % 3) * 14;
    E(cx, cy, 20, 6, "rgba(255,255,255,.85)");
    E(cx - 10, cy + 2, 12, 5, "rgba(255,255,255,.85)");
    E(cx + 12, cy + 2, 13, 5, "rgba(255,255,255,.85)");
  }
  // Far hills.
  for (let i = 0; i < 8; i++) E(30 + i * 54, 112, 46, 20 + (i % 3) * 4, i % 2 ? "#8fb98a" : "#7faa7c");
  // Grass.
  R(0, 110, BOSS_W, 106, "#5b9a47");
  R(0, 124, BOSS_W, 92, "#4f8d3d");
  R(0, 160, BOSS_W, 56, "#467f36");
  for (let i = 0; i < 160; i++) {
    const gx = Math.floor(rnd(i, 1) * BOSS_W);
    const gy = 112 + Math.floor(rnd(i, 2) * 100);
    R(gx, gy, 1, 2, rnd(i, 3) > 0.5 ? "#6fb25a" : "#3a7030");
  }
  // The houses along the back.
  cottage(10, 124, 46, "#e9d9b4", "#c99a3c", 1, t);
  cottage(70, 120, 38, "#dccaa0", "#bd8a30", 2, t);
  cottage(268, 120, 40, "#e6d3ac", "#c4943a", 3, t);
  cottage(324, 126, 52, "#e2cfa6", "#b98530", 4, t);
  // Trees and a well.
  tree(122, 126, 16);
  tree(254, 124, 18);
  tree(8, 160, 26);
  tree(374, 162, 24);
  // Well.
  R(166, 100, 3, 16, "#5b3b20");
  R(218, 100, 3, 16, "#5b3b20");
  R(164, 98, 58, 3, "#7a4a24");
  P([[162, 98], [193, 88], [224, 98]], "#a6492e");
  R(176, 112, 34, 14, "#8d8a84");
  R(176, 112, 34, 3, "#b4b1a9");
  for (let i = 0; i < 5; i++) R(177 + i * 7, 118 + (i % 2) * 3, 5, 3, "#77746e");
  // Bunting between the posts, swaying a little.
  R(96, 80, 3, 46, "#6b4a2a");
  R(290, 80, 3, 46, "#6b4a2a");
  const flags = ["#d8362e", "#f5c422", "#2fa59a", "#4a63c8", "#f08a3c"];
  for (let i = 0; i < 24; i++) {
    const fx = 100 + i * 8;
    const sag = Math.sin((i / 23) * Math.PI) * 10;
    const sway = Math.sin(t / 5 + i / 2) * 1.2;
    R(fx, 84 + sag, 1, 1, "#444");
    P([[fx, 85 + sag], [fx + 6, 85 + sag], [fx + 3 + sway, 92 + sag]], flags[i % flags.length]);
  }
  // The plaza: a ring of pale cobbles.
  E(192, 176, 150, 28, "#a89b82");
  E(192, 176, 140, 24, "#bfb299");
  for (let i = 0; i < 80; i++) {
    const a = rnd(i, 9) * Math.PI * 2;
    const rr = Math.sqrt(rnd(i, 10));
    R(192 + Math.cos(a) * 130 * rr, 176 + Math.sin(a) * 21 * rr, 4, 2, rnd(i, 11) > 0.5 ? "#a99c83" : "#cdc1a8");
  }
  // A hen pecking at the corner.
  const peck = Math.floor(t / 4) % 3 === 0 ? 2 : 0;
  R(336, 186, 9, 6, "#f1ece0");
  R(344, 183 + peck, 3, 4, "#f1ece0");
  R(346, 183 + peck, 2, 1, "#d8362e");
  R(347, 185 + peck, 2, 1, "#f0a03c");
  R(338, 192, 1, 3, "#f0a03c");
  R(342, 192, 1, 3, "#f0a03c");
}

/** Villagers watching from behind the table. */
function villagers(t: number, cheer: boolean): void {
  const cols = ["#7d8aa8", "#a88a7d", "#7da895", "#a89a5d", "#8a7da8", "#c86a6a"];
  const spots: Pt[] = [[44, 134], [102, 140], [150, 130], [236, 132], [282, 140], [338, 134]];
  spots.forEach(([x, y], i) => {
    const hop = cheer ? Math.abs(Math.sin(t / 2.2 + i * 1.3)) * 6 : 0;
    const yy = y - hop;
    R(x, yy + 2, 8, 9, cols[i]);
    R(x + 1, yy - 6, 6, 8, "#e3c29c");
    R(x + 1, yy - 7, 6, 3, rnd(i, 4) > 0.5 ? "#4a2e18" : "#8a6a3a");
    R(x + 2, yy + 11, 2, 5, "#3a3a4a");
    R(x + 5, yy + 11, 2, 5, "#3a3a4a");
    if (cheer) {
      R(x - 2, yy - 2, 2, 7, cols[i]);
      R(x + 8, yy - 2, 2, 7, cols[i]);
    } else {
      R(x - 1, yy + 3, 1, 6, cols[i]);
      R(x + 8, yy + 3, 1, 6, cols[i]);
    }
  });
}


/* ---------------------------------------------------------------- */
/* The other settings, one per level                                 */
/* ---------------------------------------------------------------- */

function glowDot(x: number, y: number, r: number, col: string): void {
  E(x, y, r * 2, r * 2, col.replace("A", "0.12"));
  E(x, y, r, r, col.replace("A", "0.35"));
  R(x, y, 1, 1, col.replace("A", "1"));
}

function forestBackdrop(t: number): void {
  bands(["#1d4a46", "#235449", "#2a6150", "#33705a", "#3e7e5f", "#4a8c64"], 118);
  // Light shafts shimmering through the leaves.
  for (let i = 0; i < 5; i++) {
    const x = 20 + i * 80;
    const a = 0.05 + 0.04 * Math.sin(t / 9 + i);
    P([[x, 0], [x + 26, 0], [x + 96, 150], [x + 52, 150]], `rgba(255,244,170,${a})`);
  }
  // Far trunks.
  for (let i = 0; i < 16; i++) R(i * 25 + rnd(i, 21) * 10, 30, 5, 100, i % 2 ? "#1a3d38" : "#214a42");
  R(0, 118, BOSS_W, 98, "#3a6e3a");
  R(0, 140, BOSS_W, 76, "#33632f");
  R(0, 178, BOSS_W, 38, "#2c572a");
  for (let i = 0; i < 170; i++) {
    R(rnd(i, 22) * BOSS_W, 120 + rnd(i, 23) * 96, 1, 2, rnd(i, 24) > 0.5 ? "#5b9a4a" : "#26502a");
  }
  // Big trees at the sides, with canopies that nearly reach the top.
  for (const [tx, w] of [[18, 22], [118, 14], [268, 14], [366, 22]] as Pt[]) {
    R(tx - w / 2, 20, w, 120, "#4a2f1c");
    R(tx - w / 2, 20, 3, 120, "#6a4528");
    R(tx + w / 2 - 3, 20, 3, 120, "#33200f");
    E(tx, 18, 34, 18, "#245c2c");
    E(tx - 14, 26, 20, 12, "#2f7236");
    E(tx + 16, 24, 20, 10, "#1f5026");
  }
  // Ferns and mushrooms.
  for (let i = 0; i < 12; i++) {
    const fx = 8 + i * 32 + rnd(i, 25) * 12;
    const fy = 118 + rnd(i, 26) * 8;
    for (let k = -3; k <= 3; k++) R(fx + k * 2, fy - 7 + Math.abs(k), 1, 7 - Math.abs(k), "#58a04a");
  }
  for (const [mx, my] of [[44, 150], [326, 158], [96, 186], [350, 190]] as Pt[]) {
    R(mx, my, 2, 4, "#efe6cf");
    E(mx + 1, my, 4, 3, "#c4382e");
    R(mx - 1, my - 1, 1, 1, "#fff");
    R(mx + 2, my - 2, 1, 1, "#fff");
  }
  // The clearing: a ring of fallen leaves.
  E(192, 176, 150, 28, "#6f5430");
  E(192, 176, 140, 24, "#87683a");
  for (let i = 0; i < 90; i++) {
    const a = rnd(i, 29) * Math.PI * 2;
    const rr = Math.sqrt(rnd(i, 30));
    R(192 + Math.cos(a) * 130 * rr, 176 + Math.sin(a) * 21 * rr, 3, 2, ["#c8832e", "#a8642a", "#d8a43a"][i % 3]);
  }
  // Fireflies.
  for (let i = 0; i < 16; i++) {
    const fx = (rnd(i, 31) * BOSS_W + Math.sin(t / 12 + i) * 14 + BOSS_W) % BOSS_W;
    const fy = 60 + rnd(i, 32) * 110 + Math.cos(t / 10 + i * 2) * 8;
    if (Math.sin(t / 5 + i * 1.7) > -0.2) glowDot(fx, fy, 1, "rgba(255,240,120,A)");
  }
}

function deltaBackdrop(t: number): void {
  bands(["#f4a77e", "#f7b98a", "#fac99a", "#fddaae", "#c2e0e6", "#a0d0dc"], 104);
  // Low sun over the water.
  E(96, 92, 30, 30, "rgba(255,226,160,.35)");
  E(96, 92, 18, 18, "#fff0b8");
  E(96, 92, 14, 14, "#ffd978");
  for (let i = 0; i < 3; i++) E(250 + i * 50 + Math.sin(t / 30 + i) * 6, 34 + i * 7, 22, 5, "rgba(255,255,255,.55)");
  // Far shore with palms.
  R(0, 98, BOSS_W, 8, "#3f7a52");
  for (const px of [30, 90, 250, 310, 358]) {
    R(px, 70, 2, 30, "#5a3a20");
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const sway = Math.sin(t / 8 + px) * 2;
      for (let j = 1; j <= 9; j++) R(px + 1 + Math.cos(a) * j * 1.5, 70 + Math.sin(a) * j * 0.8 + j * j * 0.05 + sway * (j / 9), 2, 1, "#2f7a3a");
    }
  }
  // Water with a shimmering path of ripples.
  R(0, 104, BOSS_W, 56, "#4fa6bd");
  R(0, 128, BOSS_W, 32, "#3d92ab");
  for (let i = 0; i < 46; i++) {
    const x = (rnd(i, 41) * BOSS_W + t * (0.25 + rnd(i, 42))) % BOSS_W;
    const y = 106 + rnd(i, 43) * 50;
    R(x, y, 5 + rnd(i, 44) * 8, 1, i % 3 ? "rgba(255,255,255,.35)" : "rgba(255,226,160,.5)");
  }
  // Stilt houses.
  for (const [hx, hw] of [[26, 40], [316, 44]] as Pt[]) {
    R(hx + 4, 118, 2, 14, "#5a3a20");
    R(hx + hw - 6, 118, 2, 14, "#5a3a20");
    R(hx, 100, hw, 18, "#b98a52");
    R(hx, 100, hw, 2, "#d8aa6a");
    P([[hx - 4, 100], [hx + hw / 2, 84], [hx + hw + 4, 100]], "#6a8a6a");
    R(hx + 6, 106, 8, 8, "#3e2814");
    R(hx + 7, 107, 6, 6, "#f6d77a");
    R(hx + hw - 14, 106, 8, 12, "#5a3a20");
  }
  // Sampans with fishermen in conical hats.
  for (const [bx, ph] of [[132, 0], [260, 2.5]] as Pt[]) {
    const bob = Math.round(Math.sin(t / 10 + ph) * 1.5);
    const by = 128 + bob;
    P([[bx - 24, by], [bx + 24, by], [bx + 18, by + 7], [bx - 18, by + 7]], "#3a5a8a");
    R(bx - 24, by, 48, 2, "#e0c070");
    R(bx - 3, by - 14, 6, 14, "#8a5a8a");
    R(bx - 3, by - 20, 6, 6, "#f1c9a0");
    P([[bx - 9, by - 19], [bx, by - 28], [bx + 9, by - 19]], "#e8d27a");
    R(bx + 3, by - 12, 14, 1, "#5a3a20");
  }
  // Ducks.
  for (let i = 0; i < 4; i++) {
    const dx = (60 + i * 90 + t * (0.2 + i * 0.05)) % (BOSS_W + 20);
    const dy = 140 + (i % 2) * 8 + Math.round(Math.sin(t / 7 + i) * 1);
    E(dx, dy, 5, 3, "#f4f0e0");
    E(dx + 4, dy - 3, 2, 2, "#2f7a3a");
    R(dx + 6, dy - 3, 2, 1, "#f0a03c");
  }
  // The wooden jetty.
  P([[10, 150], [374, 150], [BOSS_W, BOSS_H], [0, BOSS_H]], "#9a6a3a");
  P([[10, 150], [374, 150], [378, 156], [6, 156]], "#c08a52");
  for (let i = 1; i < 18; i++) {
    const fx = i / 18;
    P([[10 + fx * 364, 156], [11 + fx * 364, 156], [fx * 384 + 1, BOSS_H], [fx * 384, BOSS_H]], "#6e4a26");
  }
  for (let i = 0; i < 70; i++) R(rnd(i, 45) * BOSS_W, 158 + rnd(i, 46) * 58, 4, 1, "#7c5430");
  for (const px of [18, 366]) {
    R(px, 138, 5, 24, "#5a3a20");
    R(px - 1, 136, 7, 3, "#7a4a24");
  }
}

function mountainBackdrop(t: number): void {
  bands(["#9cc2e6", "#b3d1ec", "#c8dff1", "#dde9f4", "#ecf2f8", "#f6f8fb"], 118);
  // Far snowy peaks.
  const peak = (cx: number, top: number, w: number, base: string, snow: string): void => {
    P([[cx - w, 124], [cx, top], [cx + w, 124]], base);
    P([[cx - w * 0.34, top + (124 - top) * 0.34], [cx, top], [cx + w * 0.34, top + (124 - top) * 0.34], [cx + w * 0.14, top + (124 - top) * 0.28], [cx, top + (124 - top) * 0.4], [cx - w * 0.14, top + (124 - top) * 0.3]], snow);
  };
  peak(70, 30, 90, "#8aa4c4", "#ffffff");
  peak(210, 14, 110, "#7c98ba", "#ffffff");
  peak(340, 34, 90, "#8aa4c4", "#ffffff");
  peak(150, 54, 80, "#6f8aae", "#f2f6fb");
  peak(290, 58, 76, "#6f8aae", "#f2f6fb");
  // Mist drifting between the peaks.
  for (let i = 0; i < 4; i++) {
    const mx = ((i * 126 + t * 0.35) % 520) - 60;
    E(mx, 96 + (i % 2) * 8, 50, 6, "rgba(255,255,255,.65)");
  }
  // A circling eagle.
  const ea = t / 22;
  const ex = 192 + Math.cos(ea) * 120;
  const ey = 40 + Math.sin(ea * 2) * 10;
  const flap = Math.floor(t / 3) % 2;
  R(ex - 6, ey + flap, 5, 1, "#2a2a30");
  R(ex + 1, ey + flap, 5, 1, "#2a2a30");
  R(ex - 1, ey + 1, 3, 1, "#2a2a30");
  // Rock and snow.
  R(0, 118, BOSS_W, 98, "#7a7d88");
  R(0, 140, BOSS_W, 76, "#6c6f7a");
  R(0, 180, BOSS_W, 36, "#5e616c");
  for (let i = 0; i < 120; i++) R(rnd(i, 51) * BOSS_W, 120 + rnd(i, 52) * 96, 2 + rnd(i, 53) * 4, 1, rnd(i, 54) > 0.5 ? "#8c8f9a" : "#50535e");
  for (const [sx, sw] of [[0, 60], [320, 64], [140, 40]] as Pt[]) {
    E(sx + sw / 2, 120, sw / 2, 5, "#f2f6fb");
  }
  // Dark pines on the ledge.
  for (const [tx, th] of [[20, 44], [48, 34], [336, 40], [364, 50]] as Pt[]) {
    R(tx - 1, 126, 3, 12, "#3e2a1a");
    for (let k = 0; k < 4; k++) P([[tx - 12 + k * 2, 130 - k * (th / 5)], [tx, 130 - th + k * 0], [tx + 12 - k * 2, 130 - k * (th / 5)]], k % 2 ? "#1f4a30" : "#265a38");
    P([[tx - 8, 112], [tx, 112 - th * 0.5], [tx + 8, 112]], "#e8eef4");
  }
  // The ledge itself.
  E(192, 176, 150, 28, "#8a8c96");
  E(192, 176, 140, 24, "#a4a6b0");
  for (let i = 0; i < 70; i++) {
    const a = rnd(i, 55) * Math.PI * 2;
    const rr = Math.sqrt(rnd(i, 56));
    R(192 + Math.cos(a) * 130 * rr, 176 + Math.sin(a) * 21 * rr, 4, 2, rnd(i, 57) > 0.5 ? "#94969f" : "#b8bac4");
  }
  // Light snow falling.
  for (let i = 0; i < 46; i++) {
    const sx = (rnd(i, 58) * BOSS_W + Math.sin(t / 8 + i) * 8 + BOSS_W) % BOSS_W;
    const sy = (t * (0.9 + rnd(i, 59)) + rnd(i, 60) * 216) % 216;
    R(sx, sy, 1 + (i % 3 === 0 ? 1 : 0), 1 + (i % 3 === 0 ? 1 : 0), "rgba(255,255,255,.9)");
  }
}

function palaceBackdrop(t: number): void {
  bands(["#e9dcc4", "#eee2cc", "#f2e8d4", "#f4ecda", "#efe4cd", "#e6d8be"], 124);
  // Tall windows with golden light.
  for (const wx of [58, 172, 286]) {
    R(wx - 2, 18, 52, 82, "#c9a85a");
    R(wx, 24, 48, 76, "#9fd0ee");
    E(wx + 24, 26, 24, 12, "#9fd0ee");
    R(wx, 24, 48, 60, "#b5dcf2");
    R(wx + 23, 14, 2, 86, "#c9a85a");
    R(wx, 56, 48, 2, "#c9a85a");
    P([[wx + 4, 100], [wx + 44, 100], [wx + 90, 190], [wx + 30, 190]], `rgba(255,236,160,${0.1 + 0.03 * Math.sin(t / 10 + wx)})`);
  }
  // Columns.
  for (const cx of [16, 130, 244, 358]) {
    R(cx, 10, 16, 112, "#f8f3e6");
    R(cx, 10, 3, 112, "#ffffff");
    R(cx + 12, 10, 4, 112, "#d6cfbd");
    R(cx - 3, 8, 22, 5, "#e4dccb");
    R(cx - 3, 118, 22, 6, "#e4dccb");
  }
  // Red banners.
  for (const bx of [108, 222, 336]) {
    const sway = Math.round(Math.sin(t / 12 + bx) * 1);
    R(bx - 1, 36, 14, 2, "#c9a85a");
    P([[bx, 38], [bx + 12, 38], [bx + 12 + sway, 76], [bx + 6, 70], [bx + sway, 76]], "#a3202c");
    R(bx + 5, 46, 2, 10, "#e3b341");
  }
  // The chandelier.
  const cs = Math.round(Math.sin(t / 14) * 3);
  R(192, 0, 1, 18, "#8a7a5a");
  E(192 + cs, 22, 22, 4, "#d9b24a");
  R(170 + cs, 22, 44, 2, "#f2d878");
  for (let k = -3; k <= 3; k++) {
    R(192 + cs + k * 6, 14, 2, 8, "#fff7d6");
    if (Math.floor(t / 2 + k) % 3) R(192 + cs + k * 6, 11, 2, 3, "#ffb830");
  }
  // Marble floor, tiles growing toward the viewer.
  R(0, 122, BOSS_W, 94, "#d6d0c4");
  let y = 122;
  let row = 0;
  while (y < BOSS_H) {
    const h = 5 + row * 2.6;
    const tw = 20 + row * 8;
    for (let x = -((row * 7) % tw); x < BOSS_W; x += tw) {
      if ((Math.floor((x + 200) / tw) + row) % 2) R(x, y, tw, h, "#8d8a98");
    }
    y += h;
    row++;
  }
  P([[150, 122], [234, 122], [310, BOSS_H], [74, BOSS_H]], "#a3202c");
  P([[150, 122], [154, 122], [80, BOSS_H], [74, BOSS_H]], "#e3b341");
  P([[230, 122], [234, 122], [310, BOSS_H], [306, BOSS_H]], "#e3b341");
}

function dungeonBackdrop(t: number): void {
  R(0, 0, BOSS_W, BOSS_H, "#23232e");
  // Bricks.
  for (let y = 0; y < 130; y += 10) {
    const off = (y / 10) % 2 ? 0 : 12;
    R(0, y, BOSS_W, 1, "#171720");
    for (let x = -off; x < BOSS_W; x += 24) {
      R(x, y, 1, 10, "#171720");
      if (rnd(x, y) > 0.8) R(x + 2, y + 2, 20, 6, "#2b2b38");
    }
  }
  // Two barred cells with eyes in the dark.
  for (const cx of [14, 88]) {
    R(cx, 38, 56, 80, "#0c0c12");
    R(cx - 2, 36, 60, 3, "#3a3a44");
    R(cx - 2, 116, 60, 3, "#3a3a44");
    if (Math.floor(t / 14 + cx) % 5 !== 0) {
      R(cx + 18, 76, 3, 2, "#ff4d4d");
      R(cx + 32, 76, 3, 2, "#ff4d4d");
    }
    for (let b = 0; b < 6; b++) R(cx + b * 11, 38, 3, 80, "#4a4a56");
  }
  // Hanging chains.
  for (const hx of [160, 236]) {
    for (let k = 0; k < 14; k++) R(hx + (k % 2), k * 5, 2, 4, "#5a5a66");
    R(hx - 2, 70, 6, 6, "#5a5a66");
  }
  // Torches with flickering light.
  for (const tx of [150, 262]) {
    const f = Math.floor(t / 2) % 3;
    E(tx, 62, 52, 40, `rgba(255,150,60,${0.07 + f * 0.015})`);
    E(tx, 62, 30, 24, "rgba(255,170,70,.12)");
    R(tx - 1, 66, 3, 14, "#4a2a14");
    R(tx - 3, 64, 7, 3, "#6a6a74");
    P([[tx - 3, 64], [tx, 50 - f], [tx + 4, 64]], "#ff7a1a");
    P([[tx - 1, 64], [tx, 56 - f], [tx + 2, 64]], "#ffd23f");
  }
  // The stone throne, with a skull on top.
  P([[272, 138], [276, 40], [362, 40], [366, 138]], "#3c3c4a");
  P([[284, 138], [288, 52], [350, 52], [354, 138]], "#2c2c38");
  R(266, 100, 14, 38, "#4a4a58");
  R(358, 100, 14, 38, "#4a4a58");
  R(276, 38, 86, 4, "#5a5a68");
  P([[300, 52], [338, 52], [338, 130], [300, 130]], "#7a1e2a");
  E(319, 32, 9, 8, "#e8e4d4");
  R(314, 31, 3, 3, "#14141a");
  R(321, 31, 3, 3, "#14141a");
  R(316, 38, 7, 2, "#14141a");
  // Floor slabs.
  R(0, 126, BOSS_W, 90, "#33333f");
  for (let y = 126; y < BOSS_H; y += 14) {
    R(0, y, BOSS_W, 1, "#22222c");
    for (let x = ((y / 14) % 2) * 20; x < BOSS_W; x += 40) R(x, y, 1, 14, "#22222c");
  }
  E(192, 176, 150, 28, "#3c3c4a");
  E(192, 176, 140, 24, "#46465a");
  // Cobwebs and bones.
  for (let k = 0; k < 7; k++) R(0, k * 4, 28 - k * 3, 1, "rgba(255,255,255,.18)");
  R(40, 196, 14, 3, "#e8e4d4");
  E(60, 196, 4, 3, "#e8e4d4");
  // Bats.
  for (let i = 0; i < 3; i++) {
    const bx = (i * 140 + t * 2.2) % (BOSS_W + 40) - 20;
    const by = 14 + i * 12 + Math.sin(t / 4 + i) * 6;
    const fl = Math.floor(t / 2 + i) % 2;
    R(bx - 5, by + fl * 2, 4, 1, "#15151c");
    R(bx + 1, by + fl * 2, 4, 1, "#15151c");
    R(bx - 1, by + 1, 2, 2, "#15151c");
  }
}

function backdrop(t: number): void {
  switch (B) {
    case "sir":
      return forestBackdrop(t);
    case "saint":
      return deltaBackdrop(t);
    case "juggernaut":
      return mountainBackdrop(t);
    case "lady":
      return palaceBackdrop(t);
    case "unchained":
      return dungeonBackdrop(t);
    default:
      return villageBackdrop(t);
  }
}

/** Who watches from behind the table. */
function audience(t: number, cheer: boolean): void {
  const hop = (i: number): number => (cheer ? Math.abs(Math.sin(t / 2.2 + i * 1.3)) * 6 : 0);
  if (B === "peon") return villagers(t, cheer);
  if (B === "sir") {
    // Forest folk: rabbits, a fox and an owl on a stump.
    for (const [x, y] of [[56, 150], [100, 156], [296, 152]] as Pt[]) {
      const yy = y - hop(x);
      E(x, yy, 6, 4, "#d8d0c0");
      E(x + 5, yy - 3, 3, 3, "#d8d0c0");
      R(x + 4, yy - 10, 2, 7, "#d8d0c0");
      R(x + 7, yy - 9, 2, 6, "#d8d0c0");
      R(x + 5, yy - 4, 1, 1, "#222");
      E(x - 6, yy, 2, 2, "#fff");
    }
    const fy = 150 - hop(3);
    E(340, fy, 9, 5, "#d8782e");
    E(348, fy - 3, 4, 4, "#d8782e");
    P([[346, fy - 6], [348, fy - 12], [351, fy - 6]], "#d8782e");
    R(351, fy - 2, 3, 2, "#f4f0e0");
    R(330, fy + 2, 12, 3, "#f4f0e0");
    R(236, 128, 14, 22, "#6a4528");
    R(234, 126, 18, 4, "#8a5a32");
    const ow = 120 - hop(5);
    E(243, ow + 16, 6, 8, "#8a6a4a");
    E(243, ow + 10, 6, 5, "#a8845a");
    R(240, ow + 9, 2, 2, "#ffe066");
    R(245, ow + 9, 2, 2, "#ffe066");
    R(243, ow + 12, 1, 2, "#e08a2a");
    return;
  }
  if (B === "saint") {
    // Boat people with conical hats.
    for (const [x, y] of [[44, 164], [96, 172], [286, 170], [340, 164]] as Pt[]) {
      const yy = y - hop(x);
      R(x, yy + 2, 8, 12, x % 2 ? "#7a4a8a" : "#3a6a4a");
      R(x + 1, yy - 5, 6, 7, "#e3c29c");
      P([[x - 3, yy - 3], [x + 4, yy - 12], [x + 11, yy - 3]], "#e8d27a");
      R(x + 2, yy + 14, 2, 4, "#2a2a3a");
      R(x + 5, yy + 14, 2, 4, "#2a2a3a");
      if (cheer) {
        R(x - 2, yy - 2, 2, 7, "#e3c29c");
        R(x + 8, yy - 2, 2, 7, "#e3c29c");
      }
    }
    return;
  }
  if (B === "juggernaut") {
    // Mountain goats on the rocks.
    for (const [x, y] of [[40, 150], [100, 146], [284, 148], [346, 152]] as Pt[]) {
      const yy = y - hop(x);
      E(x, yy, 8, 5, "#cfc0a0");
      E(x + 8, yy - 3, 4, 3, "#cfc0a0");
      R(x + 10, yy - 2, 3, 3, "#e8dcc0");
      R(x + 7, yy - 9, 1, 5, "#5a4a30");
      R(x + 10, yy - 9, 1, 5, "#5a4a30");
      R(x + 6, yy - 10, 2, 1, "#5a4a30");
      R(x - 5, yy + 4, 2, 7, "#8a7a5a");
      R(x + 4, yy + 4, 2, 7, "#8a7a5a");
      R(x + 9, yy - 3, 1, 1, "#222");
    }
    return;
  }
  if (B === "lady") {
    // Courtiers in long gowns and tall hats.
    const cols = ["#7a3a8a", "#2a6a8a", "#8a2a3a", "#3a7a4a", "#b88a2a", "#5a4a9a"];
    for (const [x, y, i] of [[22, 136, 0], [112, 134, 2], [150, 128, 1], [236, 128, 3], [262, 134, 4], [370, 136, 5]] as [number, number, number][]) {
      const yy = y - hop(i);
      P([[x + 1, yy], [x + 9, yy], [x + 12, yy + 22], [x - 2, yy + 22]], cols[i]);
      R(x + 2, yy - 7, 6, 8, "#e8cba8");
      R(x + 2, yy - 8, 6, 2, i % 2 ? "#4a2e18" : "#c8a24a");
      if (i % 2) P([[x + 1, yy - 8], [x + 5, yy - 18], [x + 9, yy - 8]], cols[i]);
      else R(x + 2, yy - 11, 6, 3, "#e3b341");
      R(x + 4, yy + 4, 2, 2, "#e3b341");
      if (cheer) {
        R(x - 2, yy - 2, 2, 8, cols[i]);
        R(x + 10, yy - 2, 2, 8, cols[i]);
      }
    }
    return;
  }
  // Dungeon: skeleton guards.
  for (const [x, y] of [[8, 152], [116, 156], [214, 152]] as Pt[]) {
    const yy = y - hop(x);
    R(x + 5, yy - 24, 1, 36, "#6a6a74");
    P([[x + 3, yy - 24], [x + 6, yy - 32], [x + 9, yy - 24]], "#aab0b8");
    E(x + 2, yy - 6, 4, 4, "#e8e4d4");
    R(x, yy - 8, 2, 2, "#14141a");
    R(x + 3, yy - 8, 2, 2, "#14141a");
    R(x, yy - 3, 5, 1, "#14141a");
    R(x + 1, yy, 3, 10, "#e8e4d4");
    for (let k = 0; k < 3; k++) R(x - 2, yy + 1 + k * 3, 8, 1, "#cfcbb8");
    R(x, yy + 10, 1, 6, "#e8e4d4");
    R(x + 3, yy + 10, 1, 6, "#e8e4d4");
  }
}

/* ---------------------------------------------------------------- */
/* The chess table                                                   */
/* ---------------------------------------------------------------- */

type Piece = { c: number; r: number; t: "p" | "k" | "q" | "r" | "n" | "b"; w: boolean; down?: boolean };

const BX0 = 146;
const BX1 = 238;
const BY0 = 138;
const BY1 = 162;
const BEXTRA = 9;

/** The centre of board cell (col 0..7, row 0..7 from the far side). */
function cellAt(col: number, row: number): Pt {
  const f = (row + 0.5) / 8;
  const left = BX0 - BEXTRA * f;
  const right = BX1 + BEXTRA * f;
  return [left + ((col + 0.5) / 8) * (right - left), BY0 + f * (BY1 - BY0)];
}

function drawBoard(pieces: Piece[], glow?: Pt): void {
  // Table body and legs.
  R(BX0 - 20, BY1 + 4, BX1 - BX0 + 40, 9, "#7a5230");
  R(BX0 - 20, BY1 + 4, BX1 - BX0 + 40, 2, "#a07040");
  R(BX0 - 14, BY1 + 13, 6, 22, "#5e3e22");
  R(BX1 + 8, BY1 + 13, 6, 22, "#5e3e22");
  R(BX0 - 12, BY1 + 32, 10, 3, "rgba(0,0,0,.25)");
  R(BX1 + 8, BY1 + 32, 10, 3, "rgba(0,0,0,.25)");
  // Board frame, then the squares.
  P([[BX0 - 3, BY0 - 2], [BX1 + 3, BY0 - 2], [BX1 + BEXTRA + 3, BY1 + 3], [BX0 - BEXTRA - 3, BY1 + 3]], "#4a2e18");
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const f0 = row / 8;
      const f1 = (row + 1) / 8;
      const l0 = BX0 - BEXTRA * f0;
      const r0 = BX1 + BEXTRA * f0;
      const l1 = BX0 - BEXTRA * f1;
      const r1 = BX1 + BEXTRA * f1;
      const y0 = BY0 + f0 * (BY1 - BY0);
      const y1 = BY0 + f1 * (BY1 - BY0);
      P(
        [
          [l0 + (col / 8) * (r0 - l0), y0],
          [l0 + ((col + 1) / 8) * (r0 - l0), y0],
          [l1 + ((col + 1) / 8) * (r1 - l1), y1],
          [l1 + (col / 8) * (r1 - l1), y1],
        ],
        (row + col) % 2 ? "#a8794a" : "#f0dcb4",
      );
    }
  }
  if (glow) E(glow[0], glow[1] - 4, 11, 7, "rgba(255,60,60,.35)");
  // Pieces, back to front so nearer ones overlap.
  const sorted = [...pieces].sort((a, b) => a.r - b.r);
  for (const pc of sorted) {
    const [x, y] = cellAt(pc.c, pc.r);
    const s = 0.8 + pc.r * 0.05;
    const body = pc.w ? "#f6f1e4" : "#2a2a34";
    const edge = pc.w ? "#8a8470" : "#0e0e14";
    const h = { p: 6, r: 8, n: 8, b: 9, q: 10, k: 11 }[pc.t] * s;
    if (pc.down) {
      // Lying on its side.
      E(x, y + 1, 5, 2, "rgba(0,0,0,.3)");
      R(x - 6, y - 3, 12, 4, edge);
      R(x - 5, y - 3, 10, 3, body);
      R(x - 7, y - 4, 2, 5, body);
      if (pc.t === "k") R(x + 6, y - 3, 2, 2, body);
      continue;
    }
    E(x, y + 1, 4 * s, 2, "rgba(0,0,0,.3)");
    R(x - 3 * s, y - 2, 6 * s, 3, edge);
    R(x - 2 * s, y - h, 4 * s, h - 1, edge);
    R(x - 2 * s + 1, y - h + 1, 4 * s - 2, h - 2, body);
    E(x, y - h, 3 * s, 2.6 * s, edge);
    E(x, y - h, 3 * s - 1, 2.6 * s - 1, body);
    if (pc.t === "k") {
      R(x - 1, y - h - 5 * s, 2, 4 * s, edge);
      R(x - 2 * s, y - h - 3 * s, 4 * s, 2, edge);
    }
    if (pc.t === "q") {
      R(x - 3 * s, y - h - 2 * s, 1, 2 * s, edge);
      R(x + 2 * s, y - h - 2 * s, 1, 2 * s, edge);
    }
  }
}

const START: Piece[] = (() => {
  const out: Piece[] = [];
  const back: Piece["t"][] = ["r", "n", "b", "q", "k", "b", "n", "r"];
  for (let col = 0; col < 8; col++) {
    out.push({ c: col, r: 0, t: back[col], w: false });
    out.push({ c: col, r: 1, t: "p", w: false });
    out.push({ c: col, r: 6, t: "p", w: true });
    out.push({ c: col, r: 7, t: back[col], w: true });
  }
  return out;
})();

/* ---------------------------------------------------------------- */
/* Peon Jalca and the player                                         */
/* ---------------------------------------------------------------- */

type PeonPose = "idle" | "taunt" | "cheer" | "dizzy" | "shake" | "run";

/** A Jalca boss: its bot sprite drawn big, with a dark outline. */
function peon(x: number, feetY: number, s: number, pose: PeonPose, t: number): void {
  const def = SPRITES[`bot-${B}`];
  const rows = def.rows;
  const w = rows[0].length;
  const h = rows.length;
  // Rows above the body: the hat, helmet, halo or crown.
  const bt = (h - SPRITES.bot.rows.length) * s;
  let dx = 0;
  let dy = 0;
  if (pose === "idle") dy = Math.round(Math.sin(t / 4)) * 1;
  if (pose === "taunt") {
    dy = -Math.round(Math.abs(Math.sin(t / 2.4)) * 5);
    dx = Math.round(Math.sin(t / 1.6)) * 2;
  }
  if (pose === "cheer") dy = -Math.round(Math.abs(Math.sin(t / 2)) * 16);
  if (pose === "shake") dy = Math.round(Math.sin(t / 3));
  if (pose === "run") dy = -Math.round(Math.abs(Math.sin(t / 1.3)) * 9);
  const lying = pose === "dizzy";
  c.save();
  if (lying) {
    // Flat on the ground, face up: turn the picture a quarter.
    c.translate(x, feetY);
    c.rotate(Math.PI / 2);
    c.translate(-(w * s) / 2, -(h * s));
  } else {
    c.translate(x - (w * s) / 2 + dx, feetY - h * s + dy);
  }
  if (B === "unchained" && !lying) {
    // A tattered dark cape behind the shoulders.
    const fl = Math.round(Math.sin(t / 3) * 2);
    c.fillStyle = "#4a0f1a";
    c.beginPath();
    c.moveTo(-1 * s, bt + 2 * s);
    c.lineTo((w + 1) * s, bt + 2 * s);
    c.lineTo((w + 2) * s + fl, h * s - 1 * s);
    c.lineTo((w / 2) * s, h * s - 3 * s);
    c.lineTo(-2 * s + fl, h * s - 1 * s);
    c.closePath();
    c.fill();
  }
  const paint = (ox: number, oy: number, only?: string) => {
    for (let r = 0; r < h; r++) {
      for (let k = 0; k < w; k++) {
        const ch = rows[r][k];
        if (ch === ".") continue;
        c.fillStyle = only ?? def.pal[ch] ?? "#a3adb8";
        c.fillRect(k * s + ox, r * s + oy, s, s);
      }
    }
  };
  for (const [ox, oy] of [[-2, 0], [2, 0], [0, -2], [0, 2]] as Pt[]) paint(ox, oy, "#15161c");
  paint(0, 0);
  const arm = def.pal.m ?? "#a3adb8";
  const dark = def.pal.d ?? "#5f6a76";
  if (pose === "cheer") {
    // Both arms thrown straight up, fists above the head.
    for (const ax of [-2 * s, w * s]) {
      c.fillStyle = "#15161c";
      c.fillRect(ax - 2, bt - 6 * s - 2, 2 * s + 4, 9 * s + 4);
      c.fillStyle = arm;
      c.fillRect(ax, bt - 6 * s, 2 * s, 9 * s);
      c.fillStyle = dark;
      c.fillRect(ax, bt + 1 * s, 2 * s, s);
      c.fillStyle = "#e3b341";
      c.fillRect(ax, bt - 6 * s, 2 * s, 2 * s);
    }
  }
  if (pose === "taunt") {
    // One little fist shaking in the air.
    const up = Math.round(Math.sin(t / 1.6)) * s;
    c.fillStyle = "#15161c";
    c.fillRect(0 - 2, bt + 2 * s - 2 + up, 2 * s + 4, 2 * s + 4);
    c.fillStyle = arm;
    c.fillRect(0, bt + 2 * s + up, 2 * s, 2 * s);
  }
  if (pose === "shake") {
    // The arm reaches out across the table.
    c.fillStyle = "#15161c";
    c.fillRect(-7 * s - 2, bt + 5 * s - 2, 8 * s + 4, 2 * s + 4);
    c.fillStyle = arm;
    c.fillRect(-7 * s, bt + 5 * s, 8 * s, 2 * s);
    c.fillStyle = "#e3b341";
    c.fillRect(-8 * s, bt + 5 * s, s, 2 * s);
  }
  if (B === "unchained") {
    // Broken shackles dangling from his wrists.
    c.fillStyle = "#8a8f98";
    for (const sx of [-1 * s, w * s - s]) {
      c.fillRect(sx, bt + 6 * s, s, s);
      c.fillRect(sx + (sx < 0 ? -s : s), bt + 7 * s + Math.round(Math.sin(t / 3) * 2), s, s);
    }
  }
  c.restore();
}

/** One boss sprite painted on any canvas (used outside the boss fights): its feet at (x, feetY), `s` the pixel size. */
export function drawBossFigure(ctx: CanvasRenderingContext2D, boss: BossArtId, x: number, feetY: number, s: number, pose: "idle" | "taunt", t: number): void {
  const pc = c;
  const pb = B;
  c = ctx;
  B = boss;
  try {
    peon(x, feetY, s, pose, t);
  } finally {
    c = pc;
    B = pb;
  }
}

type HeroPose = "idle" | "think" | "tip" | "sad" | "cheer" | "shake";

/** The player: a villager in a blue tunic, drawn from the side. */
function hero(x: number, feetY: number, s: number, pose: HeroPose, t: number): void {
  const hop = pose === "cheer" ? Math.round(Math.abs(Math.sin(t / 2)) * 14) : 0;
  const slump = pose === "sad" ? s : 0;
  const y = feetY - hop;
  const skin = "#f1c9a0";
  const dark = "#15161c";
  const U = (ux: number, uy: number, uw: number, uh: number, col: string) => R(x + ux * s, y + uy * s, uw * s, uh * s, col);
  // Shadow.
  E(x + 6 * s, feetY + 2, 6 * s, 3, "rgba(0,0,0,.28)");
  // Legs and boots.
  U(4, -4, 2, 3, "#3a3040");
  U(7, -4, 2, 3, "#3a3040");
  U(3.5, -1, 3, 1, "#5a3a20");
  U(6.5, -1, 3, 1, "#5a3a20");
  // Tunic, belt and hem.
  U(3, -10 + slump / s, 7, 6 - slump / s, "#2b6cc4");
  U(3, -10 + slump / s, 7, 1, "#4a8ae0");
  U(3, -6, 7, 1, "#5a3a20");
  U(6, -6, 1, 1, "#e3b341");
  U(3, -4, 7, 1, "#1f4f94");
  // Head, hair and face.
  const hy = -17 + slump / s + (pose === "sad" ? 1 : 0);
  U(4, hy, 6, 6, skin);
  U(3.5, hy - 1, 7, 2, "#4a2e18");
  U(3.5, hy + 1, 2, 4, "#4a2e18");
  U(8, hy + 2, 1, 1, dark);
  if (pose === "sad") {
    U(8, hy + 4, 2, 1, "#8a4a3a");
    if (Math.floor(t / 4) % 2 === 0) U(9, hy + 3, 1, 2, "#8ad0ff");
  } else if (pose === "cheer") {
    U(8, hy + 4, 2, 1, "#8a2a2a");
  } else {
    U(8.5, hy + 4, 1, 1, "#8a4a3a");
  }
  // Arms.
  const sleeve = "#2b6cc4";
  switch (pose) {
    case "cheer": {
      U(1.5, -17, 2, 8, sleeve);
      U(9.5, -18, 2, 9, sleeve);
      U(1.5, -19, 2, 2, skin);
      U(9.5, -20, 2, 2, skin);
      break;
    }
    case "sad": {
      U(2, -9 + 1, 1.5, 5, sleeve);
      // Hand on the forehead.
      U(9.5, -11, 2, 3, sleeve);
      U(8.5, hy + 0.5, 2, 2, skin);
      break;
    }
    case "tip": {
      U(2, -9, 1.5, 5, sleeve);
      U(9, -9, 6, 2, sleeve);
      U(15, -9, 2, 2, skin);
      break;
    }
    case "shake": {
      U(2, -9, 1.5, 5, sleeve);
      U(9, -9, 7, 2, sleeve);
      U(16, -9, 2, 2, skin);
      break;
    }
    case "think": {
      U(2, -9, 1.5, 5, sleeve);
      U(9, -9, 4, 2, sleeve);
      U(13, -9, 2, 2, skin);
      break;
    }
    default: {
      U(2, -9, 1.5, 5, sleeve);
      U(9, -9, 4, 2, sleeve);
      U(13, -9, 2, 2, skin);
    }
  }
  // Soft outline on the body so it holds on the busy backdrop.
  c.strokeStyle = "rgba(10,10,20,.55)";
  c.lineWidth = 1;
  c.strokeRect(Math.round(x + 3 * s) + 0.5, Math.round(y - 10 * s + slump) + 0.5, 7 * s - 1, 6 * s - slump - 1);
}

/* ---------------------------------------------------------------- */
/* Effects                                                           */
/* ---------------------------------------------------------------- */

function confetti(t: number, amount: number, x0 = 0, x1 = BOSS_W): void {
  const cols = ["#d8362e", "#f5c422", "#2fa59a", "#4a63c8", "#f08a3c", "#e86ab0"];
  for (let i = 0; i < amount; i++) {
    const fall = (t * (1.4 + rnd(i, 1)) + rnd(i, 2) * 220) % 220;
    const px = x0 + rnd(i, 3) * (x1 - x0) + Math.sin(t / 5 + i) * 6;
    R(px, fall - 10, 3, 3, cols[i % cols.length]);
  }
}

function star(x: number, y: number, r: number, col: string): void {
  R(x - r, y, r * 2 + 1, 1, col);
  R(x, y - r, 1, r * 2 + 1, col);
  R(x - r + 1, y - r + 1, 1, 1, col);
  R(x + r - 1, y + r - 1, 1, 1, col);
}

function dizzyStars(cx: number, cy: number, t: number): void {
  for (let i = 0; i < 4; i++) {
    const a = t / 3 + (i * Math.PI) / 2;
    star(cx + Math.cos(a) * 22, cy + Math.sin(a) * 7, 3, i % 2 ? "#ffe678" : "#fff");
  }
}

function sparkle(x: number, y: number, t: number, phase: number): void {
  const k = (t + phase) % 14;
  if (k < 7) star(x, y, Math.min(k, 7 - k), "#fff3b0");
}

function vignette(strength: number): void {
  const g = c.createRadialGradient(192, 108, 70, 192, 108, 250);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(0,0,0,${strength})`);
  c.fillStyle = g;
  c.fillRect(0, 0, BOSS_W, BOSS_H);
}

/* ---------------------------------------------------------------- */
/* The five scenes                                                   */
/* ---------------------------------------------------------------- */

const PEON_X = 318;
const HERO_X = 40;

/** A symbol for the speech burst over each boss's head. */
function burstSymbol(bx: number, by: number): void {
  if (B === "unchained") {
    // A crown with a red cross through it: "I am not the king."
    R(bx + 14, by + 8, 16, 8, "#e3b341");
    for (let k = 0; k < 3; k++) R(bx + 14 + k * 7, by + 4, 2, 5, "#e3b341");
    for (let k = 0; k < 14; k++) {
      R(bx + 14 + k, by + 3 + k, 2, 2, "#d8362e");
      R(bx + 27 - k, by + 3 + k, 2, 2, "#d8362e");
    }
    return;
  }
  if (B === "lady") {
    E(bx + 15, by + 10, 4, 4, "#d8362e");
    E(bx + 23, by + 10, 4, 4, "#d8362e");
    P([[bx + 11, by + 12], [bx + 27, by + 12], [bx + 19, by + 22]], "#d8362e");
    return;
  }
  if (B === "saint") {
    star(bx + 21, by + 12, 6, "#e3b341");
    return;
  }
  R(bx + 21, by + 4, 3, 10, "#d8362e");
  R(bx + 21, by + 17, 3, 3, "#d8362e");
  if (B === "juggernaut" || B === "sir") {
    R(bx + 15, by + 4, 3, 10, "#d8362e");
    R(bx + 15, by + 17, 3, 3, "#d8362e");
  }
}

function peonStart(t: number): void {
  backdrop(t);
  audience(t, false);
  drawBoard(START);
  hero(HERO_X, GY, 5, "think", t);
  peon(PEON_X, GY, BS, "taunt", t);
  if (B === "unchained") {
    // The player's own thought: a crown and a question mark.
    const tx = HERO_X + 38;
    const ty = 28;
    E(tx + 22, ty + 16, 22, 14, "#f4f4f4");
    E(tx + 6, ty + 36, 3, 3, "#f4f4f4");
    E(tx - 2, ty + 44, 2, 2, "#f4f4f4");
    R(tx + 8, ty + 16, 18, 8, "#e3b341");
    for (let k = 0; k < 3; k++) R(tx + 8 + k * 8, ty + 11, 2, 6, "#e3b341");
    R(tx + 30, ty + 8, 3, 8, "#222");
    R(tx + 30, ty + 19, 3, 3, "#222");
  }
  // A speech burst over the boss's head.
  const bx = PEON_X - 38;
  const by = 30 + (Math.floor(t / 3) % 2);
  P([[bx, by], [bx + 40, by - 6], [bx + 46, by + 8], [bx + 38, by + 22], [bx + 4, by + 24]], "#fff7d6");
  burstSymbol(bx, by);
  P([[bx + 30, by + 22], [bx + 38, by + 22], [bx + 42, by + 32]], "#fff7d6");
  vignette(B === "unchained" ? 0.5 : 0.28);
}

function peonResign(t: number): void {
  backdrop(t);
  audience(t, false);
  // The white king lies on its side.
  const pcs = START.filter((p) => !(p.w && p.t === "k")).concat([{ c: 4, r: 6, t: "k", w: true, down: true }]);
  drawBoard(pcs);
  hero(HERO_X, GY, 5, "tip", t);
  // A white flag waving in the other hand.
  R(HERO_X + 5, GY - 80, 2, 62, "#6b4a2a");
  const wave = Math.sin(t / 3) * 3;
  P([[HERO_X + 7, GY - 80], [HERO_X + 30, GY - 78 + wave], [HERO_X + 28, GY - 62 + wave], [HERO_X + 7, GY - 62]], "#f4f4f4");
  peon(PEON_X, GY, BS, "cheer", t);
  if (B !== "unchained") confetti(t, 22, 230, BOSS_W);
  vignette(B === "unchained" ? 0.55 : 0.35);
}

function peonMate(t: number): void {
  backdrop(t);
  // The light turns a little darker and redder.
  R(0, 0, BOSS_W, 126, "rgba(70,20,40,.22)");
  audience(t, false);
  const pcs: Piece[] = [
    { c: 6, r: 7, t: "k", w: true },
    { c: 5, r: 5, t: "q", w: false },
    { c: 7, r: 5, t: "r", w: false },
    { c: 2, r: 1, t: "k", w: false },
    { c: 3, r: 6, t: "p", w: true },
    { c: 4, r: 3, t: "p", w: false },
  ];
  drawBoard(pcs, cellAt(6, 7));
  hero(HERO_X, GY, 5, "sad", t);
  peon(PEON_X, GY, BS, B === "unchained" ? "taunt" : "cheer", t);
  const flick = Math.floor(t / 2) % 2;
  R(cellAt(6, 7)[0] - 1, cellAt(6, 7)[1] - 30 - flick, 3, 9, "#ff4040");
  R(cellAt(6, 7)[0] - 1, cellAt(6, 7)[1] - 18 - flick, 3, 3, "#ff4040");
  sparkle(PEON_X - 36, 46, t, 0);
  sparkle(PEON_X + 38, 38, t, 5);
  vignette(0.5);
}

function peonDraw(t: number): void {
  backdrop(t);
  audience(t, false);
  // Only the two kings are left on the board.
  drawBoard([
    { c: 4, r: 1, t: "k", w: false },
    { c: 3, r: 6, t: "k", w: true },
  ]);
  hero(88, GY, 5, "shake", t);
  peon(290, GY, BS, "shake", t);
  // The two hands meet above the board.
  const hx = 192;
  R(hx - 14, GY - 45, 28, 10, "#f1c9a0");
  R(hx - 1, GY - 46, 2, 12, "rgba(0,0,0,.25)");
  R(hx - 14, GY - 45, 28, 2, "rgba(255,255,255,.3)");
  sparkle(hx - 18, GY - 62, t, 2);
  sparkle(hx + 18, GY - 58, t, 8);
  c.fillStyle = "rgba(255,230,150,.12)";
  c.fillRect(0, 0, BOSS_W, BOSS_H);
  vignette(B === "unchained" ? 0.5 : 0.25);
}

/** What flies off a beaten boss: hat, plume, halo, horn helmet or crown. */
function flyingGear(x: number, y: number, t: number): void {
  switch (B) {
    case "sir":
      E(x + 8, y, 9, 7, "#aab0b8");
      R(x, y, 17, 3, "#7a8088");
      R(x + 8, y - 12, 3, 8, "#d8508c");
      R(x + 5 + Math.round(Math.sin(t / 3) * 2), y - 14, 8, 3, "#e87aac");
      break;
    case "saint": {
      const s = Math.round(Math.sin(t / 2) * 2);
      E(x + 8, y, 12 + s, 4, "#e3b341");
      E(x + 8, y, 9 + s, 2, "#fff1a8");
      break;
    }
    case "juggernaut":
      R(x - 2, y - 2, 22, 8, "#8a8f98");
      R(x - 2, y - 2, 22, 2, "#b4bac2");
      R(x - 6, y - 10, 4, 10, "#e8dcc0");
      R(x + 20, y - 10, 4, 10, "#e8dcc0");
      break;
    case "lady":
      R(x, y, 18, 6, "#e3b341");
      for (let k = 0; k < 4; k++) R(x + k * 6, y - 5, 3, 5, "#e3b341");
      R(x + 8, y + 1, 2, 2, "#d8362e");
      break;
    default:
      R(x, y - 5, 18, 5, "#15161c");
      R(x + 2, y - 4, 14, 3, "#5f6a76");
  }
}

function peonWin(t: number): void {
  backdrop(t);
  audience(t, B !== "unchained");
  // The black king has fallen over.
  const pcs = START.filter((p) => !(!p.w && p.t === "k")).concat([{ c: 4, r: 0, t: "k", w: false, down: true }]);
  drawBoard(pcs);
  hero(HERO_X + 18, GY, 5, "cheer", t);
  // The boss sits on the ground, dizzy.
  peon(268, GY + 8, BS, "dizzy", t);
  dizzyStars(340, GY - 14, t);
  // His gear is still in the air.
  flyingGear(300, 86 + Math.round(Math.sin(t / 3) * 3), t);
  confetti(t, 40);
  sparkle(168, 110, t, 1);
  sparkle(214, 106, t, 6);
  c.fillStyle = "rgba(255,226,120,.12)";
  c.fillRect(0, 0, BOSS_W, BOSS_H);
  vignette(0.2);
}

/** Jalca Unchained loses his king, his pride and then his nerve: he runs. */
function unchainedWin(t: number): void {
  const ph = t % 100;
  backdrop(t);
  audience(t, false);
  const pcs = START.filter((p) => !(!p.w && p.t === "k")).concat([{ c: 4, r: 0, t: "k", w: false, down: true }]);
  drawBoard(pcs);
  hero(HERO_X + 30, GY, 5, "shake", t);
  if (ph < 16) {
    peon(268, GY + 8, BS, "dizzy", t);
    dizzyStars(340, GY - 14, t);
  } else if (ph < 26) {
    peon(PEON_X, GY, BS, "idle", t);
    // A sudden red "!" as he remembers the king.
    R(PEON_X - 2, 28, 5, 14, "#ff4d4d");
    R(PEON_X - 2, 46, 5, 5, "#ff4d4d");
  } else {
    const rx = PEON_X - (ph - 26) * 8;
    if (rx > -70) {
      // Speed lines and dust behind him.
      for (let k = 0; k < 5; k++) R(rx + 30 + k * 10, GY - 60 + k * 10, 24 - k * 3, 2, "rgba(255,255,255,.5)");
      for (let k = 0; k < 4; k++) E(rx + 40 + k * 14, GY - 2 - (k % 2) * 3, 5 + k, 3, "rgba(190,180,170,.55)");
      peon(rx, GY, BS, "run", t);
    }
    // The dungeon door at the far left flares red as the alarm goes up.
    if (rx < 60) {
      c.fillStyle = `rgba(255,40,40,${0.12 + 0.06 * Math.sin(t)})`;
      c.fillRect(0, 0, BOSS_W, BOSS_H);
    }
  }
  vignette(0.55);
}

const SCENES: Record<BossSceneId, (t: number) => void> = {
  start: peonStart,
  resign: peonResign,
  mate: peonMate,
  draw: peonDraw,
  win: peonWin,
};

/** Draw frame `t` of a boss scene. */
export function drawBossScene(
  context: CanvasRenderingContext2D,
  boss: BossArtId,
  scene: BossSceneId,
  t: number,
): void {
  c = context;
  B = boss;
  BS = boss === "juggernaut" ? 7 : 6;
  c.imageSmoothingEnabled = false;
  c.globalAlpha = 1;
  c.clearRect(0, 0, BOSS_W, BOSS_H);
  if (boss === "unchained" && scene === "win") unchainedWin(t);
  else SCENES[scene](t);
}

type SceneText = { title: string; caption: string };

const TEXTS: Record<BossArtId, Record<BossSceneId, SceneText>> = {
  peon: {
    start: {
      title: "Peon Jalca challenges you.",
      caption:
        "In the village square, a rusty little robot has set up a chessboard and gathered a crowd. “Nobody goes through the gate,” he squeaks, “until they beat me.”",
    },
    resign: {
      title: "You tipped your king.",
      caption:
        "You laid your king on its side and raised the white flag. Peon Jalca dances around the square while the villagers politely look away.",
    },
    mate: {
      title: "Checkmate.",
      caption:
        "Your king has nowhere left to run. Peon Jalca throws both arms in the air, and the whole village hears about it.",
    },
    draw: {
      title: "A draw.",
      caption:
        "Two lonely kings, and neither can win. Peon Jalca squints at the board, then holds out a rusty hand. “Again,” he says. “Properly this time.”",
    },
    win: {
      title: "You defeated Peon Jalca!",
      caption:
        "His king topples, and so does he. The villagers cheer, his hat is still spinning in the air, and the gate stands open.",
    },
  },
  sir: {
    start: {
      title: "Sir Jalca bars the forest path.",
      caption:
        "A tin knight steps out from between the trees and salutes with his sword. “Fair play, traveller,” he says. “A proper game, or no passage at all.”",
    },
    resign: {
      title: "You laid down your king.",
      caption:
        "Sir Jalca bows low and sheathes his sword. “An honourable surrender,” he says, while the forest folk shuffle away.",
    },
    mate: {
      title: "Checkmate.",
      caption:
        "Your king is cornered. Sir Jalca lowers his sword in a perfect salute, and the owl hoots as if it had planned it.",
    },
    draw: {
      title: "A draw.",
      caption:
        "Neither king can be taken. Sir Jalca offers you his gauntlet. “A worthy opponent,” he says. “Shall we settle it fairly?”",
    },
    win: {
      title: "You defeated Sir Jalca!",
      caption:
        "His king falls and his plume droops. The forest creatures cheer, and the path to the gate lies open.",
    },
  },
  saint: {
    start: {
      title: "Saint Jalca blesses the jetty.",
      caption:
        "On the wooden jetty above the glittering water, Saint Jalca folds his hands. “Let us play in peace, my child,” he says. “The river has all the time in the world.”",
    },
    resign: {
      title: "You tipped your king.",
      caption:
        "Saint Jalca lifts his hands and smiles. “There is no shame in yielding,” he says, and a duck quacks its agreement.",
    },
    mate: {
      title: "Checkmate.",
      caption:
        "The river keeps flowing as your king falls. Saint Jalca bows his head, and his halo glows a little brighter.",
    },
    draw: {
      title: "A draw.",
      caption:
        "Two kings stand quietly on the board. Saint Jalca clasps your hand. “Balance,” he says. “Let us try again.”",
    },
    win: {
      title: "You defeated Saint Jalca!",
      caption:
        "His halo spins off into the air and he sits down dizzily on the jetty. The boat people cheer, and the gate across the water opens.",
    },
  },
  juggernaut: {
    start: {
      title: "Juggernaut Jalca blocks the pass.",
      caption:
        "On the windy mountain ledge, a huge iron robot plants his feet. “I do not move,” he rumbles. “You will have to beat me.”",
    },
    resign: {
      title: "You tipped your king.",
      caption:
        "Juggernaut Jalca pounds his chest until loose stones rattle down the mountainside.",
    },
    mate: {
      title: "Checkmate.",
      caption:
        "Your king is crushed. Juggernaut Jalca roars with both fists in the air, and snow slides off the nearest peak.",
    },
    draw: {
      title: "A draw.",
      caption:
        "Two kings and a heavy silence. Juggernaut Jalca grunts and stretches out an enormous hand. “Again.”",
    },
    win: {
      title: "You defeated Juggernaut Jalca!",
      caption:
        "The mountain shakes as he topples. The goats scatter, the eagle circles, and the way through the pass opens.",
    },
  },
  lady: {
    start: {
      title: "Lady Jalca receives you.",
      caption:
        "Beneath the glittering chandelier, Lady Jalca smiles sweetly. “Do sit, darling,” she says. “I shall try not to embarrass you in front of the court.”",
    },
    resign: {
      title: "You tipped your king.",
      caption:
        "Lady Jalca gives a delicate little laugh. The court politely applauds as you lay your king on its side.",
    },
    mate: {
      title: "Checkmate.",
      caption:
        "Your king is trapped in the corner. Lady Jalca curtseys to the court, and the whole hall applauds on cue.",
    },
    draw: {
      title: "A draw.",
      caption:
        "Two kings left on the board. Lady Jalca narrows her eyes, then holds out a gloved hand. “One more game, darling.”",
    },
    win: {
      title: "You defeated Lady Jalca!",
      caption:
        "Her crown tumbles through the air and she sits down, stunned, on the marble. The court gasps, then cheers, and the great doors swing open.",
    },
  },
  unchained: {
    start: {
      title: "Jalca Unchained rises from the throne.",
      caption:
        "At the end of the dungeon a dark figure sits on a stone throne, and you think you have found the king at last. “The king?” he sneers. “Don't insult me. I am merely the one who deals with people like you.”",
    },
    resign: {
      title: "You tipped your king.",
      caption:
        "Jalca Unchained laughs so hard his broken chains rattle. “Exactly what I expected. The king will never even hear of you.”",
    },
    mate: {
      title: "Checkmate.",
      caption:
        "Your king falls in the torchlight. Jalca Unchained spreads his arms wide. “Go home. The king has far bigger games to play.”",
    },
    draw: {
      title: "A draw.",
      caption:
        "Two kings, and neither can win. Jalca Unchained glares at the board, furious. “Impossible. Again!”",
    },
    win: {
      title: "You defeated Jalca Unchained!",
      caption:
        "His king falls, and so does his pride. He scrambles up and bolts for the exit. “The king must be warned!” he cries. You run after him.",
    },
  },
};

/** The heading and caption under a boss scene. */
export function bossSceneText(boss: BossArtId, scene: BossSceneId): SceneText {
  return TEXTS[boss][scene];
}
