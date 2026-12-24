/**
 * The death scene: a detailed pixel picture of the player lying on the
 * ground and what finished them, with a sign of how it happened (claw marks,
 * bandages, a broken bowl...). Drawn in code on a 384x216 canvas, a function of
 * the animation frame `t` (about 10 per second).
 */
import { DANGER_NAMES, type DangerType } from "./engine";
import { drawDangerLarge } from "./draw";
import { heroIsFemale } from "./hero-gender";

export const DEATH_W = 384;
export const DEATH_H = 216;

/** What ended the run: a killer, or the bad dish on level 6. */
export type DeathCause = DangerType | "rat";

type Setting = "forest" | "river" | "mountain" | "dungeon";

function settingOf(cause: DeathCause): Setting {
  switch (cause) {
    case "jaguar":
      return "forest";
    case "croc":
      return "river";
    case "bigfoot":
      return "mountain";
    default:
      return "dungeon";
  }
}

/** The caption under the scene: how the player died. */
export function deathCaption(cause: DeathCause): string {
  switch (cause) {
    case "jaguar":
      return "The jaguar was too fast. It jumped down from the branch above you and its claws did the rest.";
    case "croc":
      return "The crocodile came out of the water without a sound. One snap of its jaws, and it was over.";
    case "bigfoot":
      return "Bigfoot roared and hit you so hard that you sank into the snow. You could not get up.";
    case "zombie":
      return "The zombie grabbed you with its cold hands and pulled you down.";
    case "mummy":
      return "The mummy wrapped you in its old, dusty bandages until you could not move.";
    case "werewolf":
      return "The werewolf howled at the moon, then jumped on you. Its claws left deep marks.";
    case "rat":
      return "The roasted rat was bad. You felt very, very sick and fell down.";
    default:
      return `The ${DANGER_NAMES[cause] ?? "danger"} caught you in the dark.`;
  }
}

let c: CanvasRenderingContext2D;
const GY = 150;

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

type Pt = [number, number];

/** A filled pixel polygon (scanline, no smoothing). */
function P(pts: Pt[], col: string): void {
  c.fillStyle = col;
  let lo = Infinity;
  let hi = -Infinity;
  for (const p of pts) {
    lo = Math.min(lo, p[1]);
    hi = Math.max(hi, p[1]);
  }
  for (let y = Math.floor(lo); y <= Math.ceil(hi); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
    }
    xs.sort((m, n) => m - n);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const x0 = Math.round(xs[i]);
      c.fillRect(x0, y, Math.max(1, Math.round(xs[i + 1]) - x0), 1);
    }
  }
}

/** A thick pixel line. */
function L(x0: number, y0: number, x1: number, y1: number, w: number, col: string): void {
  c.fillStyle = col;
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const y = y0 + ((y1 - y0) * i) / n;
    c.fillRect(Math.round(x - w / 2), Math.round(y - w / 2), w, w);
  }
}

function rnd(a: number, b = 0): number {
  let x = (a * 374761393 + b * 668265263) | 0;
  x = ((x ^ (x >> 13)) * 1274126177) | 0;
  return ((x ^ (x >> 16)) >>> 0) / 4294967295;
}

function bands(cols: string[], height: number): void {
  const h = Math.ceil(height / cols.length);
  cols.forEach((col, i) => R(0, i * h, DEATH_W, h + 1, col));
}

function specks(y0: number, y1: number, n: number, col: string, w = 4, h = 2): void {
  for (let i = 0; i < n; i++) {
    R(rnd(i, 3) * (DEATH_W - 6), y0 + rnd(i, 4) * (y1 - y0), w, h, col);
  }
}

function moon(x: number, y: number, r: number, col = "#e9e6c8", crescent = true): void {
  E(x, y, r, r, col);
  E(x - r * 0.25, y - r * 0.15, Math.round(r * 0.8), Math.round(r * 0.8), "rgba(255,255,255,.18)");
  if (crescent) E(x + Math.round(r * 0.45), y - Math.round(r * 0.2), r - 1, r - 1, "#0d1a22");
}

function drip(x: number, y: number, len: number, col: string): void {
  R(x, y, 2, len, col);
  E(x + 1, y + len, 2, 2, col);
}

/* ------------------------------------------------------------------ */
/* Backdrops                                                           */
/* ------------------------------------------------------------------ */

function forestBackdrop(t: number): void {
  bands(["#070b18", "#0a1220", "#0d1a22", "#11251f", "#16301f", "#1a3a22"], GY);
  moon(318, 36, 15);
  for (let i = 0; i < 40; i++) {
    const tw = (t + i * 7) % 24 < 2 ? "#ffffff" : "#8fa0c8";
    R(rnd(i, 1) * 380, rnd(i, 2) * 70, 1, 1, tw);
  }
  // Far trees, then near trunks with leaf clumps.
  for (let i = 0; i < 16; i++) {
    const x = i * 26 + Math.floor(rnd(i) * 10) - 4;
    R(x, 70, 7, 90, "#101a14");
    E(x + 3, 66, 17, 15, "#0e2416");
  }
  for (let i = 0; i < 9; i++) {
    const x = i * 46 + 10 + Math.floor(rnd(i, 9) * 14);
    R(x, 40, 11, 120, "#1b130d");
    R(x + 2, 40, 2, 120, "#2c2016");
    R(x + 8, 44, 1, 110, "#120c08");
    E(x + 5, 38 + Math.floor(rnd(i, 2) * 10), 24, 20, "#10301a");
    E(x - 6, 52, 14, 10, "#14381f");
    E(x + 18, 54, 12, 9, "#0d2a16");
  }
  R(0, GY - 2, DEATH_W, 70, "#1c3b22");
  R(0, GY - 2, DEATH_W, 3, "#27502e");
  specks(GY + 4, GY + 62, 55, "#2a5832");
  specks(GY + 4, GY + 62, 30, "#12281a", 5, 2);
  // Ferns and fallen leaves.
  for (let i = 0; i < 12; i++) {
    const fx = 6 + i * 32 + Math.floor(rnd(i, 5) * 14);
    for (let k = -3; k <= 3; k++) L(fx, GY + 8, fx + k * 3, GY - 5 + Math.abs(k) * 2, 1, "#2f6a36");
  }
  // Mist along the ground.
  c.fillStyle = "rgba(160,200,170,0.07)";
  c.fillRect(0, GY - 16, DEATH_W, 22);
}

