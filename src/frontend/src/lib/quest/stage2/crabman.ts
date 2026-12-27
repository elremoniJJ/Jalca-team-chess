/**
 * The Crab-man: a huge armoured crab, dark red chitin, bone spikes, burning eyes on stalks, two great serrated
 * pincers raised in front and four jointed legs a side. Drawn like the Jalca bosses: a pixel sprite with a dark
 * outline, painted big. Built from shapes on a small grid, mirrored left to right so both sides always match.
 */

type G = CanvasRenderingContext2D;

const PAL: Record<string, string> = {
  h: "#a83a26", // shell highlight
  r: "#74201a", // shell
  d: "#3c1212", // shell shadow
  s: "#150608", // the black of the mouth and sockets
  b: "#d6c6a4", // bone: spikes, claw tips, fangs
  B: "#9c8c6c", // bone shadow
  e: "#ffa818", // eyes
  E: "#fff2a8", // eye cores
};

const W = 48;
const H = 40;

function build(open: boolean): string[][] {
  const grid: string[][] = Array.from({ length: H }, () => Array<string>(W).fill("."));
  const put = (x: number, y: number, ch: string) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && x < W && y >= 0 && y < H) grid[y][x] = ch;
  };
  /** Same mark on both sides. */
  const both = (x: number, y: number, ch: string) => {
    put(x, y, ch);
    put(W - 1 - x, y, ch);
  };
  const thick = (x0: number, y0: number, x1: number, y1: number, w: number, ch: string | ((t: number) => string)) => {
    const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2) || 1;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      const c = typeof ch === "string" ? ch : ch(t);
      for (let dx = -w / 2; dx <= w / 2; dx++) for (let dy = -w / 2; dy <= w / 2; dy++) {
        if (dx * dx + dy * dy <= (w * w) / 4 + 0.6) both(x + dx, y + dy, c);
      }
    }
  };

  // Legs, behind everything: hip on the carapace edge, up and out to the knee, then down to a bone-tipped foot.
  for (let i = 0; i < 4; i++) {
    const hx = 15 - i * 1.5;
    const hy = 27 + i * 1.5;
    const kx = 8 - i * 2.2;
    const ky = 22 + i * 1.5;
    const fx = 3 - i * 0.2 + i * 1.2;
    const fy = H - 3 - (i % 2);
    thick(hx, hy, kx, ky, 2, "r");
    thick(kx, ky, fx, fy, 2, (t) => (t > 0.9 ? "b" : "d"));
    both(kx, ky - 1, "b");
  }

  // The claws: an arm up from the shoulder to a heavy palm, then two pincers with a gap and serrated edges.
  for (const [ax, ay, px, py] of [[13, 24, 8, 15]] as const) {
    thick(ax, ay, 9, 20, 3, "r");
    thick(9, 20, px, py + 2, 3, "d");
    // The palm.
    for (let y = py - 5; y <= py + 5; y++) for (let x = px - 6; x <= px + 6; x++) {
      const e = ((x - px) / 6.5) ** 2 + ((y - py) / 5.5) ** 2;
      if (e <= 1) both(x, y, e > 0.72 ? "d" : y < py - 1 ? "h" : "r");
    }
    // The outer pincer curves up and in; the inner one is shorter and meets it when the claw shuts.
    thick(px - 5, py - 2, px - 7, py - 9, 4, "r");
    thick(px - 7, py - 9, px - 3 + (open ? 0 : 2), py - 14, 3, "r");
    thick(px + 2, py - 3, px + 4 + (open ? 2 : -3), py - 9, 3, "r");
    thick(px + 4 + (open ? 2 : -3), py - 9, px + (open ? 4 : -2), py - 13, 2, "r");
    // Bone tips and the serrations along the inner edges.
    both(px - 3 + (open ? 0 : 2), py - 15, "b");
    both(px - 3 + (open ? 0 : 2), py - 14, "b");
    both(px + (open ? 4 : -2), py - 14, "b");
    both(px + (open ? 4 : -2), py - 13, "b");
    for (let i = 0; i < 4; i++) {
      both(px - 4 + (open ? 0 : 1), py - 4 - i * 2, "B");
      both(px + 2 + (open ? 1 : -1), py - 4 - i * 1.5, "B");
    }
  }

  // The carapace: a broad flattened shell, lit from above, banded, with bone spikes along the brow.
  const cx = 23.5;
  const cy = 26;
  const rx = 15.5;
  const ry = 10;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const nx = (x - cx) / rx;
    const ny = (y - cy) / ry;
    const e = nx * nx + ny * ny;
    if (e > 1) continue;
    let ch = "r";
    if (ny < -0.45) ch = "h";
    else if (ny > 0.45) ch = "d";
    if (e > 0.78) ch = ny < 0 ? "r" : "d";
    // Plates: thin dark arcs.
    for (const a of [0.34, 0.55]) if (Math.abs(Math.sqrt(nx * nx * 0.7 + ny * ny * 1.2) - a * 1.7) < 0.055 && ny > -0.25) ch = "d";
    // A bone ridge down the middle.
    if (Math.abs(nx) < 0.07 && ny > -0.2) ch = "b";
    if (x < W / 2 + 0 && Math.abs(nx) < 0.07) ch = ch;
    put(x, y, ch);
  }
  // Spikes along the front of the shell.
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (1.15 + i * 0.17);
    const sx = cx + Math.cos(a) * rx;
    const sy = cy + Math.sin(a) * ry;
    both(sx, sy - 1, "b");
    both(sx, sy - 2, "b");
    both(sx - 0.5, sy - 3, "B");
  }
  // Studs.
  for (const [x, y] of [[14, 24], [17, 29], [11, 27], [19, 31]] as [number, number][]) both(x, y, "b");

  // The eyes, on short stalks, with a heavy brow: angry.
  for (const ex of [19, 17.5]) {
    void ex;
  }
  thick(19, 18, 18, 11, 2, "r");
  thick(18, 11, 18, 9, 3, "d");
  for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 4; dx++) both(16 + dx, 4 + dy, dy === 0 || dy === 3 || dx === 0 || dx === 3 ? "s" : dx > 1 ? "E" : "e");
  both(16, 3, "d");
  both(17, 3, "d");
  both(18, 2, "d");
  both(19, 2, "d");

  // The mouth: black, with bone mandibles that hang and cross.
  for (let y = 31; y <= 34; y++) for (let x = 19; x <= 28; x++) {
    if (y === 34 && (x < 21 || x > 26)) continue;
    put(x, y, "s");
  }
  for (const x of [20, 22, 25, 27]) {
    put(x, 31, "b");
    put(x, 32, "b");
    put(x, 33, "B");
  }
  both(21, 35, "b");
  both(22, 36, "b");
  put(23, 35, "b");
  put(24, 35, "b");
  return grid;
}

