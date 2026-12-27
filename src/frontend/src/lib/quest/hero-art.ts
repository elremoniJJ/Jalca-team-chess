/**
 * The player, as a small pixel person: hair, a face, a blue tunic with a belt, hands, trousers and boots, with
 * a dark outline so he stands out from any backdrop. One drawing for every Quest scene that shows him on a canvas
 * (the old one was a white block with a head on it).
 */

type G = CanvasRenderingContext2D;
export type HeroSpritePose = "stand" | "walk" | "cheer" | "slump" | "kneel";

const PAL: Record<string, string> = {
  h: "#4a2e18", // hair
  s: "#f1c9a0", // skin
  e: "#1a1a22", // eyes
  m: "#9a4a3a", // mouth
  b: "#2b6cc4", // tunic
  B: "#4a8ae0", // tunic light
  D: "#1f4f94", // tunic hem
  t: "#5a3a20", // belt
  g: "#e3b341", // buckle
  l: "#3a3040", // trousers
  o: "#6a4424", // boots
};

const STAND = [
  "....hhhhhh....",
  "...hhhhhhhh...",
  "...hhssssshh..",
  "...hsesssesh..",
  "...hsssssssh..",
  "....ssmmmss...",
  ".....ssss.....",
  "..bbbbbbbbbb..",
  ".bbBBBBBBBBbb.",
  ".bbbbbbbbbbbb.",
  ".bbbbbbbbbbbb.",
  ".bbttttgtttbb.",
  ".ssbbbbbbbbss.",
  "...DDDDDDDD...",
  "....lll.lll...",
  "....lll.lll...",
  "....lll.lll...",
  "...ooo..ooo...",
  "...oooo.oooo..",
];

/** The mid-stride frame: legs together, one boot forward. */
const WALK = STAND.slice(0, 14).concat([
  ".....llllll...",
  ".....llllll...",
  ".....llllll...",
  "....oooooo....",
  "....ooooooo...",
]);

/** Arms thrown up: sleeves rise from the shoulders on both sides, with a hand at the top of each. */
const CHEER = [
  "....hhhhhh....",
  "ss.hhhhhhhh.ss",
  "ss.hhssssshhss",
  "bb.hsesssesh" + "bb",
  "bb.hsssssssh" + "bb",
  "bb..ssmmmss.bb",
  "bbb..ssss..bbb",
  "bbbbbbbbbbbbbb",
  "..bBBBBBBBBb..",
  "..bbbbbbbbbb..",
  "..bbbbbbbbbb..",
  "..bttttgtttb..",
  "..bbbbbbbbbb..",
  ...STAND.slice(13),
];

function paint(c: G, rows: string[], ox: number, oy: number, s: number, dx: number, dy: number, only?: string) {
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      const ch = rows[y][x];
      if (ch === ".") continue;
      c.fillStyle = only ?? PAL[ch];
      c.fillRect(ox + x * s + dx, oy + y * s + dy, s, s);
    }
  }
}

/** Draw him with his feet at (x, feet); `s` is the size of one sprite pixel; `t` is the frame counter. */
export function drawHeroSprite(c: G, x: number, feet: number, s: number, pose: HeroSpritePose, t: number): void {
  let rows = STAND;
  let dy = 0;
  if (pose === "stand") dy = Math.floor(t / 5) % 2 ? 0 : -Math.max(1, Math.round(s / 4));
  if (pose === "walk") {
    rows = Math.floor(t / 3) % 2 ? WALK : STAND;
    dy = Math.floor(t / 3) % 2 ? 0 : -Math.round(s / 2);
  }
  if (pose === "cheer") {
    rows = CHEER;
    dy = -Math.round(Math.abs(Math.sin(t / 2)) * 2.4 * s);
  }
  if (pose === "slump") {
    // Head hung forward and down, shoulders sagging.
    rows = STAND.map((r, y) => (y <= 6 ? "." + r.slice(0, 13) : r));
    dy = s;
  }
  if (pose === "kneel") {
    // Down on one knee: the legs fold away behind the tunic.
    rows = STAND.slice(0, 14).concat(["....llllll...", "....llllll...", "...oooooooo..."]);
    dy = s * 2;
  }
  const w = 14 * s;
  const h = rows.length * s;
  c.save();
  c.translate(x, feet + dy);
  // The shadow on the ground.
  c.fillStyle = "rgba(0,0,0,.3)";
  c.fillRect(-w / 2, -s - dy, w, s);
  const ox = -w / 2;
  const oy = -h;
  const o = Math.max(1, Math.round(s / 3));
  for (const [ax, ay] of [[-o, 0], [o, 0], [0, -o], [0, o]] as [number, number][]) paint(c, rows, ox, oy, s, ax, ay, "#15161c");
  paint(c, rows, ox, oy, s, 0, 0);
  c.restore();
}