function riverBackdrop(t: number): void {
  bands(["#08102a", "#0c1838", "#12234a", "#1a3358", "#264a6c"], 98);
  moon(64, 34, 16, "#dfe6f2", false);
  for (let i = 0; i < 40; i++) {
    const tw = (t + i * 5) % 20 < 2 ? "#ffffff" : "#9db0d8";
    R(rnd(i, 1) * 380, rnd(i, 2) * 60, 1, 1, tw);
  }
  // Far bank with palms.
  R(0, 90, DEATH_W, 12, "#0f2a2a");
  for (let i = 0; i < 12; i++) {
    const x = 14 + i * 34 + Math.floor(rnd(i, 3) * 10);
    R(x, 58, 3, 36, "#0b1f20");
    for (let k = -3; k <= 3; k++) L(x + 1, 58, x + 1 + k * 8, 62 + Math.abs(k) * 5, 2, "#0b2a22");
  }
  // Moonlit river.
  R(0, 98, DEATH_W, 60, "#1b4a6b");
  R(0, 98, DEATH_W, 8, "#285f86");
  for (let i = 0; i < 26; i++) {
    const x = ((i * 53 + t * 2) % 420) - 20;
    R(x, 104 + (i % 6) * 8, 16 + (i % 3) * 6, 1, "#4a93ba");
  }
  for (let k = 0; k < 6; k++) R(52 - k * 4 + (t % 3), 100 + k * 3, 24 + k * 8, 1, "rgba(223,230,242,.55)");
  // Muddy bank.
  R(0, GY - 2, DEATH_W, 70, "#3b3a26");
  R(0, GY - 2, DEATH_W, 4, "#575535");
  specks(GY + 4, GY + 62, 50, "#4d4c32");
  specks(GY + 4, GY + 62, 22, "#2a2a1a", 6, 2);
  for (let i = 0; i < 16; i++) {
    const x = 6 + i * 24 + Math.floor(rnd(i, 7) * 12);
    for (let k = -1; k <= 1; k++) L(x, GY, x + k * 3, GY - 30 - (i % 3) * 5, 2, "#2f5a30");
    R(x - 1, GY - 38 - (i % 3) * 5, 4, 7, "#5a3a20");
  }
}

function mountainBackdrop(t: number): void {
  bands(["#141a30", "#1c2540", "#26324e", "#364260", "#4a5878"], 130);
  for (let i = 0; i < 70; i++) {
    const tw = (t + i * 3) % 18 < 2 ? "#ffffff" : "#aab6d6";
    R(rnd(i, 1) * 380, rnd(i, 2) * 60, 1, 1, tw);
  }
  // Layered peaks with snow caps and rock shading.
  const peaks: [number, number, number][] = [
    [40, 54, 90],
    [150, 34, 110],
    [270, 60, 95],
    [360, 44, 80],
  ];
  for (const [px, top, w] of peaks) {
    P([[px, top], [px + w, GY], [px - w, GY]], "#4a5470");
    P([[px, top], [px + w, GY], [px + 6, GY]], "#39435c");
    P([[px, top], [px + 20, top + 28], [px + 8, top + 24], [px, top + 32], [px - 9, top + 22], [px - 20, top + 28]], "#eef3fa");
  }
  // Snowy ground with drifts.
  R(0, GY - 2, DEATH_W, 70, "#dfe7f0");
  for (let i = 0; i < 8; i++) E(i * 52 + 20, GY + 2, 34, 5, "#eef3fa");
  specks(GY + 6, GY + 62, 50, "#bccad9", 5, 1);
  specks(GY + 6, GY + 62, 20, "#ffffff", 7, 2);
  // Pines.
  for (const px of [24, 356, 340]) {
    R(px - 2, GY - 12, 5, 16, "#4a3220");
    for (let k = 0; k < 5; k++) P([[px, GY - 70 + k * 14], [px + 16 - k, GY - 28 + k * 5 - 4], [px - 16 + k, GY - 28 + k * 5 - 4]], k % 2 ? "#1f4a30" : "#173a26");
    for (let k = 0; k < 5; k++) R(px - 8 + k * 3, GY - 44 + k * 9, 6, 2, "#eef3fa");
  }
  // Falling snow.
  for (let i = 0; i < 60; i++) {
    const sx = (rnd(i, 9) * 384 + t * 1.2) % 384;
    const sy = (rnd(i, 10) * 190 + t * 3) % 190;
    R(sx, sy, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1, "#ffffff");
  }
}

function dungeonBackdrop(t: number): void {
  R(0, 0, DEATH_W, GY, "#25212e");
  for (let y = 0; y < GY; y += 12) {
    R(0, y, DEATH_W, 2, "#17141e");
    const o = ((y / 12) % 2) * 12;
    for (let x = o; x < DEATH_W; x += 24) {
      R(x, y, 2, 12, "#17141e");
      R(x + 3, y + 3, 8, 2, "#322d3f");
    }
  }
  specks(0, GY, 40, "#2e293a", 10, 3);
  // Moss in the cracks and a barred window.
  for (let i = 0; i < 10; i++) R(rnd(i, 21) * 370, rnd(i, 22) * 120 + 10, 10, 3, "#2a4a30");
  R(162, 14, 60, 62, "#0a0a14");
  R(158, 10, 68, 6, "#4a4558");
  R(158, 76, 68, 6, "#4a4558");
  for (let x = 170; x < 222; x += 14) R(x, 14, 4, 62, "#5a5468");
  // Chains.
  for (let i = 0; i < 9; i++) {
    E(40 + (i % 2), 12 + i * 8, 3, 4, "#6a6478");
    E(40 + (i % 2), 12 + i * 8, 1, 2, "#25212e");
  }
  R(36, 84, 10, 6, "#6a6478");
  R(0, GY - 2, DEATH_W, 70, "#3a3547");
  R(0, GY - 2, DEATH_W, 3, "#4a4558");
  for (let i = 0; i < 7; i++) R(i * 58 + ((i * 17) % 20), GY, 2, 70, "#2a2635");
  for (let j = 0; j < 4; j++) R(0, GY + 12 + j * 14, DEATH_W, 1, "#2a2635");
  specks(GY + 4, GY + 62, 24, "#4a4560", 8, 2);
  // Torches.
  for (const tx of [96, 300]) {
    const f = t % 3;
    R(tx - 1, 70, 5, 20, "#4a3a2a");
    R(tx - 5, 64 + (f ? 0 : 1), 13, 8, "#6a5a40");
    E(tx + 2, 58 + (f ? 0 : 1), 7, 10, "#ff9a3c");
    E(tx + 2, 55 + (f ? 0 : 1), 4, 7, "#ffe27a");
    const g = c.createRadialGradient(tx + 2, 60, 3, tx + 2, 60, 80);
    g.addColorStop(0, `rgba(255,154,60,${0.3 + 0.05 * f})`);
    g.addColorStop(1, "rgba(255,154,60,0)");
    c.fillStyle = g;
    c.fillRect(tx - 80, 0, 164, GY);
  }
}

function backdrop(set: Setting, t: number): void {
  if (set === "forest") forestBackdrop(t);
  else if (set === "river") riverBackdrop(t);
  else if (set === "mountain") mountainBackdrop(t);
  else dungeonBackdrop(t);
}

/* ------------------------------------------------------------------ */
/* The player                                                          */
/* ------------------------------------------------------------------ */

interface PlayerLook {
  skin: string;
  /** Show claw slashes across the tunic. */
  slashes?: boolean;
  /** Show the green look of poison. */
  sick?: boolean;
}

const PX = 74;
const PY = 128;

