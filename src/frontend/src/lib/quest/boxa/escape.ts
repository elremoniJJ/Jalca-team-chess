/**
 * The way out of the boxa, as a short pixel film: the player climbs the ladder, Freddy Longarms grabs an ankle and
 * tries to sell him a Doxa, Phasma leans over the trapdoor and throws down yoxa money, Freddy lets go and dances, the
 * player climbs out, Freddy throws the Doxa up to Phasma, and Phasma says thank you and goodbye.
 * 128 x 72, side view of the shaft.
 */
import { LOOKS, drawPersonRaw, type Look } from "../forum/art";
import { drawPhasma } from "../forum/phasma";

type G = CanvasRenderingContext2D;
export const EW = 128;
export const EH = 72;
const FREDDY: Look = { skin: "#d9a67c", hair: "#7a3a1e", body: "#4f7a3a", accent: "#34562a", legs: "#3a4a6a", extra: "none", noArms: true };
export interface EscLine {
  at: number;
  who: "freddy" | "hero" | "phasma";
  text: string;
}
export const ESC_LINES: EscLine[] = [
  { at: 2.4, who: "freddy", text: "You want to buy some Doxa?" },
  { at: 5.0, who: "freddy", text: "Only a little IOU! Very safe! A tiny promise! Buy, buy, buy!" },
  { at: 7.6, who: "hero", text: "Let go of me!" },
  { at: 9.6, who: "phasma", text: "Freddy! Let him go!" },
  { at: 12.0, who: "phasma", text: "Here. Yoxa. All of it. Now let go of him, and give me the Doxa." },
  { at: 15.0, who: "freddy", text: "Yoxa! Yoxa! Oh, a lovely day!" },
  { at: 19.0, who: "phasma", text: "You found my last card. Thank you." },
  { at: 21.6, who: "phasma", text: "If you ever get to Solana, come and find me." },
  { at: 24.2, who: "phasma", text: "But all of this has wasted so much time. I must go now. Take this Doxa. In Solana they buy and sell anything." },
];
export const ESC_END = 28.5;

