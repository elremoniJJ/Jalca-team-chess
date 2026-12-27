/** Pictures for the egging of the mayor's mansion (480 x 270 canvas). */
type G = CanvasRenderingContext2D;
export const EW = 480;
export const EH = 270;
/** The front of the mansion (where eggs can land). */
export const FACADE = { x: 236, y: 64, w: 228, h: 128 };
export const GROUND_Y = 200;

const R = (g: G, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

export interface Splat {
  x: number;
  y: number;
  r: number;
  born: number;
  seed: number;
  /** Fades out while an agent cleans it (0 to 1). */
  gone: number;
}

/** Dusk sky, the road, and the mansion at the end of it. */
export function drawBackdrop(g: G, t: number): void {
  const sky = g.createLinearGradient(0, 0, 0, 150);
  sky.addColorStop(0, "#2a3a52");
  sky.addColorStop(1, "#b49a74");
  g.fillStyle = sky;
  g.fillRect(0, 0, EW, 160);
  // Cold moon and a few stars.
  R(g, 60, 30, 14, 14, "#e8e4d0");
  R(g, 64, 28, 6, 18, "#e8e4d0");
  g.fillStyle = "rgba(255,255,255,.55)";
  for (let i = 0; i < 18; i++) g.fillRect((i * 83) % 470, 8 + ((i * 37) % 60), 1, 1);
  // Hills.
  g.fillStyle = "#3b3f35";
  for (let x = 0; x < EW; x += 6) g.fillRect(x, 128 + Math.round(Math.sin(x / 31) * 6), 6, 40);
  // Ground and road.
  R(g, 0, 160, EW, EH - 160, "#4a5238");
  R(g, 0, GROUND_Y - 8, EW, 70, "#8a7a5a");
  g.fillStyle = "#7a6a4c";
  for (let i = 0; i < 40; i++) g.fillRect((i * 53) % EW, GROUND_Y + ((i * 17) % 60), 14, 2);
  mansion(g, t);
}

function mansion(g: G, t: number): void {
  const { x, y, w, h } = FACADE;
  // Fence.
  for (let fx = 200; fx < EW; fx += 10) {
    R(g, fx, GROUND_Y - 22, 3, 22, "#1a1a1e");
    R(g, fx - 1, GROUND_Y - 24, 5, 3, "#1a1a1e");
  }
  R(g, 200, GROUND_Y - 16, EW - 200, 2, "#1a1a1e");
  // Wings and main block.
  R(g, x - 16, y + 30, 20, h - 30, "#cfc9b8");
  R(g, x + w - 4, y + 30, 20, h - 30, "#cfc9b8");
  R(g, x, y, w, h, "#e6e2d4");
  R(g, x, y + h - 4, w, 4, "#b6b09c");
  // Roof, chimneys, pediment.
  R(g, x - 20, y - 12, w + 40, 14, "#3a3a44");
  R(g, x - 8, y - 22, w + 16, 12, "#2e2e38");
  R(g, x + w / 2 - 36, y - 40, 72, 20, "#3a3a44");
  R(g, x + w / 2 - 24, y - 32, 48, 12, "#e6e2d4");
  R(g, x + 20, y - 36, 10, 16, "#8a6a58");
  R(g, x + w - 30, y - 36, 10, 16, "#8a6a58");
  // Windows, a few lit.
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 6; c++) {
      if (c === 2 || c === 3) {
        if (r === 1) continue;
      }
      const wx = x + 12 + c * 36;
      const wy = y + 14 + r * 40;
      R(g, wx - 1, wy - 1, 20, 28, "#8a8470");
      R(g, wx, wy, 18, 26, (r * 6 + c + Math.floor(t / 3)) % 5 === 0 ? "#f2d070" : "#2a3040");
      R(g, wx + 8, wy, 2, 26, "#8a8470");
      R(g, wx, wy + 12, 18, 2, "#8a8470");
    }
  }
  // Columns, door and steps.
  const dx = x + w / 2 - 20;
  R(g, dx - 10, y + 52, 6, h - 56, "#f2eee0");
  R(g, dx + 44, y + 52, 6, h - 56, "#f2eee0");
  R(g, dx - 14, y + 48, 68, 6, "#cfc9b8");
  R(g, dx, y + 66, 40, h - 70, "#5a3a24");
  R(g, dx + 18, y + 66, 3, h - 70, "#3a2414");
  R(g, dx + 28, y + 100, 4, 4, "#e8c050");
  R(g, dx - 18, y + h, 76, 4, "#b6b09c");
  R(g, dx - 26, y + h + 4, 92, 4, "#a49e8a");
}

/** An egg that has hit the wall: a white splash with a yolk, and drips that grow. */
export function drawSplat(g: G, s: Splat, now: number): void {
  const a = 1 - s.gone;
  if (a <= 0) return;
  g.globalAlpha = a;
  const age = now - s.born;
  const r = s.r;
  const px = Math.round(s.x);
  const py = Math.round(s.y);
  // The white, a ragged blob.
  g.fillStyle = "#f6f4ea";
  for (let i = 0; i < 9; i++) {
    const ang = (i / 9) * Math.PI * 2 + s.seed;
    const rr = r * (0.7 + ((Math.sin(s.seed * 9 + i * 2.1) + 1) / 2) * 0.6);
    g.fillRect(px + Math.round(Math.cos(ang) * rr) - 3, py + Math.round(Math.sin(ang) * rr * 0.8) - 2, 6, 5);
  }
  g.fillRect(px - r, py - 3, r * 2, 6);
  g.fillRect(px - 4, py - r + 1, 8, r * 2 - 2);
  // Drips run down.
  g.fillStyle = "#efe9cc";
  for (let i = -1; i <= 1; i++) {
    const len = Math.min(r + 12, 4 + age * (6 + ((i + 2) % 3) * 2));
    g.fillRect(px + i * 4 - 1, py + 2, 3, Math.round(len));
  }
  // The yolk.
  g.fillStyle = "#f2b81c";
  g.fillRect(px - 3, py - 2, 6, 5);
  g.fillStyle = "#ffd84a";
  g.fillRect(px - 2, py - 2, 3, 2);
  g.globalAlpha = 1;
}

