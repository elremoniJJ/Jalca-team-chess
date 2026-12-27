/**
 * The Crab-man: a towering armoured crab-warrior, dark red chitin, glowing eyes, serrated claws. Drawn like the
 * Jalca bosses: a pixel sprite with a dark outline, painted big. The left half of the body is written out and
 * mirrored, so both sides always match; the legs are laid in with lines.
 */

type G = CanvasRenderingContext2D;

const PAL: Record<string, string> = {
  h: "#a83a26", // shell highlight
  r: "#74201a", // shell
  d: "#3c1212", // shell shadow
  s: "#150608", // the black of the mouth and joints
  b: "#d6c6a4", // bone: spikes, claw tips, fangs
  B: "#9c8c6c", // bone shadow
  e: "#ffa818", // eyes
  E: "#fff2a8", // eye cores
};

const W = 34;
const H = 48;

// Each row: the claw side (columns 0-8) and the body side (columns 9-16), mirrored to the right.
const ROWS: [string, string][] = [
  ["........b", ".......b"],
  ["........b", "......bb"],
  ["bb.....bb", "..hhhhhh"],
  ["bBb....hr", "hrrrrrrr"],
  ["bbBb.bB.h", "rrrrrrrr"],
  [".bbBbBBhr", "rrdeedrr"],
  [".bhrbhrrr", "rrrdeEEd"],
  [".bhrrrrrb", "rrrddddd"],
  ["..bhrrrb.", "rrdsssss"],
  ["..bhrrrb.", "rdsbsbsb"],
  ["..brrrrb.", "rdsbBbBb"],
  ["bbbrdrrbb", "bhdsbBbB"],
  [".bBrdrrB.", "bhhrdsBb"],
  ["..brdrrb.", "bbhhhrdd"],
  ["..hrdrrhh", "bhhhrrrr"],
  [".hhrrrrhr", "bhrrrrrr"],
  [".hrrrrrrr", "hrrrrrrr"],
  [".hrrrrrrr", "hhrrrrrb"],
  ["..hrrrrrr", "hrrrrrbb"],
  ["...hrrrrr", "hrrrrrbb"],
  ["....hrrrr", "rrrdddbb"],
  [".....hrrr", "rrhrrrbb"],
  [".......rr", "rrrrrrbb"],
  [".......rr", "rdddddbB"],
  ["........r", "hrrrrrbb"],
  ["........r", "rrrrrrbb"],
  [".........", "rdddddbB"],
  [".........", ".hrrrrbb"],
  [".........", ".rrrrrbb"],
  [".........", ".rdddrbB"],
  [".........", "..rrrrbb"],
  [".........", "..rdddbB"],
  [".........", "...rrrbb"],
  [".........", "....rrbb"],
];

function build(open: boolean, t: number): string[][] {
  const grid: string[][] = Array.from({ length: H }, () => Array<string>(W).fill("."));
  const put = (x: number, y: number, ch: string) => {
    if (x >= 0 && x < W && y >= 0 && y < H) grid[y][x] = ch;
  };
  // Legs first, behind the body: four a side, hip to knee (up and out) to foot.
  const line = (x0: number, y0: number, x1: number, y1: number, ch: string) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / n);
      const y = Math.round(y0 + ((y1 - y0) * i) / n);
      put(x, y, ch);
      put(x + 1, y, ch);
    }
  };
  for (let i = 0; i < 4; i++) {
    const hy = 22 + i * 2;
    const hx = 12 - i;
    const kx = hx - 5 - i;
    const ky = hy - 2 - (3 - i);
    const fx = kx - 3 - i;
    const fy = H - 2 - (i % 2);
    for (const m of [0, 1]) {
      const X = (x: number) => (m ? W - 1 - x - 1 : x);
      line(X(hx), hy, X(kx), ky, "r");
      line(X(kx), ky, X(fx), fy, "d");
      put(X(fx), fy + 1, "b");
      put(X(kx), ky - 1, "b");
    }
  }
  // The body, mirrored.
  ROWS.forEach(([claw, body], y) => {
    const half = claw + body;
    for (let x = 0; x < 17; x++) {
      const ch = half[x];
      if (ch === ".") continue;
      put(x, y + 3, ch);
      put(W - 1 - x, y + 3, ch === "e" || ch === "E" ? ch : ch);
    }
  });
  // Claws shut for a moment now and then: the upper prong swings down onto the lower.
  if (!open) {
    for (const m of [0, 1]) {
      const X = (x: number) => (m ? W - 1 - x : x);
      for (let y = 3; y <= 6; y++) for (let x = 0; x <= 4; x++) put(X(x), y, ".");
      for (const [x, y] of [[1, 7], [2, 7], [3, 7], [4, 8], [0, 8], [1, 8]] as [number, number][]) put(X(x), y, "b");
    }
  }
  void t;
  return grid;
}

const OPEN = build(true, 0);
const SHUT = build(false, 0);
export const CRAB_W = W;
export const CRAB_H = H;

/** Paint the Crab-man with his feet at (x, feetY); `s` is the size of one sprite pixel. */
export function drawCrabMan(c: G, x: number, feetY: number, s: number, t: number): void {
  const rows = Math.floor(t * 1.4) % 4 === 3 ? SHUT : OPEN;
  const breathe = Math.round(Math.sin(t * 2) * 0.6 * s);
  const ox = Math.round(x - (W * s) / 2);
  const oy = Math.round(feetY - H * s + 2 * s);
  const paint = (px: number, py: number, only?: string, y0 = 0) => {
    for (let r = y0; r < H; r++) {
      for (let k = 0; k < W; k++) {
        const ch = rows[r][k];
        if (ch === ".") continue;
        c.fillStyle = only ?? PAL[ch] ?? "#74201a";
        c.fillRect(ox + k * s + px, oy + r * s + py + (r < 40 ? breathe : 0), s, s);
      }
    }
  };
  for (const [px, py] of [[-2, 0], [2, 0], [0, -2], [0, 2]] as [number, number][]) paint(px, py, "#07030a");
  paint(0, 0);
  // The eyes burn: a soft glow that flickers.
  const gl = 0.35 + 0.2 * Math.sin(t * 7);
  c.save();
  c.globalAlpha = gl;
  c.fillStyle = "#ff9a10";
  for (const cx of [x - 3.5 * s, x + 3.5 * s]) {
    c.beginPath();
    c.ellipse(cx, oy + 9.5 * s + breathe, 5 * s, 2.5 * s, 0, 0, 7);
    c.fill();
  }
  c.restore();
}