/** The player lying on the ground, head to the left. */
function player(t: number, look: PlayerLook): void {
  const x0 = PX;
  const y0 = PY;
  const skin = look.skin;
  E(x0 + 54, GY + 4, 62, 5, "rgba(0,0,0,.4)");
  // Legs and boots.
  R(x0 + 80, y0 + 12, 36, 9, "#3a3040");
  R(x0 + 80, y0 + 12, 36, 2, "#4a4058");
  R(x0 + 80, y0 + 21, 36, 8, "#2e2634");
  R(x0 + 114, y0 + 10, 12, 11, "#5a3a20");
  R(x0 + 114, y0 + 21, 12, 9, "#4a2e18");
  R(x0 + 124, y0 + 10, 3, 11, "#2e1c10");
  R(x0 + 124, y0 + 21, 3, 9, "#2e1c10");
  // Tunic with shading, belt and a torn hem.
  R(x0 + 24, y0 + 6, 58, 24, "#2b6cc4");
  R(x0 + 24, y0 + 6, 58, 3, "#4a8ae0");
  R(x0 + 24, y0 + 26, 58, 4, "#1f4f94");
  for (let i = 0; i < 5; i++) R(x0 + 24 + i * 12, y0 + 24, 6, 6, "#1f4f94");
  R(x0 + 58, y0 + 6, 6, 24, "#6a4a20");
  R(x0 + 59, y0 + 14, 4, 6, "#e0b63a");
  // Near arm flung back above the head, with a limp hand.
  R(x0 - 18, y0 + 9, 44, 7, "#2b6cc4");
  R(x0 - 18, y0 + 9, 44, 2, "#4a8ae0");
  R(x0 - 26, y0 + 9, 10, 8, "#f1e6c8");
  E(x0 - 30, y0 + 13, 5, 4, skin);
  for (let i = 0; i < 3; i++) R(x0 - 36 + i * 2, y0 + 15 + i, 3, 2, skin);
  // Head: hair, face, ear.
  E(x0 + 8, y0 + 18, 15, 14, skin);
  E(x0 + 18, y0 + 20, 4, 5, skin);
  E(x0 + 18, y0 + 20, 2, 3, "rgba(0,0,0,.18)");
  E(x0 + 5, y0 + 9, 15, 8, "#26211f");
  R(x0 - 8, y0 + 8, 8, 14, "#26211f");
  R(x0 + 10, y0 + 8, 12, 5, "#26211f");
  for (let i = 0; i < 4; i++) R(x0 - 6 + i * 6, y0 + 14, 2, 5, "#26211f");
  if (heroIsFemale()) {
    // Long hair spread on the ground behind her head, and a pink bow.
    R(x0 - 30, y0 + 16, 26, 9, "#26211f");
    R(x0 - 36, y0 + 22, 22, 6, "#26211f");
    R(x0 - 2, y0 + 24, 14, 4, "#26211f");
    R(x0 + 2, y0 + 2, 7, 6, "#e8708f");
    R(x0 + 10, y0 + 2, 7, 6, "#e8708f");
    R(x0 + 8, y0 + 4, 3, 3, "#b8456a");
  }
  // Face: crossed-out eyes, red cheeks, a limp mouth.
  for (const ex of [x0 + 2, x0 + 11]) {
    L(ex, y0 + 15, ex + 4, y0 + 19, 1, "#1a1a1a");
    L(ex + 4, y0 + 15, ex, y0 + 19, 1, "#1a1a1a");
  }
  E(x0 - 1, y0 + 22, 3, 2, look.sick ? "#6aa84a" : "#e89a8a");
  E(x0 + 13, y0 + 23, 3, 2, look.sick ? "#6aa84a" : "#e89a8a");
  R(x0 + 4, y0 + 26, 7, 2, "#6a3030");
  R(x0 + 6, y0 + 28, 3, 1, "#e87a8a");
  if (look.sick) {
    // A green tint over the whole face.
    c.fillStyle = "rgba(120,200,70,.35)";
    for (let y = -14; y <= 14; y++) {
      const half = Math.floor(15 * Math.sqrt(1 - (y * y) / 196));
      c.fillRect(x0 + 8 - half, y0 + 18 + y, half * 2, 1);
    }
  }
  if (look.slashes) {
    // Three claw slashes across the tunic.
    for (let i = 0; i < 3; i++) {
      L(x0 + 34 + i * 7, y0 + 4, x0 + 50 + i * 7, y0 + 30, 2, "#1a2a50");
      L(x0 + 36 + i * 7, y0 + 5, x0 + 51 + i * 7, y0 + 28, 1, "#c0392b");
    }
  }
  // Dizzy stars circle the head.
  for (let i = 0; i < 3; i++) {
    const a = t / 3 + i * 2.09;
    const sx = x0 + 8 + Math.cos(a) * 20;
    const sy = y0 - 2 + Math.sin(a) * 5;
    R(sx, sy - 2, 1, 5, "#ffe066");
    R(sx - 2, sy, 5, 1, "#ffe066");
    R(sx - 1, sy - 1, 3, 3, "#fff1a8");
  }
  // Two lost spell sparks float up from the open hand.
  for (let i = 0; i < 3; i++) {
    const k = (t * 1.1 + i * 13) % 40;
    c.globalAlpha = Math.max(0, 1 - k / 40);
    E(x0 - 32 + Math.sin(t / 5 + i * 2) * 5 + i * 5, y0 + 4 - k, 2, 2, i % 2 ? "#8fd0ff" : "#ffe27a");
    c.globalAlpha = 1;
  }
  // The spirit leaves the body.
  const k = (t * 1.2) % 60;
  const a = Math.max(0, 1 - k / 60);
  const gx = x0 + 8 + Math.sin(t / 4) * 6;
  const gy = y0 - 24 - k;
  c.globalAlpha = a * 0.92;
  if (heroIsFemale()) {
    R(gx - 10, gy - 2, 4, 16, "#f2f6ff");
    R(gx + 7, gy - 2, 4, 16, "#f2f6ff");
    R(gx - 5, gy - 11, 4, 4, "#ffc0d4");
    R(gx + 2, gy - 11, 4, 4, "#ffc0d4");
  }
  E(gx, gy, 8, 9, "#f2f6ff");
  R(gx - 8, gy, 17, 11, "#f2f6ff");
  R(gx - 8, gy + 11, 4, 3, "#f2f6ff");
  R(gx - 2, gy + 11, 4, 5, "#f2f6ff");
  R(gx + 4, gy + 11, 4, 3, "#f2f6ff");
  R(gx - 5, gy - 2, 3, 5, "#2a2a3a");
  R(gx + 2, gy - 2, 3, 5, "#2a2a3a");
  R(gx - 2, gy + 5, 4, 3, "#2a2a3a");
  c.globalAlpha = 1;
}

/* ------------------------------------------------------------------ */
/* The killers                                                         */
/* ------------------------------------------------------------------ */

