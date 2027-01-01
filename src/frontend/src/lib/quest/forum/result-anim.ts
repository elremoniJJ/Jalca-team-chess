/**
 * The little pixel scene shown when a game of spell chess against one of the people has ended: on a win the hero
 * dances and the opponent sulks; on a loss the opponent gloats and the hero sulks; on a draw both shrug.
 * `drawResultFrame` paints one frame at time `t` (seconds) on a W x H canvas of whole pixels.
 */
import { LOOKS, drawPersonRaw, type Look } from "./art";

type Ctx = CanvasRenderingContext2D;
export type ResultKind = "won" | "lost" | "draw";
export const RESULT_W = 64;
export const RESULT_H = 40;

type Pose = "stand" | "dance" | "sulk" | "gloat" | "shrug";
type Arm = "down" | "up" | "out" | "hip";

const rect = (g: Ctx, c: string, x: number, y: number, w: number, h: number) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};
const hs = (a: number, b: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** One arm, drawn by hand so it can be raised. side -1 is the left of the picture, +1 the right. */
function arm(g: Ctx, look: Look, ox: number, oy: number, w: number, side: -1 | 1, pose: Arm) {
  const x = side < 0 ? ox + 1 : ox + w - 2;
  const out = side; // the direction away from the body
  const sleeve = look.body;
  const hand = look.skin;
  switch (pose) {
    case "down":
      rect(g, sleeve, x, oy + 6, 1, 2);
      rect(g, hand, x, oy + 8, 1, 1);
      break;
    case "up":
      rect(g, sleeve, x, oy + 6, 1, 1);
      rect(g, sleeve, x + out, oy + 5, 1, 1);
      rect(g, sleeve, x + out, oy + 4, 1, 1);
      rect(g, hand, x + out, oy + 3, 1, 1);
      break;
    case "out":
      rect(g, sleeve, x, oy + 6, 1, 1);
      rect(g, sleeve, x + out, oy + 6, 1, 1);
      rect(g, hand, x + out * 2, oy + 6, 1, 1);
      break;
    case "hip":
      rect(g, sleeve, x, oy + 6, 1, 1);
      rect(g, sleeve, x + out, oy + 7, 1, 1);
      rect(g, hand, x, oy + 8, 1, 1);
      break;
  }
}

function person(g: Ctx, id: string, x: number, footY: number, face: number, t: number, pose: Pose, seed: number) {
  const base = LOOKS[id] ?? LOOKS.smug;
  const look: Look = { ...base, noArms: true };
  const big = !!look.big;
  const w = big ? 14 : 10;
  const beat = Math.floor(t * 4 + seed);
  let bob = 0;
  let f = face;
  let step = 0;
  let left: Arm = "down";
  let right: Arm = "down";
  if (pose === "dance") {
    // A hop on every beat, turning side to side, arms going up and out in turn.
    const ph = (t * 4 + seed) % 1;
    bob = -Math.round(Math.sin(ph * Math.PI) * 4);
    f = beat % 2 === 0 ? 1 : -1;
    step = beat % 2 === 0 ? 1 : 2;
    left = beat % 2 === 0 ? "up" : "out";
    right = beat % 2 === 0 ? "out" : "up";
    if (beat % 4 === 3) {
      left = "up";
      right = "up";
    }
  } else if (pose === "gloat") {
    const ph = (t * 2 + seed) % 1;
    bob = -Math.round(Math.sin(ph * Math.PI) * 2);
    left = "hip";
    right = Math.floor(t * 2) % 2 === 0 ? "up" : "hip";
  } else if (pose === "sulk") {
    // Shoulders slumped, a slow sag and a sigh.
    bob = Math.floor(t * 0.8 + seed) % 2 === 0 ? 1 : 2;
  } else if (pose === "shrug") {
    bob = Math.floor(t * 1.5 + seed) % 2 === 0 ? 0 : -1;
    left = "out";
    right = "out";
  }
  drawPersonRaw(g, look, x, footY, f, step, bob);
  const ox = Math.round(x - w / 2);
  const oy = Math.round(footY - 14 + bob);
  arm(g, look, ox, oy, w, -1, left);
  arm(g, look, ox, oy, w, 1, right);
  if (pose === "sulk") {
    // A dark rain cloud over the head (a pale rim so it shows against the night), and drops that fall from it.
    const cx = ox + Math.floor(w / 2) - 6;
    const cy = oy - 12;
    const parts: [number, number, number, string][] = [
      [3, 0, 6, "#9aa3b8"], [1, 1, 10, "#7d869b"], [0, 2, 12, "#4b5363"], [1, 3, 10, "#3a404d"], [3, 4, 6, "#2f343f"],
    ];
    for (const [dx, dy, cw, col] of parts) rect(g, col, cx + dx, cy + dy, cw, 1);
    for (let i = 0; i < 5; i++) {
      const fall = (t * 7 + i * 1.7) % 7;
      rect(g, "#9fd0ff", cx + 2 + i * 2, cy + 5 + fall, 1, 2);
    }
  }
  if (pose === "shrug") {
    const wob = Math.floor(t * 2) % 2;
    rect(g, "#8ec5ff", ox + w - 1, oy + 1 + wob, 1, 2);
  }
}

export function drawResultFrame(g: Ctx, W: number, H: number, t: number, result: ResultKind, opponent: string) {
  g.imageSmoothingEnabled = false;
  // A dim stage: a dark sky with the floor, warm lamps on a win, cold and grey on a loss.
  const top = result === "won" ? "#2a2440" : result === "lost" ? "#1c1f26" : "#262626";
  const bot = result === "won" ? "#5a3f5e" : result === "lost" ? "#2c2f38" : "#3a3a3a";
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bot);
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  rect(g, "#3b3430", 0, H - 12, W, 12);
  for (let x = 0; x < W; x += 6) rect(g, "#4a423c", x + ((x / 6) % 2) * 2, H - 12, 3, 1);
  rect(g, "#2a2420", 0, H - 6, W, 6);

  const foot = H - 8;
  const heroPose: Pose = result === "won" ? "dance" : result === "lost" ? "sulk" : "shrug";
  const oppPose: Pose = result === "won" ? "sulk" : result === "lost" ? "gloat" : "shrug";
  person(g, "hero", Math.round(W * 0.3), foot, 1, t, heroPose, 0);
  person(g, opponent, Math.round(W * 0.7), foot, -1, t, oppPose, 0.5);

  if (result === "won") {
    // Confetti and a few twinkling stars over the hero.
    const cols = ["#ffd24a", "#ff6aa8", "#6ad0ff", "#8aff8a", "#ffffff"];
    for (let i = 0; i < 16; i++) {
      const sp = 5 + hs(i, 1) * 7;
      const x = hs(i, 2) * W + Math.sin(t * 2 + i) * 2;
      // None falls on the one who lost.
      if (Math.abs(x - W * 0.7) < 10) continue;
      const y = ((t * sp + hs(i, 3) * H) % (H - 10)) + 1;
      rect(g, cols[i % cols.length], x, y, 1, i % 3 === 0 ? 2 : 1);
    }
    for (let i = 0; i < 4; i++) {
      if (Math.floor(t * 3 + i) % 2 === 0) continue;
      const sx = W * 0.3 - 18 + i * 12;
      const sy = 6 + (i % 2) * 7;
      rect(g, "#fff3a8", sx, sy, 1, 3);
      rect(g, "#fff3a8", sx - 1, sy + 1, 3, 1);
    }
  }
}
