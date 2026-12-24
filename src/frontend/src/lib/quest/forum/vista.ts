/**
 * The view from the edge of the canyon, drawn in pixels: the far side seen across the haze, then the dark below
 * when you look down, and the crow that comes up out of it.
 */
import { hash, vnoise } from "./art";

export const VW = 240;
export const VH = 176;

type G = CanvasRenderingContext2D;

const mix = (a: number[], b: number[], k: number) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const css = (c: number[]) => `rgb(${c[0]},${c[1]},${c[2]})`;

/** Standing at the edge, looking across: sky, far walls in layers of haze, a sea of mist far down, and the near lip. */
export function drawVista(g: G, t: number) {
  g.imageSmoothingEnabled = false;
  // Sky: dusk bands.
  const sky = [[58, 54, 86], [96, 72, 98], [150, 98, 100], [206, 142, 108], [232, 178, 120]];
  const horizon = 62;
  for (let y = 0; y < horizon; y++) {
    const k = (y / horizon) * (sky.length - 1);
    const i = Math.min(sky.length - 2, Math.floor(k));
    g.fillStyle = css(mix(sky[i], sky[i + 1], k - i));
    g.fillRect(0, y, VW, 1);
  }
  // A low sun behind the haze.
  g.fillStyle = "rgba(255,226,170,0.55)";
  g.fillRect(150, 50, 18, 10);
  g.fillStyle = "rgba(255,240,200,0.8)";
  g.fillRect(154, 52, 10, 6);
  // The far walls: four layers, nearer ones darker and lower, each with strata.
  for (let layer = 0; layer < 4; layer++) {
    const base = horizon + layer * 15;
    const dark = layer * 0.2;
    for (let x = 0; x < VW; x++) {
      const top = base - 22 + Math.floor(vnoise(x / (14 - layer * 2), layer * 7, 31 + layer) * 18) + Math.floor(hash(x >> 1, layer, 5) * 2);
      for (let y = top; y < VH; y++) {
        const band = vnoise(x / 10, y / 2.4, 40 + layer) * 0.5 + hash(x, y, layer) * 0.12;
        const haze = Math.max(0, 0.78 - layer * 0.2 - (y - top) * 0.004);
        const rock = [Math.floor((150 - layer * 20) * (0.55 + band)), Math.floor((98 - layer * 14) * (0.55 + band)), Math.floor((84 - layer * 10) * (0.55 + band))];
        const c = mix(rock.map((v) => Math.floor(v * (1 - dark))), [190, 140, 130], haze);
        g.fillStyle = css(c);
        g.fillRect(x, y, 1, 1);
        if (y > base + 16 + layer * 8) break;
      }
    }
  }
  // The deep: a sea of mist and darkness down the middle, dark at the bottom.
  for (let y = 108; y < VH; y++) {
    const k = (y - 108) / (VH - 108);
    for (let x = 0; x < VW; x++) {
      const m = vnoise(x / 18 + t * 0.15, y / 5, 61);
      const c = mix([118, 100, 120], [8, 8, 16], Math.min(1, k * 1.15 + 0.1 * m));
      g.fillStyle = css(c);
      g.fillRect(x, y, 1, 1);
    }
  }
  // Mist drifting across.
  g.globalAlpha = 0.22;
  g.fillStyle = "#e8d4d0";
  for (let i = 0; i < 7; i++) {
    const mx = ((i * 53 + t * (4 + i)) % (VW + 60)) - 30;
    g.fillRect(Math.round(mx), 92 + i * 9, 40 + (i % 3) * 14, 2);
  }
  g.globalAlpha = 1;
  // Far birds.
  g.fillStyle = "#2a1c28";
  for (let i = 0; i < 3; i++) {
    const bx = Math.round(((t * (6 + i * 3) + i * 80) % (VW + 20)) - 10), by = 30 + i * 12 + Math.round(Math.sin(t * 2 + i) * 2);
    g.fillRect(bx, by, 1, 1);
    g.fillRect(bx + 1, by + 1, 1, 1);
    g.fillRect(bx + 2, by, 1, 1);
  }
  // The near lip: stones and a few blades of dead grass.
  g.fillStyle = "#2a2018";
  g.fillRect(0, 160, VW, 16);
  for (let x = 0; x < VW; x++) {
    const h = Math.floor(vnoise(x / 6, 3, 71) * 7);
    g.fillStyle = hash(x, 1, 2) < 0.3 ? "#6a5a48" : "#4a3c2e";
    g.fillRect(x, 158 - h, 1, 3 + h);
    if (hash(x, 2, 3) < 0.04) {
      g.fillStyle = "#6e6a3a";
      g.fillRect(x, 154 - h, 1, 4);
    }
  }
  g.fillStyle = "#1a140e";
  g.fillRect(0, 166, VW, 10);
}