function jaguar(t: number): void {
  // The branch it jumped from, with leaves still falling.
  L(210, 0, 300, 18, 9, "#2a1c12");
  L(300, 18, 384, 6, 7, "#2a1c12");
  E(270, 22, 22, 9, "#0f2e18");
  E(330, 12, 20, 8, "#12381c");
  for (let i = 0; i < 7; i++) {
    const k = (t * 1.3 + i * 17) % 130;
    const lx = 190 + i * 26 + Math.sin(t / 6 + i) * 8;
    R(lx, 22 + k, 4, 2, i % 2 ? "#2f6a36" : "#4a8a3a");
  }
  // Paw prints leading in from the right.
  for (let i = 0; i < 4; i++) {
    const px = 352 - i * 18;
    const py = GY + 20 + (i % 2) * 6;
    E(px, py, 4, 3, "#12281a");
    for (const dx of [-5, -2, 2, 5]) R(px + dx - 1, py - 6, 2, 2, "#12281a");
  }
  const x = 168;
  const y = 70;
  c.fillStyle = "rgba(0,0,0,.4)";
  E(x + 90, GY + 6, 86, 6, "rgba(0,0,0,.45)");
  // Tail curling up behind.
  L(x + 168, y + 78, x + 188, y + 70, 7, "#d9a23a");
  L(x + 188, y + 70, x + 196, y + 44, 6, "#d9a23a");
  L(x + 196, y + 44, x + 182, y + 28, 5, "#d9a23a");
  R(x + 176, y + 24, 9, 6, "#2a1c12");
  // Back legs and front legs.
  P([[x + 130, y + 62], [x + 160, y + 58], [x + 168, y + 96], [x + 176, y + 106], [x + 142, y + 106], [x + 138, y + 90]], "#c8921f");
  R(x + 142, y + 100, 38, 8, "#e8b84a");
  for (const lx of [x + 8, x + 40]) {
    P([[lx, y + 56], [lx + 24, y + 56], [lx + 20, y + 96], [lx + 28, y + 106], [lx - 6, y + 106], [lx, y + 84]], "#c8921f");
    R(lx - 6, y + 100, 34, 8, "#e8b84a");
    for (const cx of [lx - 5, lx + 2, lx + 9]) R(cx, y + 108, 2, 5, "#f2f2f2");
  }
  // Body with a pale belly and black rosettes.
  P([[x + 6, y + 38], [x + 60, y + 24], [x + 124, y + 30], [x + 164, y + 52], [x + 166, y + 74], [x + 120, y + 82], [x + 50, y + 84], [x + 4, y + 70]], "#e0a82e");
  P([[x + 20, y + 74], [x + 60, y + 80], [x + 120, y + 78], [x + 150, y + 72], [x + 120, y + 84], [x + 50, y + 86]], "#f6e2b0");
  for (let i = 0; i < 18; i++) {
    const rx = x + 20 + (i % 6) * 24 + (i % 2) * 8;
    const ry = y + 38 + Math.floor(i / 6) * 14 + (i % 3) * 2;
    E(rx, ry, 6, 4, "#26180e");
    E(rx, ry, 3, 2, "#e0a82e");
  }
  // Head turned toward the player, mouth open, fangs bared.
  E(x - 22, y + 38, 26, 22, "#e0a82e");
  P([[x - 6, y + 22], [x - 14, y + 4], [x - 4, y + 12]], "#e0a82e");
  P([[x - 30, y + 20], [x - 36, y + 2], [x - 22, y + 14]], "#e0a82e");
  R(x - 36, y + 3, 4, 6, "#26180e");
  P([[x - 46, y + 42], [x - 56, y + 52], [x - 40, y + 58], [x - 20, y + 56]], "#f6e2b0");
  R(x - 54, y + 46, 8, 5, "#3a1a1a");
  P([[x - 56, y + 52], [x - 40, y + 60], [x - 24, y + 56], [x - 38, y + 52]], "#c43a4a");
  for (const fx of [x - 52, x - 38, x - 28]) P([[fx, y + 50], [fx + 3, y + 50], [fx + 1, y + 58]], "#ffffff");
  R(x - 60, y + 40, 8, 5, "#26180e");
  E(x - 28, y + 34, 5, 4, "#c8f06a");
  R(x - 29, y + 32, 2, 6, "#12200a");
  for (let i = 0; i < 4; i++) E(x - 10 + i * 5, y + 30 + (i % 2) * 5, 2, 2, "#26180e");
  E(x - 30, y + 28, 7, 2, "#26180e");
  // Whiskers.
  for (let i = 0; i < 3; i++) L(x - 52, y + 46 + i * 2, x - 72, y + 42 + i * 5, 1, "#f2f2f2");
}

function croc(t: number): void {
  c.save();
  // Slide the crocodile right so its open jaws are over the player's chest, not the face.
  c.translate(58, 0);
  crocBody(t);
  c.restore();
}

function crocBody(t: number): void {
  const wob = Math.sin(t / 5) * 1.2;
  // The water behind the croc: it rose out of the river.
  E(260, 126, 92, 12, "#1b4a6b");
  E(262, 124, 80, 7, "#2f6e94");
  // Tail dipping into the water, right.
  P([[300, 118], [360, 124], [372, 132], [350, 134], [300, 136]], "#3d7a3a");
  P([[310, 120], [356, 126], [368, 131], [350, 130]], "#4f9648");
  for (let i = 0; i < 8; i++) P([[308 + i * 7, 118 - (i % 2) * 2], [313 + i * 7, 111 + (i % 2)], [318 + i * 7, 119]], "#2d5a2a");
  // Hind leg and webbed foot.
  P([[246, 128], [262, 128], [264, 152], [276, 156], [240, 156], [246, 144]], "#3d7a3a");
  R(242, 152, 12, 4, "#2d5a2a");
  // The long body with a bumpy back and pale belly.
  P([[150, 96], [208, 84], [276, 96], [312, 112], [306, 134], [250, 140], [190, 134], [150, 124]], "#3f8040");
  P([[160, 118], [200, 124], [250, 134], [304, 130], [250, 142], [190, 136], [160, 126]], "#c9d49a");
  for (let i = 0; i < 12; i++) {
    const bx = 170 + i * 11;
    const by = 90 - Math.round(Math.sin(i * 0.6) * 4) + (i > 6 ? 8 + (i - 6) * 2 : 0);
    P([[bx, by + 10], [bx + 5, by - 3], [bx + 10, by + 10]], "#2a5a2a");
    P([[bx + 2, by + 8], [bx + 5, by], [bx + 8, by + 8]], "#55a04a");
  }
  for (let i = 0; i < 14; i++) E(176 + (i % 7) * 18, 104 + Math.floor(i / 7) * 13, 4, 3, "#4f9648");
  // Front leg planted on the bank, claws on the ground.
  P([[176, 124], [196, 124], [198, 150], [208, 154], [168, 154], [172, 140]], "#3d7a3a");
  for (const cx of [170, 178, 186, 194]) R(cx, 154, 3, 4, "#f2f2f2");
  // Long snout with the jaws wide open.
  const open = 20 + Math.round(wob * 2);
  P([[150, 96], [100, 86], [30, 92], [28, 100], [60, 100], [100, 104], [150, 116]], "#3f8040");
  P([[150, 124], [104, 118 + open * 0.4], [44, 112 + open], [36, 118 + open], [88, 128 + open], [150, 138]], "#3f8040");
  P([[90, 108], [40, 106], [44, 112 + open], [100, 114]], "#7a1e2a");
  P([[60, 108], [40, 106], [44, 112 + open], [70, 110]], "#a02a3a");
  // Throat and tongue.
  P([[100, 112], [62, 114 + open * 0.7], [94, 120 + open * 0.5]], "#d85a6a");
  // Teeth in both jaws.
  for (let i = 0; i < 10; i++) {
    const tx = 40 + i * 9;
    P([[tx, 100 + i * 0.5], [tx + 4, 100 + i * 0.5], [tx + 2, 109]], "#fffbe8");
    P([[tx + 2, 112 + open - i * 0.2], [tx + 6, 112 + open - i * 0.2], [tx + 4, 104 + open - i * 0.4]], "#fffbe8");
  }
  // Nostrils, the brow ridge and a cold yellow eye with a slit pupil.
  R(34, 92, 4, 3, "#143018");
  E(128, 90, 11, 7, "#55a04a");
  E(128, 91, 7, 5, "#f2d548");
  R(127, 87, 3, 8, "#10140a");
  R(120, 86, 16, 2, "#2a5a2a");
  // Scale pattern on the head.
  for (let i = 0; i < 8; i++) R(60 + i * 10, 94 + (i % 2) * 3, 5, 2, "#55a04a");
  // Splashes and drops where the water was.
  for (let i = 0; i < 14; i++) {
    const k = (t * 2 + i * 7) % 26;
    const sx = 200 + i * 9 + Math.sin(i * 3) * 6;
    R(sx, 120 - k + (k * k) / 26, 2, 2, "#cfe8f6");
  }
  for (let k = 0; k < 3; k++) {
    E(290, 134, 26 + ((t + k * 6) % 18) * 2, 4 + ((t + k * 6) % 18) / 2, "rgba(207,232,246,.15)");
  }
  // The player's boot floats in the water.
  R(292, 132 + wob, 12, 6, "#5a3a20");
  R(300, 128 + wob, 6, 10, "#5a3a20");
}

