/**
 * The Crab-man, drawn like the Jalca bosses: a pixel sprite with a dark outline, painted big. Half the sprite is
 * written out and mirrored, so both sides always match.
 */

type G = CanvasRenderingContext2D;

const PAL: Record<string, string> = {
  r: "#d8402a", // shell
  R: "#9c2418", // shell shadow
  o: "#f48a52", // shell highlight
  c: "#e0502e", // claw
  C: "#7c1a12", // claw inside
  t: "#f8e6c8", // claw tips and teeth
  w: "#ffffff",
  k: "#15161c",
  y: "#f2c46a", // belly plates
  Y: "#c8903c",
  b: "#3a5a8a", // the sailor's belt
  g: "#e3b341",
};

// The left half, 14 columns, 34 rows. Eyes on stalks, a big shell, a grim mouth, a belly, claws and legs.
const HALF_A = [
  "........wwkk..",
  "........wwkk..",
  "........wwkk..",
  ".........rR...",
  ".........rR...",
  "..tt.tt..rrrrr",
  ".tcctcct.rrrrr",
  ".tcCCcCct.rrrr",
  ".tcCCCCct.rooo",
  "..tcCCct.rroor",
  "..tccccrrrrrrr",
  "...tcccrrrrrrr",
  "....cccrrrkkkk",
  "...rrcrrrkwkwk",
  "...rrrrrrkkkkk",
  "..rrrrrrrrkwkw",
  "..rrrrrrrrrkkk",
  ".rrroorrrrrrrr",
  ".rrooorrrrrrrr",
  ".rrrrrrrrrrrrr",
  ".rrrrrrbbbbbbb",
  ".RrrrrrbgbggbR",
  ".RrrrrrrYyyyyy",
  "..RrrrrrrYyYyY",
  "..RRrrrrrYyyyy",
  "...RRrrrrrYYYY",
  "...RRRRrrrrrrr",
  "....kRR.RRRRRR",
  "...rr.rr.rrrRR",
  "..rrR.rrR.rrR.",
  "..rR..rR..rR..",
  ".rrR..rrR.rR..",
  ".kRR..kRR.kRR.",
  "..............",
];

// Same sprite, claws shut: rows 5-9 change.
const HALF_B = HALF_A.map((row, i) => {
  if (i === 5) return "...tttt..rrrrr";
  if (i === 6) return ".tcccccct.rrrr";
  return row;
});

function mirror(rows: string[]): string[] {
  return rows.map((r) => r + [...r].reverse().join(""));
}

const FRAMES = [mirror(HALF_A), mirror(HALF_B)];
export const CRAB_W = FRAMES[0][0].length;
export const CRAB_H = FRAMES[0].length;

/** Paint the Crab-man standing with his feet at (x, feetY); `s` is the size of one sprite pixel. */
export function drawCrabMan(c: G, x: number, feetY: number, s: number, t: number): void {
  const rows = FRAMES[Math.floor(t * 3) % 4 === 3 ? 1 : 0];
  const dy = Math.round(Math.abs(Math.sin(t * 3)) * 1.5) * s;
  const sway = Math.round(Math.sin(t * 1.5) * s);
  const ox = Math.round(x - (CRAB_W * s) / 2 + sway);
  const oy = Math.round(feetY - CRAB_H * s + 2 * s - dy);
  const paint = (px: number, py: number, only?: string) => {
    for (let r = 0; r < CRAB_H; r++) {
      for (let k = 0; k < CRAB_W; k++) {
        const ch = rows[r][k];
        if (ch === ".") continue;
        c.fillStyle = only ?? PAL[ch] ?? "#d8402a";
        c.fillRect(ox + k * s + px, oy + r * s + py, s, s);
      }
    }
  };
  for (const [px, py] of [[-2, 0], [2, 0], [0, -2], [0, 2]] as [number, number][]) paint(px, py, "#15161c");
  paint(0, 0);
}