const OPEN = build(true);
const SHUT = build(false);
export const CRAB_W = W;
export const CRAB_H = H;

/** Paint the Crab-man with his feet at (x, feetY); `s` is the size of one sprite pixel. */
export function drawCrabMan(c: G, x: number, feetY: number, s: number, t: number): void {
  const rows = Math.floor(t * 1.4) % 4 === 3 ? SHUT : OPEN;
  const breathe = Math.round(Math.sin(t * 2) * 0.6 * s);
  const ox = Math.round(x - (W * s) / 2);
  const oy = Math.round(feetY - H * s + 2 * s);
  const paint = (px: number, py: number, only?: string) => {
    for (let r = 0; r < H; r++) {
      for (let k = 0; k < W; k++) {
        const ch = rows[r][k];
        if (ch === ".") continue;
        c.fillStyle = only ?? PAL[ch] ?? "#74201a";
        c.fillRect(ox + k * s + px, oy + r * s + py + (r < 36 ? breathe : 0), s, s);
      }
    }
  };
  for (const [px, py] of [[-2, 0], [2, 0], [0, -2], [0, 2]] as [number, number][]) paint(px, py, "#07030a");
  paint(0, 0);
  // The eyes burn: a soft glow that flickers.
  c.save();
  c.globalAlpha = 0.35 + 0.2 * Math.sin(t * 7);
  c.fillStyle = "#ff9a10";
  for (const cx of [ox + 18 * s, ox + (W - 18) * s]) {
    c.beginPath();
    c.ellipse(cx, oy + 6 * s + breathe, 4 * s, 3 * s, 0, 0, 7);
    c.fill();
  }
  c.restore();
}