function bigfoot(t: number): void {
  const x = 228;
  const y = 22;
  E(x + 40, GY + 6, 70, 6, "rgba(0,0,0,.35)");
  // The crater in the snow around the player, and giant footprints.
  E(PX + 58, GY + 2, 80, 9, "#b9c8d8");
  E(PX + 58, GY + 4, 70, 6, "#a8b8cc");
  for (let i = 0; i < 2; i++) {
    const fx = 130 + i * 76;
    E(fx, GY + 24, 20, 8, "#aebccf");
    E(fx, GY + 25, 17, 6, "#c8d4e2");
    for (let k = 0; k < 5; k++) E(fx - 14 + k * 7, GY + 15 + Math.abs(k - 2), 3, 3, "#aebccf");
  }
  // Legs and big feet.
  for (const lx of [x + 6, x + 52]) {
    P([[lx, y + 86], [lx + 30, y + 86], [lx + 26, y + 120], [lx + 34, y + 128], [lx - 6, y + 128], [lx - 2, y + 112]], "#3a2616");
    R(lx - 8, y + 120, 44, 10, "#2a1a0e");
    for (let k = 0; k < 4; k++) R(lx - 6 + k * 10, y + 128, 7, 4, "#cdbfa8");
    for (let k = 0; k < 6; k++) R(lx - 2 + k * 5, y + 92 + (k % 2) * 8, 3, 14, "#5a3a22");
  }
  // Huge body of shaggy fur.
  P([[x - 10, y + 46], [x + 20, y + 22], [x + 70, y + 24], [x + 104, y + 48], [x + 100, y + 96], [x + 60, y + 106], [x + 14, y + 106], [x - 14, y + 94]], "#4a2f1c");
  for (let i = 0; i < 70; i++) {
    const fx = x - 8 + rnd(i, 1) * 112;
    const fy = y + 28 + rnd(i, 2) * 76;
    L(fx, fy, fx - 3, fy + 8, 2, i % 3 ? "#5e3d24" : "#33200f");
  }
  P([[x + 18, y + 64], [x + 50, y + 56], [x + 82, y + 64], [x + 70, y + 100], [x + 28, y + 100]], "#6a4730");
  // The left arm hangs, the right arm swings down with a huge fist.
  P([[x - 6, y + 46], [x - 26, y + 70], [x - 28, y + 110], [x - 12, y + 112], [x - 6, y + 80], [x + 8, y + 58]], "#4a2f1c");
  E(x - 20, y + 114, 11, 10, "#33200f");
  const swing = Math.round(Math.sin(t / 3) * 2);
  P([[x + 92, y + 40], [x + 116, y + 62], [x + 90, y + 84 + swing], [x + 80, y + 56]], "#4a2f1c");
  E(x + 80, y + 86 + swing, 13, 12, "#33200f");
  for (let k = 0; k < 4; k++) R(x + 71 + k * 5, y + 92 + swing, 4, 5, "#2a1a0e");
  // Head with a heavy brow, a flat nose and bared teeth.
  E(x + 46, y + 30, 28, 26, "#3a2616");
  P([[x + 16, y + 14], [x + 46, y + 2], [x + 78, y + 14], [x + 70, y + 28], [x + 22, y + 28]], "#4a2f1c");
  R(x + 22, y + 26, 48, 6, "#2a1a0e");
  E(x + 46, y + 44, 17, 12, "#6a4a32");
  R(x + 38, y + 36, 8, 5, "#1a0e08");
  R(x + 48, y + 36, 8, 5, "#1a0e08");
  R(x + 34, y + 30, 9, 4, "#ff4030");
  R(x + 52, y + 30, 9, 4, "#ff4030");
  R(x + 36, y + 31, 2, 2, "#ffffff");
  R(x + 54, y + 31, 2, 2, "#ffffff");
  R(x + 34, y + 46, 26, 8, "#2a0d10");
  for (let k = 0; k < 6; k++) P([[x + 35 + k * 4, y + 46], [x + 38 + k * 4, y + 46], [x + 36 + k * 4, y + 52]], "#f2ecd8");
  // Snow flying off the impact.
  for (let i = 0; i < 12; i++) {
    const k = (t * 2 + i * 5) % 30;
    R(PX + 30 + i * 7, GY - k + (k * k) / 30 - 4, 2, 2, "#ffffff");
  }
}

