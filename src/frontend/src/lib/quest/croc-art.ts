/**
 * Pixel art of the river crocodile, for the swimming fight and the short scenes around it. It is painted in whole
 * units of `u` pixels, so no gaps ever show between the pixels.
 */
import { type Fighter, poseOf } from "./fight-engine";

export interface CrocLook {
  /** 0 jaws shut, 1 jaws wide. */
  open: number;
  /** Flash lighter for a moment after a hit. */
  hurt?: boolean;
  /** Belly up and still. */
  ko?: boolean;
  /** A wag of the tail, from any counter. */
  tick?: number;
  /** Eyes crossed and little stars (stunned by a punch on the nose). */
  dazed?: boolean;
}

const P = {
  back: "#3f6b3a",
  backHi: "#5a8f4a",
  scute: "#2b4a2b",
  belly: "#cbc48c",
  mouth: "#b8455f",
  tooth: "#f6f2e0",
  eye: "#e8d040",
  hurtBack: "#9fd49a",
  dark: "#0f1a10",
};

/**
 * One crocodile, facing right, seen from the side with its back at the water. (cx, waterY) is the middle of the body
 * at the waterline; the scene's water is painted over its lower edge afterwards.
 */
export function paintCroc(c: CanvasRenderingContext2D, cx: number, waterY: number, face: 1 | -1, u: number, look: CrocLook): void {
  c.save();
  c.translate(Math.round(cx), Math.round(waterY));
  c.scale(face, look.ko ? -1 : 1);
  const R = (x: number, y: number, w: number, h: number, col: string) => {
    c.fillStyle = col;
    c.fillRect(Math.round(x * u), Math.round(y * u), Math.round(w * u), Math.round(h * u));
  };
  const back = look.hurt ? P.hurtBack : P.back;
  const wag = look.tick === undefined ? 0 : Math.round(Math.sin(look.tick / 6) * 1.2);
  // Tail: a long taper that sways.
  R(-11, -1 + wag, 3, 1, back);
  R(-9, -2 + wag, 3, 1, back);
  R(-8, -3 + wag, 3, 1, back);
  R(-12, -1 + wag, 1, 1, P.scute);
  // Body.
  R(-6, -4, 10, 4, back);
  R(-5, -5, 8, 1, back);
  R(-6, -1, 10, 1, P.belly);
  R(-5, -4, 8, 1, P.backHi);
  for (let x = -5; x <= 2; x += 2) R(x, -6, 1, 1, P.scute);
  R(-4, -5, 1, 1, P.scute);
  R(0, -5, 1, 1, P.scute);
  // Head: the upper jaw stays up, the lower jaw drops when it bites.
  const drop = Math.round(look.open * 3);
  R(3, -5, 7, 2, back);
  R(3, -3, 6, 1, P.belly);
  R(9, -5, 2, 2, back);
  R(10, -6, 1, 1, P.scute); // nostril bump
  R(4, -6, 2, 1, back); // brow
  R(5, -6, 1, 1, look.dazed ? P.dark : P.eye);
  if (!look.dazed) R(5, -6, 1, 1, P.eye);
  // Lower jaw and mouth.
  if (look.open > 0.15) {
    R(4, -3, 6, Math.max(1, drop), P.mouth);
    R(4, -3 + Math.max(1, drop), 6, 1, back);
    for (let x = 4; x <= 9; x += 2) {
      R(x, -3, 1, 1, P.tooth);
      R(x, -3 + Math.max(1, drop) - 1, 1, 1, P.tooth);
    }
    R(10, -3 + drop, 1, 1, back);
  } else {
    R(4, -3, 6, 1, back);
    R(5, -3, 1, 1, P.tooth);
    R(8, -3, 1, 1, P.tooth);
  }
  // Legs in the water.
  R(-4, -1, 2, 1, P.scute);
  R(1, -1, 2, 1, P.scute);
  c.restore();
}

/** The crocodile's pose in a fight, turned into its look. */
export function crocLookOf(f: Fighter, tick: number): CrocLook {
  const pose = poseOf(f);
  let open = 0.15 + 0.1 * Math.sin(tick / 9);
  if (f.atk) open = f.atk.t < 5 ? 0.6 : f.atk.t < 12 ? 1 : 0.5;
  if (pose === "block") open = 0;
  return { open, hurt: pose === "hurt" && f.stun % 6 < 3, ko: pose === "ko", dazed: pose === "hurt", tick };
}

/** The river behind the swimming fight: sky, far bank, and moving water. `now` is in milliseconds. */
export function paintRiverBackdrop(c: CanvasRenderingContext2D, w: number, h: number, now: number): void {
  const horizon = Math.round(h * 0.42);
  const sky = c.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, "#7dbbe6");
  sky.addColorStop(1, "#dcefe9");
  c.fillStyle = sky;
  c.fillRect(0, 0, w, horizon);
  // Sun and soft clouds.
  c.fillStyle = "#fff3b8";
  c.fillRect(Math.round(w * 0.78), 40, 64, 64);
  c.fillStyle = "#ffffff";
  for (const [x, y, ww] of [[120, 70, 160], [460, 40, 120], [700, 110, 140]] as const) {
    const ox = Math.round((x + now / 90) % (w + 240)) - 120;
    c.fillRect(ox, y, ww, 16);
    c.fillRect(ox + 24, y - 16, ww - 56, 16);
  }
  // Far bank: reeds, palms, and a few houseboats.
  c.fillStyle = "#6fa56a";
  c.fillRect(0, horizon - 40, w, 44);
  c.fillStyle = "#4f8a4f";
  for (let x = 0; x < w; x += 40) c.fillRect(x, horizon - 40 - ((x / 40) % 3) * 8, 24, 16);
  for (const x of [90, 330, 610, 860]) {
    c.fillStyle = "#5a3b1e";
    c.fillRect(x, horizon - 110, 8, 72);
    c.fillStyle = "#2f7d3a";
    c.fillRect(x - 40, horizon - 126, 88, 12);
    c.fillRect(x - 24, horizon - 142, 56, 12);
  }
  c.fillStyle = "#a0703c";
  c.fillRect(470, horizon - 30, 96, 30);
  c.fillStyle = "#d24a38";
  c.fillRect(462, horizon - 46, 112, 18);
  // Water.
  const water = c.createLinearGradient(0, horizon, 0, h);
  water.addColorStop(0, "#4aa1d8");
  water.addColorStop(1, "#1d5f94");
  c.fillStyle = water;
  c.fillRect(0, horizon, w, h - horizon);
  for (let y = horizon + 16; y < h; y += 28) {
    const o = ((now / 40 + y * 3) % 120) - 60;
    c.fillStyle = "rgba(255,255,255,.22)";
    for (let x = -120; x < w; x += 120) c.fillRect(Math.round(x + o + (y % 56)), y, 48, 4);
  }
}

/** The water in front of the fighters' legs: a tinted band with a bright rim and ripples. */
export function paintWaterFront(c: CanvasRenderingContext2D, w: number, top: number, h: number, now: number): void {
  c.fillStyle = "rgba(38,128,190,.58)";
  c.fillRect(0, top, w, h - top);
  c.fillStyle = "rgba(220,240,255,.85)";
  c.fillRect(0, top, w, 4);
  for (let x = 0; x < w; x += 36) {
    const o = Math.round(Math.sin((x + now / 7) / 16) * 4);
    c.fillStyle = "rgba(255,255,255,.55)";
    c.fillRect(x, top + 8 + o, 20, 4);
  }
}