const hs = (a: number, b: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
let bg: HTMLCanvasElement | null = null;
/** The shaft: old wall logs, stains, and the grey light of the trapdoor at the top. Drawn once. */
function shaft(): HTMLCanvasElement {
  if (bg) return bg;
  const c = document.createElement("canvas");
  c.width = EW;
  c.height = EH;
  const g = c.getContext("2d") as G;
  for (let y = 0; y < EH; y += 1)
    for (let x = 0; x < EW; x += 1) {
      const plank = Math.floor(y / 8);
      let v = 0.45 + hs(plank, 1) * 0.2 + hs(x, y) * 0.08;
      if (y % 8 === 0) v *= 0.5;
      const stain = Math.sin(x * 0.11 + plank) * 0.06;
      const dark = Math.max(0.15, 1 - y / 70);
      const r = (78 + stain * 100) * v * dark;
      const gg = (56 + stain * 80) * v * dark;
      const b = 36 * v * dark;
      g.fillStyle = `rgb(${r | 0},${gg | 0},${b | 0})`;
      g.fillRect(x, y, 1, 1);
      if (hs(x * 3, y * 5) > 0.985) {
        g.fillStyle = `rgba(90,120,60,${0.5 * dark})`;
        g.fillRect(x, y, 2, 1);
      }
    }
  // The trapdoor opening at the top: a grey sky.
  g.fillStyle = "#8a929a";
  g.fillRect(36, 0, 56, 6);
  g.fillStyle = "#b6bcc2";
  g.fillRect(40, 0, 48, 3);
  g.fillStyle = "#3a2a18";
  g.fillRect(34, 5, 60, 3);
  g.fillStyle = "#20160c";
  g.fillRect(34, 8, 60, 1);
  // The ladder.
  for (const lx of [58, 70]) {
    g.fillStyle = "#6a4a26";
    g.fillRect(lx, 8, 2, EH - 8);
    g.fillStyle = "#3a2812";
    g.fillRect(lx + 1, 8, 1, EH - 8);
  }
  for (let y = 12; y < EH; y += 6) {
    g.fillStyle = "#7a5a30";
    g.fillRect(60, y, 10, 2);
    g.fillStyle = "#2a1c0c";
    g.fillRect(60, y + 2, 10, 1);
  }
  bg = c;
  return c;
}
const ease = (k: number) => k * k * (3 - 2 * k);
const seg = (t: number, a: number, b: number) => ease(Math.max(0, Math.min(1, (t - a) / (b - a))));

/** The picture at time `t` (seconds). */
export function drawEscape(g: G, t: number): void {
  g.imageSmoothingEnabled = false;
  g.drawImage(shaft(), 0, 0);
  const cx = 64;
  // The hero: climbs to halfway, is held, then climbs out.
  const up1 = seg(t, 0.2, 2.2);
  const up2 = seg(t, 16.0, 19.0);
  const y = 66 - 26 * up1 - 30 * up2;
  const held = t > 2.2 && t < 13.5;
  const shake = held && t > 6.5 && t < 11 ? Math.round(Math.sin(t * 22)) : 0;
  const climbing = (t < 2.2 && t > 0.2) || (t > 16 && t < 19);
  const step = climbing ? 1 + (Math.floor(t * 6) % 2) : 0;
  // Freddy rises from the dark below.
  const fr = seg(t, 1.8, 2.8) * (1 - seg(t, 13.5, 14.2) * 0);
  const fy = t < 13.5 ? 86 - 22 * fr : 64 + Math.sin(t * 9) * 2;
  const dancing = t > 13.5;
  if (t > 1.8) {
    g.save();
    // the dark below him
    drawPersonRaw(g, FREDDY, cx, fy + (dancing ? -Math.abs(Math.sin(t * 8)) * 3 : 0), 1, dancing ? 1 + (Math.floor(t * 8) % 2) : 0, 0);
    // his arms: up the ladder to the player's ankles while he holds on, else waving.
    g.strokeStyle = FREDDY.body;
    g.lineWidth = 1;
    for (const sgn of [-1, 1]) {
      g.beginPath();
      g.moveTo(cx + sgn * 3, fy - 12);
      if (held) g.lineTo(cx + sgn * 2 + shake, y - 1);
      else g.lineTo(cx + sgn * 9, fy - 20 + Math.sin(t * 8 + sgn) * 4);
      g.stroke();
      g.fillStyle = FREDDY.skin;
      if (held) g.fillRect(cx + sgn * 2 - 1 + shake, y - 3, 3, 3);
      else g.fillRect(cx + sgn * 9 - 1, Math.round(fy - 20 + Math.sin(t * 8 + sgn) * 4) - 1, 3, 3);
    }
    g.restore();
  }
  drawPersonRaw(g, LOOKS.hero, cx + shake, y, 1, step, 0);
  // Phasma leans over the trapdoor from the side.
  const pin = seg(t, 8.8, 9.8) * (1 - seg(t, 27, 28));
  if (pin > 0.01) drawPhasma(g, 86, 14 + Math.sin(t * 2) * 1, -1, t, 1, 0.9 * pin, 0);
  // The yoxa money falling to Freddy.
  if (t > 12.3 && t < 14.3) {
    for (let i = 0; i < 16; i++) {
      const k = (t - 12.3 - i * 0.05) / 1.6;
      if (k < 0 || k > 1) continue;
      const px = 72 + (i % 5) * 3 + hs(i, 2) * 6 - 6;
      const py = 14 + k * 56;
      if (py > 44 && py > y - 4 && Math.abs(px - cx) < 2) continue;
      g.fillStyle = "#f2c230";
      g.fillRect(Math.round(px), Math.round(py), 2, 2);
      g.fillStyle = "#a87a14";
      g.fillRect(Math.round(px), Math.round(py) + 1, 2, 1);
    }
  }
  // The Doxa note thrown up to Phasma.
  if (t > 17.2 && t < 19.2) {
    const k = (t - 17.2) / 2;
    const nx = 64 + (84 - 64) * k;
    const ny = 62 - 48 * k - Math.sin(k * Math.PI) * 6;
    g.fillStyle = "#efe6cf";
    g.fillRect(Math.round(nx), Math.round(ny), 4, 5);
    g.fillStyle = "#3a1030";
    g.fillRect(Math.round(nx) + 1, Math.round(ny) + 1, 2, 1);
    g.fillRect(Math.round(nx) + 1, Math.round(ny) + 3, 2, 1);
  }
  // Dark at the bottom of the shaft, and a red tint while he holds on.
  const gr = g.createLinearGradient(0, EH * 0.5, 0, EH);
  gr.addColorStop(0, "rgba(0,0,0,0)");
  gr.addColorStop(1, "rgba(0,0,0,0.55)");
  g.fillStyle = gr;
  g.fillRect(0, 0, EW, EH);
  if (held) {
    g.fillStyle = "rgba(120,0,0,0.10)";
    g.fillRect(0, 0, EW, EH);
  }
}

/** The line to show at time `t` (the latest one that has begun), or null. */
export function escLine(t: number): EscLine | null {
  let out: EscLine | null = null;
  for (const l of ESC_LINES) if (t >= l.at) out = l;
  return out;
}