function zombie(t: number): void {
  const x = 200;
  const y = 36;
  const lean = Math.round(Math.sin(t / 6) * 2);
  E(x + 40, GY + 6, 62, 6, "rgba(0,0,0,.4)");
  // Green mist.
  for (let i = 0; i < 8; i++) {
    const k = (t * 0.8 + i * 9) % 60;
    c.globalAlpha = Math.max(0, 0.35 - k / 170);
    E(x - 20 + i * 18, GY - 4 - k, 14, 8, "#7ac04a");
  }
  c.globalAlpha = 1;
  // Torn trousers and bare feet.
  for (const lx of [x + 10, x + 46]) {
    P([[lx, y + 86], [lx + 26, y + 86], [lx + 24, y + 116], [lx + 30, y + 120], [lx - 2, y + 120], [lx + 2, y + 104]], "#3a4a54");
    R(lx + 2, y + 112, 22, 4, "#2a363e");
    R(lx - 2, y + 118, 32, 7, "#7a9a5a");
    for (let k = 0; k < 4; k++) R(lx - 1 + k * 8, y + 124, 5, 3, "#c8d4a8");
  }
  R(x + 8, y + 84, 56, 8, "#2a363e");
  // Rotten torso: ripped shirt with ribs showing.
  P([[x + 2, y + 34], [x + 70, y + 34 + lean], [x + 76, y + 86], [x - 4, y + 88]], "#5a6a42");
  R(x + 2, y + 36, 70, 5, "#46543a");
  for (let k = 0; k < 4; k++) {
    L(x + 22, y + 46 + k * 8, x + 42, y + 50 + k * 8, 3, "#d8d8bc");
    L(x + 42, y + 50 + k * 8, x + 58, y + 44 + k * 8, 3, "#d8d8bc");
  }
  R(x + 22, y + 44, 34, 30, "#3a1018");
  for (let k = 0; k < 4; k++) {
    L(x + 20, y + 46 + k * 8, x + 40, y + 50 + k * 8, 3, "#d8d8bc");
    L(x + 40, y + 50 + k * 8, x + 58, y + 46 + k * 8, 3, "#d8d8bc");
  }
  R(x + 4, y + 60, 12, 20, "#3a1018");
  R(x + 60, y + 38, 8, 40, "#46543a");
  // Arms stretched toward the player, with grey fingers.
  P([[x + 4, y + 40], [x - 40, y + 66], [x - 52, y + 74], [x - 46, y + 82], [x + 4, y + 56]], "#7a9a5a");
  R(x - 14, y + 58, 6, 14, "#3a1018");
  for (let k = 0; k < 4; k++) L(x - 50, y + 72 + k * 3, x - 64 - (k % 2) * 4, y + 78 + k * 5, 2, "#c8d4a8");
  P([[x + 10, y + 50], [x - 20, y + 86], [x - 28, y + 98], [x - 20, y + 102], [x + 12, y + 64]], "#6a8a4a");
  for (let k = 0; k < 4; k++) L(x - 26, y + 98 + k, x - 40 - (k % 2) * 3, y + 108 + k * 3, 2, "#c8d4a8");
  // Head: sunken face, one black eye socket, one bloodshot eye, torn mouth.
  E(x + 44, y + 18, 26, 24, "#7a9a5a");
  P([[x + 22, y + 6], [x + 44, y - 8], [x + 66, y + 6], [x + 70, y + 10], [x + 18, y + 10]], "#2a2a22");
  for (let k = 0; k < 8; k++) R(x + 24 + k * 6, y + 3 + (k % 2) * 3, 3, 8, "#2a2a22");
  E(x + 34, y + 20, 8, 7, "#1a0e10");
  E(x + 56, y + 20, 8, 7, "#e8e8d0");
  E(x + 56, y + 20, 3, 3, "#c0252a");
  R(x + 50, y + 15, 12, 2, "#b04a4a");
  P([[x + 40, y + 24], [x + 44, y + 34], [x + 38, y + 34]], "#5a7a3a");
  R(x + 28, y + 36, 32, 8, "#2a0d10");
  for (let k = 0; k < 7; k++) R(x + 30 + k * 4, y + 36 + (k % 2) * 3, 3, 4, "#d8d8bc");
  drip(x + 36, y + 42, 12, "#6a1018");
  // A scar with stitches.
  for (let k = 0; k < 4; k++) R(x + 58 + k * 2, y + 26 + k * 2, 1, 4, "#2a2a22");
}

function mummy(t: number): void {
  const x = 218;
  const y = 28;
  E(x + 40, GY + 6, 56, 6, "rgba(0,0,0,.4)");
  // An open sarcophagus against the wall.
  P([[286, 40], [366, 40], [372, GY], [280, GY]], "#6a5a30");
  P([[296, 50], [356, 50], [360, GY - 6], [292, GY - 6]], "#c9a84a");
  for (let k = 0; k < 6; k++) R(300, 62 + k * 14, 52, 3, "#3a7a8a");
  E(326, 78, 18, 18, "#e8c84a");
  R(316, 74, 6, 3, "#1a1a2a");
  R(330, 74, 6, 3, "#1a1a2a");
  // Dust.
  for (let i = 0; i < 24; i++) {
    const k = (t + i * 7) % 50;
    c.globalAlpha = Math.max(0, 0.5 - k / 90);
    R(rnd(i, 1) * 380, GY - k * 2, 2, 2, "#d8c89a");
  }
  c.globalAlpha = 1;
  // Legs wrapped in strips.
  for (const lx of [x + 14, x + 44]) {
    R(lx, y + 88, 24, 34, "#d8cfae");
    for (let k = 0; k < 8; k++) {
      R(lx, y + 90 + k * 4, 24, 2, "#b9ae88");
      L(lx - 2, y + 94 + k * 4, lx + 26, y + 90 + k * 4, 1, "#f2ecd0");
    }
    R(lx - 4, y + 122, 32, 8, "#c4b890");
  }
  // Torso wrapped in layers, with torn gaps.
  P([[x + 6, y + 36], [x + 66, y + 36], [x + 72, y + 90], [x + 2, y + 90]], "#e2d8b4");
  for (let k = 0; k < 14; k++) {
    L(x + 4, y + 40 + k * 4, x + 70, y + 36 + k * 4 + (k % 2) * 3, 2, k % 2 ? "#f2ecd0" : "#bcb28c");
  }
  R(x + 22, y + 56, 12, 16, "#241c12");
  R(x + 40, y + 74, 10, 10, "#241c12");
  // Loose strips trailing from the arms toward the player.
  for (let k = 0; k < 5; k++) {
    const sway = Math.sin(t / 4 + k) * 3;
    L(x + 4, y + 50 + k * 4, x - 40 - k * 8, y + 74 + k * 5 + sway, 3, "#e2d8b4");
    L(x - 40 - k * 8, y + 74 + k * 5 + sway, x - 60 - k * 10, y + 100 + k * 5 + sway, 3, k % 2 ? "#f2ecd0" : "#bcb28c");
  }
  // Wrapped arms, one raised.
  P([[x + 64, y + 40], [x + 92, y + 22], [x + 100, y + 30], [x + 74, y + 58]], "#e2d8b4");
  for (let k = 0; k < 5; k++) L(x + 70 + k * 5, y + 50 - k * 6, x + 80 + k * 5, y + 54 - k * 6, 2, "#bcb28c");
  E(x + 96, y + 24, 8, 7, "#d8cfae");
  P([[x + 4, y + 42], [x - 22, y + 56], [x - 24, y + 66], [x + 4, y + 62]], "#e2d8b4");
  // Head: bandaged, with burning yellow eyes.
  E(x + 38, y + 20, 26, 24, "#e2d8b4");
  for (let k = 0; k < 10; k++) L(x + 14, y + 6 + k * 4, x + 62, y + 10 + k * 4 - (k % 2) * 4, 2, k % 2 ? "#f2ecd0" : "#b9ae88");
  R(x + 22, y + 14, 34, 11, "#1a1210");
  const glow = t % 6 < 3 ? "#ffe84a" : "#ffd020";
  E(x + 31, y + 19, 5, 4, glow);
  E(x + 47, y + 19, 5, 4, glow);
  c.fillStyle = "rgba(255,232,74,.22)";
  E(x + 31, y + 19, 10, 8, "rgba(255,232,74,.18)");
  E(x + 47, y + 19, 10, 8, "rgba(255,232,74,.18)");
  R(x + 28, y + 36, 22, 3, "#8a7a56");
  // A strip hangs from the chin.
  L(x + 44, y + 40, x + 50, y + 62, 3, "#e2d8b4");
}

