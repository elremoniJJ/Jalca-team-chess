import type { SpriteDef } from "../sprites";

/**
 * The leprechaun of the forest (Level 2): a 14 x 16 pixel figure with a green
 * hat and gold buckle, a red beard, a green coat and a bag of gold coins.
 */
export const LEPRECHAUN: SpriteDef = {
  name: "Leprechaun",
  pal: {
    h: "#1d6a2a", // hat, dark
    H: "#34a043", // hat, light
    b: "#171717", // hat band and boots
    u: "#f4c430", // gold buckle and coins
    U: "#b98a14", // gold shade
    s: "#f3c9a1", // skin
    S: "#d49f78", // skin shade
    r: "#e4691b", // beard
    R: "#a8430f", // beard shade
    e: "#1a1a1a", // eyes
    g: "#2e8b3a", // coat
    G: "#1b5e25", // coat shade
    w: "#f4f4f0", // cuffs and collar
    t: "#5b3a1e", // belt and boots
    k: "#6b4a2a", // coin bag
  },
  rows: [
    "....hhhhhh....",
    "...hHHHHHHh...",
    "...hHHHHHHh...",
    "...bbuuuubb...",
    "..hhhhhhhhhh..",
    "...rssssssr...",
    "..rrsessesrr..",
    "..rRsssssSRr..",
    "...rrsrrsrr...",
    "...wrrrrrrw...",
    "..ggwrRRrwgg..",
    ".swgggttgggws.",
    ".sGggguugggGs.",
    "..GgggggggGkk.",
    "..bb.gggg.bkuk",
    ".bbb.b..b.bbkk",
  ],
};

/** Draw the leprechaun as a small portrait (for the talk panel). */
export function drawLeprechaunPortrait(ctx: CanvasRenderingContext2D): void {
  ctx.clearRect(0, 0, 16, 16);
  ctx.imageSmoothingEnabled = false;
  const rows = LEPRECHAUN.rows;
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      const ch = rows[y][x];
      if (ch === ".") continue;
      ctx.fillStyle = LEPRECHAUN.pal[ch] ?? "#888";
      ctx.fillRect(x + 1, y, 1, 1);
    }
  }
}
