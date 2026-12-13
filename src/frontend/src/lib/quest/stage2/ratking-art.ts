/**
 * Pixel scenes for the Rat King (Stage 2, level 1.2), drawn in code on a
 * 384x216 canvas like the other boss scenes. The Rat King is an original
 * character: a big, scarred sewer rat in a cape of rat pelts, a crown of
 * bottle caps and a rusty pipe-wrench sceptre. Each scene is a function of the
 * animation frame `t` (about 10 per second).
 */
export const RK_W = 384;
export const RK_H = 216;

export type RatKingSceneId = "start" | "resign" | "mate" | "draw" | "win";

let c: CanvasRenderingContext2D;
const GY = 168;

function R(x: number, y: number, w: number, h: number, col: string): void {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function E(cx: number, cy: number, rx: number, ry: number, col: string): void {
  c.fillStyle = col;
  for (let y = -ry; y <= ry; y++) {
    const half = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
    c.fillRect(Math.round(cx - half), Math.round(cy + y), half * 2 + 1, 1.7);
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
function L(pts: Pt[], col: string, w = 1): void {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(Math.round(pts[0][0]), Math.round(pts[0][1]));
  for (let i = 1; i < pts.length; i++) c.lineTo(Math.round(pts[i][0]), Math.round(pts[i][1]));
  c.stroke();
}
function rnd(a: number, b = 0): number {
  let x = (a * 374761393 + b * 668265263) | 0;
  x = ((x ^ (x >> 13)) * 1274126177) | 0;
  return ((x ^ (x >> 16)) >>> 0) / 4294967295;
}

/* ---------------------------------------------------------------- */
/* The sewer hall                                                    */
/* ---------------------------------------------------------------- */

function backdrop(t: number, bright: number): void {
  R(0, 0, RK_W, RK_H, "#141a17");
  // Brick walls in bands.
  for (let y = 0; y < GY - 20; y += 10) {
    R(0, y, RK_W, 10, y % 20 === 0 ? "#26302b" : "#222b26");
    const off = (y / 10) % 2 === 0 ? 0 : 12;
    for (let x = -off; x < RK_W; x += 24) R(x, y, 1, 10, "#171d1a");
    R(0, y, RK_W, 1, "#171d1a");
  }
  // Arched ceiling shadow.
  for (let i = 0; i < 6; i++) R(0, i * 5, RK_W, 5, `rgba(0,0,0,${0.5 - i * 0.08})`);
  // Pipes across the back wall.
  R(0, 42, RK_W, 7, "#3a4a45");
  R(0, 42, RK_W, 2, "#556661");
  R(0, 56, RK_W, 5, "#4a3a2a");
  for (const x of [40, 120, 210, 330]) R(x, 40, 5, 22, "#2e3a36");
  // Dripping water from pipe joints.
  for (let i = 0; i < 4; i++) {
    const x = 120 + i * 62;
    const ph = (t * 1.3 + i * 7) % 26;
    R(x + 1, 61 + ph * 3.4, 2, 3, "rgba(150,210,140,.8)");
  }
  // Far arch with a dark tunnel and glowing eyes.
  E(60, GY - 22, 34, 40, "#0b0f0d");
  R(26, GY - 22, 68, 22, "#0b0f0d");
  for (let i = 0; i < 4; i++) {
    const ex = 40 + i * 14 + (i % 2) * 3;
    const ey = GY - 22 - (i % 3) * 5;
    if (Math.floor(t / 7 + i * 2) % 6 !== 0) {
      R(ex, ey, 2, 2, i % 2 ? "#ff3b30" : "#ffd23a");
      R(ex + 5, ey, 2, 2, i % 2 ? "#ff3b30" : "#ffd23a");
    }
  }
  // Floor.
  R(0, GY, RK_W, RK_H - GY, "#2f3a35");
  for (let x = 0; x < RK_W; x += 32) R(x, GY, 1, RK_H - GY, "#222b27");
  R(0, GY + 18, RK_W, 1, "#222b27");
  R(0, GY + 36, RK_W, 1, "#222b27");
  // The sewage channel in the foreground, with glints.
  R(0, 196, RK_W, 20, "#2f5a2c");
  R(0, 196, RK_W, 3, "#4a8a3a");
  for (let i = 0; i < 12; i++) {
    const x = (i * 37 + t * 2) % RK_W;
    R(x, 200 + (i % 4) * 4, 10, 1, "rgba(190,240,150,.5)");
  }
  // A shaft of light from a grate in the ceiling.
  c.save();
  c.globalAlpha = 0.1 + 0.08 * bright;
  P([[178, 0], [210, 0], [250, GY], [160, GY]], "#e8f2c8");
  c.restore();
  for (let i = 0; i < 8; i++) {
    const dx = 180 + ((i * 29 + t * 0.4) % 60);
    const dy = ((i * 53 + t * 1.2) % 150) + 6;
    R(dx + (dy / 5) * 0.6, dy, 1, 1, "rgba(255,255,220,.5)");
  }
}

function throne(x: number, base: number): void {
  // A heap of junk: crates, tyres, a broken chair.
  R(x - 54, base - 30, 40, 30, "#6a4a2a");
  R(x - 54, base - 30, 40, 3, "#8a6a3a");
  R(x - 54, base - 15, 40, 2, "#4a3118");
  R(x + 16, base - 22, 38, 22, "#5a3e22");
  R(x + 16, base - 22, 38, 3, "#7a5a32");
  E(x - 4, base - 6, 20, 8, "#1b1b1b");
  E(x - 4, base - 6, 9, 3, "#3a3a3a");
  R(x - 24, base - 52, 6, 22, "#7a5a32");
  R(x + 16, base - 58, 6, 36, "#7a5a32");
  R(x - 24, base - 52, 46, 5, "#6a4a2a");
  R(x - 28, base - 36, 60, 8, "#7a1d2b");
  R(x - 28, base - 36, 60, 2, "#a02a3a");
  for (let i = 0; i < 6; i++) R(x - 50 + i * 15, base - 4 - (i % 2) * 4, 5, 8, ["#2e7d32", "#4e342e", "#1b5e8a"][i % 3]);
}

function barrel(x: number, base: number): void {
  R(x - 20, base - 28, 40, 28, "#6a4426");
  R(x - 20, base - 28, 40, 3, "#8a6236");
  R(x - 20, base - 18, 40, 2, "#2a2a2a");
  R(x - 20, base - 8, 40, 2, "#2a2a2a");
  R(x - 20, base - 28, 2, 28, "#4a2e16");
  R(x + 18, base - 28, 2, 28, "#4a2e16");
}

/* ---------------------------------------------------------------- */
/* The characters                                                    */
/* ---------------------------------------------------------------- */

type KingPose = "idle" | "grin" | "laugh" | "shock" | "sneer";

/** The Rat King, facing left, sitting on his throne. `s` is the scale. */
function ratKing(x: number, y: number, s: number, pose: KingPose, t: number): void {
  const bob = pose === "laugh" ? Math.round(Math.abs(Math.sin(t / 1.6)) * 3) : Math.round(Math.sin(t / 6));
  const oy = y - bob;
  c.save();
  c.translate(x, oy);
  c.scale(s, s);
  // Tail: long, pink, hanging off the throne.
  const sway = Math.sin(t / 5) * 3;
  L([[10, 0], [22, 6], [30 + sway, 14], [28 + sway, 22], [36 + sway, 28]], "#d78a96", 2.4);
  // Cape of rat pelts behind him.
  P([[-14, -52], [20, -52], [30, -2], [-24, -2]], "#4a3426");
  for (let i = 0; i < 6; i++) {
    const px = -20 + i * 8;
    P([[px, -48 + (i % 2) * 4], [px + 8, -48 + (i % 2) * 4], [px + 7, -2], [px - 1, -2]], i % 2 ? "#5a4332" : "#3e2c20");
    L([[px + 3, -2], [px + 5, 4 + (i % 3)]], "#d78a96", 1.4);
  }
  // Body.
  E(4, -26, 20, 26, "#7d7770");
  E(0, -20, 12, 17, "#a29b92");
  // Fur collar.
  for (let i = 0; i < 7; i++) E(-14 + i * 5, -46, 5, 4, i % 2 ? "#6a5a4c" : "#8a7866");
  // Legs and feet.
  R(-8, -4, 7, 4, "#6a655f");
  R(5, -4, 7, 4, "#6a655f");
  R(-12, -1, 11, 2, "#d78a96");
  R(2, -1, 11, 2, "#d78a96");
  // Arm with the sceptre (a rusty pipe wrench).
  const raise = pose === "laugh" ? -18 + Math.sin(t / 1.5) * 4 : pose === "idle" ? Math.abs(Math.sin(t / 9)) * 3 : 0;
  L([[-12, -34], [-24, -28 + raise * 0.3], [-28, -36 + raise]], "#7d7770", 4);
  R(-31, -64 + raise, 3, 36, "#8a5a2a");
  R(-31, -64 + raise, 3, 36, "#8a5a2a");
  P([[-36, -72 + raise], [-26, -72 + raise], [-26, -64 + raise], [-30, -64 + raise], [-30, -66 + raise], [-36, -66 + raise]], "#9a6a35");
  R(-34, -70 + raise, 3, 2, "#3a2812");
  // Head.
  const hy = -54;
  E(-2, hy, 13, 12, "#8a847c");
  // Snout.
  P([[-12, hy - 2], [-30, hy + 6], [-12, hy + 10]], "#8a847c");
  E(-30, hy + 6, 2, 2, "#e8788a");
  // Ears.
  E(4, hy - 13, 8, 8, "#8a847c");
  E(4, hy - 13, 5, 5, "#e8a0aa");
  E(-10, hy - 12, 6, 7, "#8a847c");
  E(-10, hy - 12, 3, 4, "#e8a0aa");
  // Eyes and brows.
  if (pose === "shock") {
    E(-8, hy - 2, 4, 5, "#ffffff");
    E(2, hy - 2, 4, 5, "#ffffff");
    R(-8, hy - 2, 2, 2, "#c1121f");
    R(2, hy - 2, 2, 2, "#c1121f");
  } else {
    E(-8, hy - 2, 3, 3, "#c1121f");
    E(2, hy - 2, 3, 3, "#c1121f");
    R(-8, hy - 3, 1, 1, "#ffb4b4");
    R(2, hy - 3, 1, 1, "#ffb4b4");
  }
  const brow = pose === "shock" ? -3 : 0;
  L([[-13, hy - 8 + brow], [-4, hy - 4]], "#2a2622", 2);
  L([[7, hy - 8 + brow], [-1, hy - 4]], "#2a2622", 2);
  // Scar across the left eye.
  L([[-10, hy - 9], [-5, hy + 3]], "#d9a0a0", 1.3);
  L([[-11, hy - 4], [-6, hy - 3]], "#d9a0a0", 1);
  // Whiskers.
  L([[-22, hy + 5], [-40, hy]], "#d8d2c8", 1);
  L([[-22, hy + 7], [-42, hy + 8]], "#d8d2c8", 1);
  L([[-22, hy + 9], [-38, hy + 16]], "#d8d2c8", 1);
  // Mouth and teeth.
  if (pose === "laugh" || pose === "shock") {
    const open = pose === "shock" ? 8 : 5 + Math.abs(Math.sin(t / 1.6)) * 4;
    P([[-24, hy + 9], [-8, hy + 9], [-10, hy + 9 + open], [-22, hy + 9 + open]], "#5a0c14");
    R(-23, hy + 9, 4, 5, "#f0e6a0");
    R(-17, hy + 9, 4, 5, "#f0e6a0");
  } else {
    L([[-24, hy + 10], [-14, hy + 13], [-6, hy + 9]], "#2a1a1a", 1.5);
    R(-21, hy + 10, 3, 4, "#f0e6a0");
    R(-17, hy + 11, 3, 4, "#f0e6a0");
    if (pose === "grin" || pose === "sneer") R(-13, hy + 11, 2, 3, "#e6c64a");
  }
  // Crown of bottle caps on a bent wire (it flies off when he is beaten).
  if (pose !== "shock") {
  R(-12, hy - 20, 22, 4, "#6a6a6a");
  const caps = ["#d32f2f", "#f9a825", "#1976d2", "#c0c0c0", "#388e3c"];
  for (let i = 0; i < 5; i++) {
    const cx = -10 + i * 5;
    P([[cx - 3, hy - 20], [cx + 3, hy - 20], [cx, hy - 28 - (i % 2) * 3]], caps[i]);
    R(cx - 1, hy - 24 - (i % 2) * 2, 2, 2, "#ffffff");
  }
  }
  c.restore();
}

type HeroPose = "walk" | "stand" | "slump" | "cheer" | "kneel";

/** The Stage 1 player sprite (see `person` in lib/quest/draw.ts), scaled up. */
function hero(x: number, feet: number, s: number, pose: HeroPose, t: number): void {
  let dy = 0;
  let rot = 0;
  if (pose === "walk") dy = Math.floor(t / 2) % 2 ? 0 : -s;
  if (pose === "stand") dy = Math.floor(t / 5) % 2 ? 0 : -1;
  if (pose === "cheer") dy = -Math.round(Math.abs(Math.sin(t / 2)) * 12);
  if (pose === "slump") {
    rot = 0.2;
    dy = s * 2;
  }
  if (pose === "kneel") dy = s * 3;
  c.save();
  c.translate(x, feet + dy);
  c.rotate(rot);
  const px = (a: number, b: number, w: number, h: number, col: string) =>
    R(-6 * s + a * s, -15 * s + b * s, w * s, h * s, col);
  c.fillStyle = "rgba(0,0,0,.3)";
  c.fillRect(-6 * s, -1 * s - dy, 12 * s, 1 * s);
  px(1, 0, 10, 14, "#ffffff");
  px(3, 1, 6, 5, "#f1c9a0");
  px(3, 0, 6, 2, "#2a2a2a");
  px(4, 3, 1, 1, "#222222");
  px(7, 3, 1, 1, "#222222");
  px(3, 6, 6, 5, "#2b6cc4");
  px(3, 6, 6, 1, "rgba(255,255,255,.35)");
  if (pose !== "kneel") {
    px(3, 11, 2, 3, "#3a3040");
    px(7, 11, 2, 3, "#3a3040");
  }
  c.restore();
}

/** A small rat from the Rat King's gang. */
function minion(x: number, y: number, s: number, t: number, phase: number, flip = false): void {
  const hop = Math.round(Math.abs(Math.sin(t / 3 + phase)) * 2 * s);
  c.save();
  c.translate(x, y - hop);
  if (flip) c.scale(-1, 1);
  c.scale(s, s);
  L([[-6, -3], [-12, -2 + Math.sin(t / 3 + phase) * 2], [-15, -8]], "#d78a96", 1.5);
  E(0, -4, 7, 4, "#6f6a64");
  E(7, -6, 4, 3, "#7d7770");
  E(5, -10, 2, 2, "#e8a0aa");
  R(9, -7, 1, 1, "#ff3b30");
  R(11, -5, 1, 1, "#2a1a1a");
  R(-3, -1, 2, 2, "#6f6a64");
  R(3, -1, 2, 2, "#6f6a64");
  c.restore();
}

function board(x: number, y: number, kings: "up" | "white-down" | "black-down" | "white-flat", pawnPush: number): void {
  // A little board on the barrel: 4 x 4 squares seen from the front.
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 8; col++) R(x + col * 5, y + r * 3, 5, 3, (col + r) % 2 ? "#6a4a2a" : "#e8d8b0");
  }
  R(x - 1, y - 1, 42, 1, "#2a1a0a");
  R(x - 1, y + 12, 42, 1, "#2a1a0a");
  const piece = (px: number, py: number, h: number, col: string) => {
    R(px, py - h, 3, h, col);
    R(px - 1, py - 1, 5, 1, col);
  };
  piece(x + 7, y + 8, 6, "#f4f0e6");
  piece(x + 12, y + 8, 5, "#f4f0e6");
  piece(x + 22, y + 4, 6, "#2a2a2a");
  piece(x + 27 + pawnPush, y + 4, 5, "#2a2a2a");
  if (kings === "up") {
    piece(x + 17, y + 8, 9, "#f4f0e6");
    piece(x + 32, y + 4, 9, "#2a2a2a");
  } else if (kings === "white-down") {
    R(x + 15, y + 6, 9, 3, "#f4f0e6");
    piece(x + 32, y + 4, 9, "#2a2a2a");
  } else if (kings === "black-down") {
    piece(x + 17, y + 8, 9, "#f4f0e6");
    R(x + 28, y + 2, 9, 3, "#2a2a2a");
  } else {
    R(x + 14, y + 9, 9, 2, "#f4f0e6");
    piece(x + 32, y + 4, 9, "#2a2a2a");
  }
}

function sparkle(x: number, y: number, t: number, ph: number): void {
  const k = Math.floor((t + ph) / 3) % 4;
  if (k === 3) return;
  const r = 1 + k;
  R(x - r, y, r * 2 + 1, 1, "#fff6a0");
  R(x, y - r, 1, r * 2 + 1, "#fff6a0");
}

/* ---------------------------------------------------------------- */
/* The scenes                                                        */
/* ---------------------------------------------------------------- */

const KX = 300;
const KY = GY - 32;
const KS = 1.5;

function minions(t: number, mode: "idle" | "cheer" | "flee" | "snicker"): void {
  const spots: [number, number, number][] = [
    [214, GY + 18, 2], [236, GY + 30, 2], [262, GY + 22, 2],
    [340, GY + 32, 2], [358, GY + 18, 2], [186, GY + 28, 2],
  ];
  spots.forEach(([x, y, s], i) => {
    if (mode === "flee") {
      minion(x + t * (3 + i) , y, s, t, i, false);
      return;
    }
    const jig = mode === "snicker" ? Math.round(Math.sin(t * 1.3 + i) * 1) : 0;
    minion(x + jig, y - (mode === "cheer" ? Math.round(Math.abs(Math.sin(t / 2 + i)) * 6) : 0), s, t, i, true);
  });
}

function startScene(t: number): void {
  backdrop(t, 0.5);
  throne(KX, GY);
  barrel(172, GY + 24);
  const heroX = Math.min(70, -20 + t * 3);
  const walking = heroX < 70;
  board(152, GY - 6, "up", t > 34 ? Math.min(6, (t - 34) * 0.6) : 0);
  minions(t, "idle");
  ratKing(KX, KY, KS, t > 24 ? "grin" : "idle", t);
  hero(heroX, GY + 20, 5, walking ? "walk" : "stand", t);
  for (let i = 0; i < 4; i++) sparkle(240 + i * 30, 70 + (i % 2) * 24, t, i * 4);
}

function winScene(t: number): void {
  backdrop(t, 1);
  throne(KX, GY);
  barrel(172, GY + 24);
  board(152, GY - 6, "black-down", 0);
  minions(t, "flee");
  ratKing(KX, KY, KS, "shock", t);
  // The crown flies off his head, falls, and rolls away.
  const kt = Math.min(t, 40);
  const startY = KY - 111;
  const cy = Math.min(startY + (-9 * kt + 0.45 * kt * kt), GY + 26);
  const cx = KX - 8 - Math.min(kt, 26) * 3.5 - Math.max(0, kt - 26);
  c.save();
  c.translate(cx, cy);
  c.rotate(cy < GY + 26 ? kt * 0.5 : 0);
  R(-11, -3, 22, 5, "#6a6a6a");
  ["#d32f2f", "#f9a825", "#1976d2", "#c0c0c0", "#388e3c"].forEach((col, i) =>
    P([[-10 + i * 4.5, -3], [-5.5 + i * 4.5, -3], [-8 + i * 4.5, -10]], col),
  );
  c.restore();
  hero(70, GY + 20, 5, "cheer", t);
  for (let i = 0; i < 10; i++) {
    const px = 40 + rnd(i, 3) * 300 + Math.sin(t / 4 + i) * 6;
    const py = ((t * (2 + (i % 3)) + rnd(i, 9) * 200) % 180) + 6;
    R(px, py, 3, 3, ["#fff6a0", "#9be564", "#6ec6ff", "#ff8fab"][i % 4]);
  }
}

function mateScene(t: number): void {
  backdrop(t, 0);
  throne(KX, GY);
  barrel(172, GY + 24);
  board(152, GY - 6, "white-down", 0);
  minions(t, "cheer");
  ratKing(KX, KY, KS, "laugh", t);
  hero(66, GY + 20, 5, "slump", t);
  // Bottle caps thrown in the air by the gang.
  for (let i = 0; i < 6; i++) {
    const ph = (t * 1.6 + i * 9) % 30;
    const x = 190 + i * 24;
    R(x, GY - 20 - Math.sin((ph / 30) * Math.PI) * 60, 4, 4, ["#d32f2f", "#f9a825", "#1976d2"][i % 3]);
  }
  for (let i = 0; i < 4; i++) sparkle(130 + i * 70, 40 + (i % 2) * 16, t, i * 3);
}

function resignScene(t: number): void {
  backdrop(t, 0);
  throne(KX, GY);
  barrel(172, GY + 24);
  board(152, GY - 6, t > 26 ? "white-flat" : "up", 0);
  minions(t, "snicker");
  ratKing(KX, KY, KS, "sneer", t);
  hero(66, GY + 20, 5, "kneel", t);
  // A white flag on a stick, waving.
  R(106, GY - 44, 2, 56, "#8a6a3a");
  const w = Math.sin(t / 2) * 3;
  P([[108, GY - 44], [134, GY - 40 + w], [132, GY - 28 + w], [108, GY - 30]], "#fdfdfd");
  L([[108, GY - 37], [133, GY - 34 + w]], "#cfcfcf", 1);
}

function drawScene(t: number): void {
  backdrop(t, 0.3);
  throne(KX, GY);
  barrel(172, GY + 24);
  board(152, GY - 6, "up", 0);
  minions(t, "idle");
  ratKing(KX, KY, KS, "sneer", t);
  hero(70, GY + 20, 5, "stand", t);
}

const SCENES: Record<RatKingSceneId, (t: number) => void> = {
  start: startScene,
  win: winScene,
  mate: mateScene,
  resign: resignScene,
  draw: drawScene,
};

/** Draw frame `t` of a Rat King scene. */
export function drawRatKingScene(
  context: CanvasRenderingContext2D,
  scene: RatKingSceneId,
  t: number,
): void {
  c = context;
  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, RK_W, RK_H);
  SCENES[scene](t);
  // A dark vignette so the middle of the hall is the brightest.
  const g = c.createRadialGradient(RK_W / 2, RK_H / 2, 60, RK_W / 2, RK_H / 2, 260);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,0.45)");
  c.fillStyle = g;
  c.fillRect(0, 0, RK_W, RK_H);
}