function werewolf(t: number): void {
  const x = 196;
  const y = 22;
  // The moon in the window, and a howl line.
  E(192, 44, 22, 22, "#f2eec8");
  E(184, 38, 14, 14, "rgba(255,255,255,.2)");
  c.fillStyle = "#0a0a14";
  for (let xx = 170; xx < 222; xx += 14) c.fillRect(xx, 14, 4, 62);
  E(x + 40, GY + 6, 66, 6, "rgba(0,0,0,.4)");
  // Claw gouges on the stone floor, and a scrap of torn blue cloth.
  for (let i = 0; i < 3; i++) L(112 + i * 7, GY + 18, 150 + i * 7, GY + 40, 2, "#1c1a24");
  P([[60, GY + 40], [76, GY + 36], [82, GY + 46], [64, GY + 48]], "#2b6cc4");
  // Hind legs and big clawed feet.
  for (const lx of [x + 4, x + 50]) {
    P([[lx, y + 80], [lx + 34, y + 76], [lx + 38, y + 108], [lx + 50, y + 124], [lx - 8, y + 124], [lx + 4, y + 104]], "#4a444e");
    R(lx - 8, y + 118, 52, 8, "#3a343e");
    for (let k = 0; k < 4; k++) R(lx - 6 + k * 12, y + 124, 3, 6, "#f2f2f2");
    for (let k = 0; k < 6; k++) R(lx + 2 + k * 5, y + 86 + (k % 2) * 8, 2, 12, "#5e5866");
  }
  // Broad furry chest and back.
  P([[x - 8, y + 50], [x + 24, y + 26], [x + 86, y + 28], [x + 112, y + 56], [x + 104, y + 94], [x + 56, y + 100], [x + 6, y + 98], [x - 14, y + 80]], "#4a444e");
  for (let i = 0; i < 80; i++) {
    const fx = x - 10 + rnd(i, 1) * 120;
    const fy = y + 30 + rnd(i, 2) * 66;
    L(fx, fy, fx - 3, fy + 8, 2, i % 3 ? "#5e5866" : "#2e2a34");
  }
  P([[x + 26, y + 60], [x + 60, y + 54], [x + 90, y + 62], [x + 76, y + 96], [x + 34, y + 96]], "#6a6474");
  // Arms with long claws, reaching toward the player.
  P([[x + 2, y + 48], [x - 36, y + 74], [x - 46, y + 96], [x - 30, y + 98], [x - 22, y + 82], [x + 12, y + 64]], "#4a444e");
  E(x - 40, y + 98, 9, 8, "#3a343e");
  for (let k = 0; k < 4; k++) P([[x - 48 + k * 5, y + 102], [x - 44 + k * 5, y + 102], [x - 46 + k * 5, y + 116]], "#f2f2f2");
  P([[x + 100, y + 50], [x + 128, y + 70], [x + 112, y + 96], [x + 96, y + 70]], "#4a444e");
  E(x + 116, y + 98, 9, 8, "#3a343e");
  for (let k = 0; k < 4; k++) P([[x + 108 + k * 5, y + 102], [x + 112 + k * 5, y + 102], [x + 110 + k * 5, y + 116]], "#f2f2f2");
  // The wolf head: ears, snout with fangs, glowing amber eyes.
  const jaw = Math.round(Math.abs(Math.sin(t / 4)) * 3);
  E(x + 44, y + 24, 26, 22, "#4a444e");
  P([[x + 22, y + 10], [x + 18, y - 14], [x + 36, y + 4]], "#4a444e");
  P([[x + 54, y + 4], [x + 74, y - 14], [x + 70, y + 12]], "#4a444e");
  P([[x + 24, y + 6], [x + 22, y - 6], [x + 32, y + 2]], "#8a5a5a");
  P([[x + 58, y + 2], [x + 70, y - 8], [x + 68, y + 8]], "#8a5a5a");
  P([[x + 16, y + 28], [x - 22, y + 38], [x - 26, y + 48], [x + 10, y + 50]], "#4a444e");
  P([[x + 6, y + 48 + jaw], [x - 26, y + 50 + jaw], [x - 20, y + 62 + jaw], [x + 14, y + 56 + jaw]], "#3a343e");
  P([[x - 18, y + 44], [x - 22, y + 52 + jaw], [x + 4, y + 56 + jaw], [x + 12, y + 46]], "#7a1e2a");
  for (let k = 0; k < 6; k++) P([[x - 18 + k * 6, y + 44], [x - 14 + k * 6, y + 44], [x - 16 + k * 6, y + 52]], "#ffffff");
  for (let k = 0; k < 5; k++) P([[x - 14 + k * 6, y + 54 + jaw], [x - 10 + k * 6, y + 54 + jaw], [x - 12 + k * 6, y + 47 + jaw]], "#ffffff");
  E(x - 24, y + 38, 5, 4, "#10101a");
  E(x + 24, y + 22, 7, 5, "#ffb020");
  E(x + 46, y + 20, 7, 5, "#ffb020");
  R(x + 23, y + 19, 3, 7, "#2a0a0a");
  R(x + 45, y + 17, 3, 7, "#2a0a0a");
  R(x + 14, y + 14, 18, 3, "#2e2a34");
  R(x + 38, y + 12, 18, 3, "#2e2a34");
  c.fillStyle = "rgba(255,176,32,.25)";
  E(x + 24, y + 22, 12, 9, "rgba(255,176,32,.2)");
  E(x + 46, y + 20, 12, 9, "rgba(255,176,32,.2)");
  // Drool.
  drip(x - 10, y + 56 + jaw, 10, "rgba(200,230,255,.7)");
}

/** Mummy bandages wound around the player's legs and chest. */
function mummyWraps(t: number): void {
  const x0 = PX;
  const y0 = PY;
  for (let k = 0; k < 7; k++) {
    L(x0 + 82 + k * 6, y0 + 10, x0 + 90 + k * 6, y0 + 32, 4, k % 2 ? "#f2ecd0" : "#d8cfae");
    L(x0 + 83 + k * 6, y0 + 11, x0 + 91 + k * 6, y0 + 31, 1, "#b9ae88");
  }
  for (let k = 0; k < 4; k++) {
    L(x0 + 28 + k * 9, y0 + 6, x0 + 40 + k * 9, y0 + 30, 4, k % 2 ? "#d8cfae" : "#f2ecd0");
    L(x0 + 29 + k * 9, y0 + 7, x0 + 41 + k * 9, y0 + 29, 1, "#b9ae88");
  }
  // The loose end flutters toward the mummy.
  const sway = Math.sin(t / 4) * 3;
  L(x0 + 112, y0 + 12, x0 + 150, y0 - 10 + sway, 4, "#e2d8b4");
  L(x0 + 150, y0 - 10 + sway, x0 + 168, y0 - 6 + sway, 3, "#f2ecd0");
}