/** An egg in the air. */
export function drawEgg(g: G, x: number, y: number): void {
  R(g, x - 2, y - 3, 4, 6, "#1a1812");
  R(g, x - 1, y - 2, 2, 4, "#f6f4ea");
  R(g, x - 2, y - 1, 4, 3, "#f6f4ea");
}

/**
 * The ghost of the mayor: a tall, translucent figure in a top hat, with a sash, a stern face and whiskers, in light
 * and dark greys, that fades away into wisps at the bottom. (A made-up face, not anyone's likeness.)
 */
export function drawGhostMayor(g: G, cx: number, top: number, alpha: number, t: number): void {
  const u = 5;
  const bob = Math.round(Math.sin(t * 1.6) * 3);
  const P = (gx: number, gy: number, gw: number, gh: number, c: string) => R(g, cx + gx * u, top + bob + gy * u, gw * u, gh * u, c);
  g.save();
  g.globalAlpha = alpha;
  // Hat.
  P(-4, 0, 8, 3, "#3c4046");
  P(-4, 2, 8, 1, "#8d939a");
  P(-7, 3, 14, 1, "#2a2e33");
  // Face, whiskers and beard.
  P(-5, 4, 10, 9, "#cdd2d6");
  P(-6, 7, 1, 6, "#9aa0a6");
  P(5, 7, 1, 6, "#9aa0a6");
  P(-4, 12, 8, 3, "#9aa0a6");
  P(-3, 13, 6, 2, "#7a8087");
  // Brows, hollow eyes, nose and a stern mouth.
  P(-4, 6, 3, 1, "#2a2e33");
  P(1, 6, 3, 1, "#2a2e33");
  P(-3, 7, 2, 2, "#2a2e33");
  P(1, 7, 2, 2, "#2a2e33");
  P(-1, 9, 2, 2, "#a8aeb4");
  P(-2, 12, 4, 1, "#2a2e33");
  // Collar, coat and sash.
  P(-3, 15, 6, 1, "#e4e8ec");
  P(-10, 16, 20, 7, "#2e3338");
  P(-10, 16, 3, 7, "#3a3f44");
  for (let i = 0; i < 7; i++) P(-9 + i * 2, 16 + i, 3, 1, "#a3a9af");
  P(3, 20, 2, 2, "#c8ccd0");
  // The lower body thins into wisps.
  for (let row = 0; row < 8; row++) {
    const w = 18 - row * 2;
    for (let i = -w / 2; i < w / 2; i += 2) {
      if (Math.sin(i * 2.3 + row * 1.7 + t * 2) > row * 0.18 - 0.5) P(i, 23 + row, 2, 1, row < 4 ? "#2e3338" : "#6a7077");
    }
  }
  g.restore();
}

/** A few green 1s and 0s falling over the mansion; `k` is how strongly they show (0 to 1). */
export function drawMatrix(g: G, t: number, k: number): void {
  if (k <= 0) return;
  const { x, y, w, h } = FACADE;
  g.font = "bold 9px monospace";
  g.textAlign = "center";
  for (let i = 0; i < 26; i++) {
    const cx = x - 10 + ((i * 47 + 13) % (w + 20));
    const speed = 22 + ((i * 7) % 18);
    const phase = (t * speed + i * 31) % (h + 60);
    for (let j = 0; j < 5; j++) {
      const yy = y - 20 + phase - j * 10;
      if (yy < y - 20 || yy > y + h + 6) continue;
      const a = (1 - j / 5) * 0.85 * k;
      g.fillStyle = j === 0 ? `rgba(200,255,210,${a})` : `rgba(44,255,106,${a * 0.8})`;
      g.fillText(((i * 3 + j + Math.floor(t * 3)) % 2).toString(), cx, yy);
    }
  }
}

/** A small agent in a dark suit and sunglasses, with a sponge. `scrub` swings the arm. */
export function drawAgent(g: G, x: number, y: number, face: number, scrub: number, t: number): void {
  const bob = Math.round(Math.sin(t * 9 + x) * 0.8);
  R(g, x - 4, y - 14 + bob, 8, 8, "#15161a");
  R(g, x - 3, y - 20 + bob, 6, 6, "#e6c8a8");
  R(g, x - 3, y - 18 + bob, 6, 2, "#0a0a0c");
  R(g, x - 1, y - 14 + bob, 2, 6, "#f2f2f2");
  R(g, x - 4, y - 6 + bob, 3, 6, "#15161a");
  R(g, x + 1, y - 6 + bob, 3, 6, "#15161a");
  const sx = x + face * (6 + scrub * 3);
  R(g, x + face * 3, y - 13 + bob, face * 4, 2, "#15161a");
  R(g, sx - 2, y - 15 + bob, 5, 5, "#e8d870");
  R(g, sx - 1, y - 14 + bob, 3, 3, "#f6ec9a");
}