/** Looking straight down: the walls close in toward a black that has no bottom. */
export function drawDark(g: G, t: number, seconds: number) {
  g.imageSmoothingEnabled = false;
  g.fillStyle = "#030308";
  g.fillRect(0, 0, VW, VH);
  const cx = VW / 2, cy = VH / 2 + 4;
  // Rock walls running in toward the centre: strata lines in perspective.
  for (let y = 0; y < VH; y++) {
    for (let x = 0; x < VW; x++) {
      const dx = x - cx, dy = y - cy;
      const d = Math.hypot(dx / 1.5, dy);
      if (d < 16) continue;
      const k = Math.max(0, 1 - d / 120);
      const ang = Math.atan2(dy, dx);
      const rings = vnoise(Math.log(d + 2) * 6, ang * 3, 81);
      const strata = (Math.floor(Math.log(d + 2) * 9) % 2 === 0 ? 1 : 0.7) * (0.55 + rings * 0.6);
      const v = Math.floor(36 * strata * (1 - k) * (0.4 + hash(x, y, 9) * 0.25) + 3);
      const c = Math.min(70, v);
      if (c > 5) {
        g.fillStyle = `rgb(${c + 6},${c + 3},${c + 4})`;
        g.fillRect(x, y, 1, 1);
      }
    }
  }
  // The black at the middle.
  const gr = g.createRadialGradient(cx, cy, 2, cx, cy, 44);
  gr.addColorStop(0, "rgba(0,0,4,1)");
  gr.addColorStop(1, "rgba(0,0,4,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, VW, VH);
  // Mist rising slowly out of it.
  g.globalAlpha = 0.14;
  g.fillStyle = "#9a8c98";
  for (let i = 0; i < 6; i++) {
    const my = VH - ((t * (6 + i * 2) + i * 40) % (VH + 20));
    g.fillRect(Math.round(cx - 50 + i * 12 + Math.sin(t + i) * 6), Math.round(my), 30 + i * 5, 2);
  }
  g.globalAlpha = 1;
  // After a few seconds, two points of red, far down, looking up.
  if (seconds > 2.6) {
    const a = Math.min(1, (seconds - 2.6) / 1.4) * (0.6 + 0.4 * Math.sin(t * 6));
    g.fillStyle = `rgba(230,60,40,${a})`;
    g.fillRect(cx - 4, cy + 3, 2, 1);
    g.fillRect(cx + 3, cy + 3, 2, 1);
  }
}

/** The crow, rushing up out of the dark toward the viewer and slashing with a knife. p runs from 0 to 1. */
export function drawCrow(g: G, p: number, t: number) {
  const cx = VW / 2, cy = VH / 2 + 4;
  // It rises and grows.
  const grow = Math.min(1, p / 0.7);
  const s = 0.7 + grow * grow * 14;
  const x = cx + Math.sin(p * 5) * (6 + grow * 16);
  const y = cy - grow * 40 + (1 - grow) * 6;
  const flap = Math.sin(t * 26);
  g.fillStyle = "#1e1c2a";
  // Wings.
  for (let i = 1; i <= 6; i++) {
    const lift = -flap * i * 0.9 * s * 0.35;
    const w = Math.max(1, s * 1.1);
    g.fillRect(Math.round(x - 1.6 * s - i * s * 1.15), Math.round(y - s + lift), Math.round(w * 1.2), Math.round(s * (1.2 - i * 0.12) + 1));
    g.fillRect(Math.round(x + 1.0 * s + (i - 1) * s * 1.15), Math.round(y - s + lift), Math.round(w * 1.2), Math.round(s * (1.2 - i * 0.12) + 1));
  }
  // Body and head.
  g.fillRect(Math.round(x - 1.6 * s), Math.round(y - s), Math.round(3.2 * s), Math.round(3 * s));
  g.fillRect(Math.round(x - 0.9 * s), Math.round(y - 2.3 * s), Math.round(1.8 * s), Math.round(1.6 * s));
  g.fillStyle = "#e0922a";
  g.fillRect(Math.round(x + 0.9 * s), Math.round(y - 1.7 * s), Math.round(1.3 * s), Math.round(0.6 * s) + 1);
  g.fillStyle = "#e84a30";
  g.fillRect(Math.round(x + 0.1 * s), Math.round(y - 1.9 * s), Math.round(0.5 * s) + 1, Math.round(0.5 * s) + 1);
  // A knife in the claw.
  g.fillStyle = "#6a4a28";
  g.fillRect(Math.round(x - 0.4 * s), Math.round(y + 2.0 * s), Math.round(0.6 * s) + 1, Math.round(1.3 * s));
  g.fillStyle = "#d8dce8";
  g.fillRect(Math.round(x - 0.3 * s), Math.round(y + 3.3 * s), Math.round(0.5 * s) + 1, Math.round(3 * s));
  // The slash.
  if (p > 0.72) {
    const k = Math.min(1, (p - 0.72) / 0.2);
    g.strokeStyle = `rgba(255,255,255,${0.9 * (1 - Math.max(0, (p - 0.9) / 0.1))})`;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(VW * 0.78, VH * 0.1);
    g.lineTo(VW * (0.78 - 0.6 * k), VH * (0.1 + 0.8 * k));
    g.stroke();
  }
  if (p > 0.85) {
    g.fillStyle = `rgba(190,20,20,${Math.min(0.55, (p - 0.85) * 3.5)})`;
    g.fillRect(0, 0, VW, VH);
  }
}