function dish(t: number): void {
  const wob = Math.sin(t / 5);
  // The overturned stool and the spilled bowl near the player.
  P([[24, GY + 18], [58, GY + 18], [62, GY + 36], [20, GY + 36]], "#6a4a2a");
  R(24, GY + 18, 34, 3, "#8a6a3a");
  L(26, GY + 36, 22, GY + 52, 3, "#4a3220");
  L(56, GY + 36, 62, GY + 52, 3, "#4a3220");
  // The chef behind the table with a sly smile.
  const cx = 268;
  P([[cx - 44, 84], [cx + 44, 84], [cx + 50, 150], [cx - 50, 150]], "#f4f1ea");
  R(cx - 44, 84, 88, 4, "#d8d3c4");
  R(cx - 6, 92, 12, 58, "#c0392b");
  for (let k = 0; k < 4; k++) E(cx - 24 + k * 16, 96 + (k % 2) * 8, 3, 3, "#d8d3c4");
  P([[cx - 44, 90], [cx - 68, 120 + wob * 3], [cx - 56, 128], [cx - 36, 108]], "#f4f1ea");
  E(cx - 62, 126 + wob * 3, 7, 6, "#f1c9a0");
  P([[cx + 44, 90], [cx + 62, 106], [cx + 50, 116], [cx + 36, 104]], "#f4f1ea");
  E(cx + 56, 112, 7, 6, "#f1c9a0");
  E(cx, 62, 20, 22, "#f1c9a0");
  E(cx - 20, 64, 5, 8, "#e0b088");
  E(cx + 20, 64, 5, 8, "#e0b088");
  R(cx - 14, 56, 9, 3, "#2a2a2a");
  R(cx + 5, 56, 9, 3, "#2a2a2a");
  R(cx - 11, 60, 5, 5, "#222");
  R(cx + 7, 60, 5, 5, "#222");
  R(cx - 4, 66, 8, 6, "#e0b088");
  P([[cx - 14, 74], [cx + 14, 74], [cx + 10, 80], [cx - 10, 80]], "#7a2a2a");
  R(cx - 10, 74, 20, 2, "#ffffff");
  R(cx - 20, 70, 6, 2, "#26211f");
  R(cx + 14, 70, 6, 2, "#26211f");
  // Chef hat.
  R(cx - 24, 36, 48, 14, "#ffffff");
  E(cx - 14, 30, 14, 14, "#ffffff");
  E(cx + 14, 30, 14, 14, "#ffffff");
  E(cx, 24, 16, 16, "#ffffff");
  R(cx - 24, 46, 48, 4, "#e8e4d8");
  // The table.
  R(cx - 86, 124, 172, 9, "#7a5230");
  R(cx - 86, 124, 172, 3, "#9a6a3e");
  R(cx - 86, 133, 172, 3, "#5a3a20");
  R(cx - 76, 136, 8, 40, "#5a3a20");
  R(cx + 68, 136, 8, 40, "#5a3a20");
  // The bowl and the roasted rat.
  E(cx - 6, 122, 46, 9, "#e8e2d0");
  E(cx - 6, 119, 40, 6, "#cfc8b4");
  E(cx - 6, 118, 34, 4, "#6a3a1a");
  // Rat: roasted body with ribs, a head, ears, a tail, little hands.
  E(cx - 10, 108, 28, 13, "#7a4a2a");
  E(cx - 14, 104, 22, 7, "#a06a3a");
  for (let k = 0; k < 6; k++) L(cx - 28 + k * 8, 100, cx - 24 + k * 8, 116, 2, "#4a2810");
  E(cx + 26, 108, 13, 9, "#8a5a34");
  P([[cx + 34, 104], [cx + 52, 110], [cx + 34, 116]], "#8a5a34");
  R(cx + 50, 108, 4, 4, "#e9a0a0");
  E(cx + 22, 98, 5, 6, "#d8a0a0");
  E(cx + 30, 98, 4, 5, "#d8a0a0");
  R(cx + 31, 105, 3, 3, "#111");
  for (let k = 0; k < 4; k++) L(cx + 44, 111 + k, cx + 58, 108 + k * 3, 1, "#f2f2f2");
  L(cx - 36, 112, cx - 56, 118, 3, "#c9a58a");
  L(cx - 56, 118, cx - 70, 110, 2, "#c9a58a");
  for (let k = 0; k < 2; k++) {
    R(cx - 2 + k * 10, 116, 3, 6, "#d8a0a0");
  }
  // Green fumes from the dish and rising from the player.
  for (let i = 0; i < 8; i++) {
    const k = (t * 1.6 + i * 9) % 70;
    c.globalAlpha = Math.max(0, 0.8 - k / 85);
    E(cx - 40 + i * 12 + Math.sin(t / 3 + i) * 4, 96 - k, 6, 6, "#8fd45a");
    E(cx - 40 + i * 12 + Math.sin(t / 3 + i) * 4 - 2, 94 - k, 2, 2, "#d8f8a0");
  }
  for (let i = 0; i < 6; i++) {
    const k = (t * 1.3 + i * 12) % 60;
    c.globalAlpha = Math.max(0, 0.75 - k / 80);
    E(PX + 6 + i * 14 + Math.sin(t / 4 + i) * 3, PY - 4 - k, 5, 5, "#8fd45a");
  }
  c.globalAlpha = 1;
  // A tiny skull in the fumes.
  const ks = (t * 1.2) % 50;
  c.globalAlpha = Math.max(0, 0.8 - ks / 60);
  E(PX + 34, PY - 40 - ks, 6, 6, "#e8f4d0");
  R(PX + 30, PY - 42 - ks, 3, 3, "#1a2a10");
  R(PX + 36, PY - 42 - ks, 3, 3, "#1a2a10");
  R(PX + 31, PY - 35 - ks, 8, 2, "#1a2a10");
  c.globalAlpha = 1;
}

function vignette(strength: number): void {
  const g = c.createRadialGradient(192, 108, 60, 192, 108, 250);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(0,0,0,${strength})`);
  c.fillStyle = g;
  c.fillRect(0, 0, DEATH_W, DEATH_H);
}

/** Draw frame `t` of the death scene for `cause`. */
export function drawDeathScene(
  context: CanvasRenderingContext2D,
  cause: DeathCause,
  t: number,
): void {
  c = context;
  c.imageSmoothingEnabled = false;
  c.globalAlpha = 1;
  c.clearRect(0, 0, DEATH_W, DEATH_H);
  backdrop(settingOf(cause), t);
  const skin = "#f1c9a0";
  switch (cause) {
    case "jaguar":
      jaguar(t);
      player(t, { skin, slashes: true });
      break;
    case "croc":
      croc(t);
      player(t, { skin });
      break;
    case "bigfoot":
      bigfoot(t);
      player(t, { skin });
      break;
    case "zombie":
      zombie(t);
      player(t, { skin });
      break;
    case "mummy":
      mummy(t);
      player(t, { skin });
      mummyWraps(t);
      break;
    case "werewolf":
      werewolf(t);
      player(t, { skin, slashes: true });
      break;
    case "rat":
      dish(t);
      player(t, { skin, sick: true });
      break;
    default:
      drawDangerLarge(c, cause, 220, 40, 6, t, true);
      player(t, { skin });
  }
  vignette(0.5);
  // The hit: a quick red-white flash at the start.
  if (t < 4) {
    c.fillStyle = `rgba(255,${t < 2 ? 255 : 120},${t < 2 ? 255 : 100},${0.7 - t * 0.17})`;
    c.fillRect(0, 0, DEATH_W, DEATH_H);
  }
}