export interface RatKingLine {
  who: "You" | "Rat King";
  text: string;
}

/** The title and the conversation shown with each Rat King scene. */
export const RAT_KING_SCENES: Record<RatKingSceneId, { title: string; lines: RatKingLine[] }> = {
  start: {
    title: "The Rat King holds court.",
    lines: [
      { who: "Rat King", text: "Well, well. A little human in my sewer. And look at that. You took my boys' tails." },
      { who: "You", text: "I'm looking for Jalca Unchained. Did he come through here?" },
      { who: "Rat King", text: "Maybe he did. Maybe he didn't." },
      { who: "You", text: "And the king? Do you know anything about the mad king?" },
      { who: "Rat King", text: "Heh heh. Maybe I do. Maybe I know a lot." },
      { who: "Rat King", text: "But nothing is free in my sewer, kid. Not even a word." },
      { who: "Rat King", text: "Play me a game of chess. Beat me, and I will talk. Lose, and you leave with nothing." },
      { who: "You", text: "Then set up the board." },
    ],
  },
  win: {
    title: "You defeated the Rat King!",
    lines: [
      { who: "Rat King", text: "Impossible! My crown! Nobody beats the Rat King." },
      { who: "Rat King", text: "Hmph. A deal is a deal." },
      { who: "Rat King", text: "Jalca Unchained ran right past here. Down the storm drain, to the outfall. He was in a big hurry." },
      { who: "You", text: "And the king? Where is he?" },
      { who: "Rat King", text: "That, I can't tell you. I don't know. But I know one thing: the king is truly, completely mad." },
      { who: "Rat King", text: "Now go, before I change my mind." },
    ],
  },
  mate: {
    title: "Checkmate.",
    lines: [
      { who: "Rat King", text: "Checkmate! Ha ha ha! Nobody beats the Rat King!" },
      { who: "Rat King", text: "No answers for you today, kid. Go home and practise." },
    ],
  },
  resign: {
    title: "You gave up.",
    lines: [
      { who: "Rat King", text: "You give up? Already? Squeak, squeak, squeak." },
      { who: "Rat King", text: "Come back when you are braver, kid. My gang will be waiting." },
    ],
  },
  draw: {
    title: "A draw.",
    lines: [
      { who: "Rat King", text: "A draw? Bah! That is not winning, and it is not losing." },
      { who: "Rat King", text: "Sit down. We play again." },
    ],
  },
};
