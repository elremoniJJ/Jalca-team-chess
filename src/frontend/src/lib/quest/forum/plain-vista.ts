/**
 * The first sight of the Snake Plain, drawn in pixels: the grey plain running away to the horizon, a few lonely rocks,
 * the huge locked box far off, and the flying snakes wheeling in the dusk sky above it.
 */
import { hash, vnoise } from "./art";
import { VH, VW } from "./vista";

type G = CanvasRenderingContext2D;
const HORIZON = 66;

const mix = (a: number[], b: number[], k: number) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const css = (c: number[]) => `rgb(${c[0]},${c[1]},${c[2]})`;

/** A flying snake seen from far away: a wavy body, beating wings. dir 1 faces right. */
function snake(g: G, x: number, y: number, t: number, dir: number, s: number, ph: number) {
  const n = 8;
  const flap = Math.sin(t * 14 + ph);
  g.fillStyle = "rgba(30,34,30,0.9)";
  const w = Math.max(2, Math.round(4 * s));
  g.fillRect(Math.round(x - dir * 2 * s), Math.round(y - 3 * s - flap * 3 * s), w + 2, Math.max(1, Math.round(2 * s)));
  g.fillRect(Math.round(x + dir * 2 * s), Math.round(y - 2 * s + flap * 2 * s), w, Math.max(1, Math.round(2 * s)));
  for (let i = n - 1; i >= 0; i--) {
    const bx = x - dir * i * 2.4 * s;
    const by = y + Math.sin(t * 6 + i * 0.9 + ph) * 1.6 * s;
    g.fillStyle = i === 0 ? "#1a2a1a" : "#223022";
    const q = Math.max(1, Math.round(2 * s));
    g.fillRect(Math.round(bx), Math.round(by), q, q);
  }
  g.fillStyle = "#d83030";
  g.fillRect(Math.round(x + dir * 2 * s), Math.round(y), 1, 1);
}

export function drawPlainVista(g: G, t: number) {
  g.imageSmoothingEnabled = false;
  // Sky: a heavy dusk, ochre low down.
  const sky = [[40, 40, 58], [74, 62, 78], [122, 88, 90], [176, 124, 96], [206, 156, 108]];
  for (let y = 0; y < HORIZON; y++) {
    const k = (y / HORIZON) * (sky.length - 1);
    const i = Math.min(sky.length - 2, Math.floor(k));
    g.fillStyle = css(mix(sky[i], sky[i + 1], k - i));
    g.fillRect(0, y, VW, 1);
  }
  // Clouds, drifting.
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 53 + t * (3 + i)) % (VW + 80)) - 40;
    g.fillStyle = "rgba(30,26,40,0.35)";
    g.fillRect(Math.round(cx), 8 + i * 7, 40 + (i % 3) * 14, 3);
    g.fillRect(Math.round(cx + 8), 10 + i * 7, 26, 2);
  }
  // Far hills, one dark band.
  for (let x = 0; x < VW; x++) {
    const top = HORIZON - 5 - Math.floor(vnoise(x / 16, 3, 71) * 9);
    g.fillStyle = "#3a3434";
    g.fillRect(x, top, 1, HORIZON - top + 1);
  }
  // The plain: grey earth in bands, paler in the distance, with a little dust.
  for (let y = HORIZON; y < VH; y++) {
    const k = (y - HORIZON) / (VH - HORIZON);
    for (let x = 0; x < VW; x += 2) {
      const n = vnoise(x / (6 + k * 10), y / (2 + k * 3), 72) * 0.6 + hash(x, y, 73) * 0.25;
      const v = 78 + n * 40 - k * 24;
      g.fillStyle = `rgb(${Math.round(v)},${Math.round(v - 4)},${Math.round(v - 12)})`;
      g.fillRect(x, y, 2, 1);
    }
  }
  // Lonely rocks, bigger the nearer.
  const rocks = [[34, 96, 6], [186, 90, 5], [60, 120, 10], [200, 128, 11], [140, 108, 4], [18, 150, 16], [226, 152, 14]];
  for (const [rx, ry, rs] of rocks) {
    g.fillStyle = "#4a4640";
    g.fillRect(rx - rs, ry - rs, rs * 2, rs);
    g.fillRect(rx - rs + 2, ry - rs - 2, rs * 2 - 4, 3);
    g.fillStyle = "#6a655c";
    g.fillRect(rx - rs, ry - rs, rs * 2, 1);
    g.fillStyle = "#2a2724";
    g.fillRect(rx - rs, ry - 2, rs * 2, 2);
  }
  // The box, very far off: only a small dark shape on the horizon, hazy with distance, its foot hidden by low rocks.
  const bx = 113, bw = 15, bh = 9, by = HORIZON - 5;
  g.globalAlpha = 0.8;
  g.fillStyle = "#4a3523";
  g.fillRect(bx, by + 2, bw, bh - 2);
  g.fillStyle = "#6a4a2c";
  g.fillRect(bx - 1, by, bw + 2, 3);
  g.fillStyle = "#2c2c32";
  g.fillRect(bx + 2, by + 3, 1, bh - 3);
  g.fillRect(bx + bw - 3, by + 3, 1, bh - 3);
  g.fillStyle = "#c9962a";
  for (let i = 0; i < 5; i++) g.fillRect(bx + 2 + i * 3, by + 6, 1, 1);
  g.globalAlpha = 1;
  // low rocks in front of its foot
  for (const [mx, mw, mh] of [[104, 9, 3], [117, 7, 2], [126, 10, 3], [136, 6, 2]]) {
    g.fillStyle = "#524d46";
    g.fillRect(mx, HORIZON + 4 - mh, mw, mh);
    g.fillStyle = "#6a655c";
    g.fillRect(mx + 1, HORIZON + 4 - mh, mw - 2, 1);
  }
  // The flying snakes, wheeling in a wide ring above the box.
  for (let i = 0; i < 5; i++) {
    const a = t * (0.5 + i * 0.07) + i * 1.3;
    const x = 120 + Math.cos(a) * (70 + i * 6);
    const y = 28 + Math.sin(a) * (12 + (i % 2) * 6) + i * 2;
    const dir = -Math.sin(a) >= 0 ? 1 : -1;
    snake(g, x, y, t, dir, 1 + (Math.sin(a) + 1) * 0.35, i);
  }
  // Dust on the wind.
  for (let i = 0; i < 26; i++) {
    const x = (hash(i, 1, 75) * VW + t * (10 + hash(i, 2, 76) * 14)) % VW;
    const y = HORIZON + 6 + hash(i, 3, 77) * (VH - HORIZON - 8) + Math.sin(t + i) * 1.5;
    g.fillStyle = "rgba(200,190,170,0.35)";
    g.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
  // Dark at the bottom, where the words go.
  const vg = g.createLinearGradient(0, VH * 0.55, 0, VH);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(0,0,0,0.55)");
  g.fillStyle = vg;
  g.fillRect(0, 0, VW, VH);
}
