import type { ItemId } from "./inventory";

/** Pixel pictures of the things in the bag: 12 x 12, one letter per pixel. */
const PAL: Record<string, string> = {
  c: "#b48a4c", D: "#6e4f26", G: "#9aa0a8", g: "#6b7078", s: "#3b3f46", h: "#8d939c", H: "#c5cad2", b: "#8a5a2b", B: "#5c3a1a",
  y: "#ffd24a", o: "#ff8a2a", O: "#fff2a0", p: "#a63d7e", P: "#ff9fcf", k: "#3a1030", m: "#c2185b", w: "#d9c9a3", r: "#c0392b", W: "#efe6cf", K: "#2a1020", Y: "#c9962a",
};

const ART: Record<ItemId, string[]> = {
  rope: [
    "............",
    "...cccccc...",
    "..cDDDDDDc..",
    ".cDccccccDc.",
    ".cDc....cDc.",
    ".cDc....cDc.",
    ".cDccccccDc.",
    "..cDDDDDDc..",
    "...ccccDc...",
    "......Dc....",
    ".....Dc.....",
    "............",
  ],
  spikes: [
    "............",
    ".HH..HH..HH.",
    ".GG..GG..GG.",
    ".gg..gg..gg.",
    ".gg..gg..gg.",
    ".gg..gg..gg.",
    ".gg..gg..gg.",
    ".gg..gg..gg.",
    "..g...g...g.",
    "..s...s...s.",
    "............",
    "............",
  ],
  hammer: [
    "............",
    ".hhhhhhhh...",
    ".hHHHHHHhh..",
    ".hHHHHHHhh..",
    ".hhhhhhhh...",
    "....bb......",
    "....bb......",
    "....bb......",
    "....bb......",
    "....bb......",
    "....BB......",
    "............",
  ],
  torch: [
    ".....y......",
    "....yoy.....",
    "...yoOoy....",
    "...yoOoy....",
    "....yoy.....",
    ".....b......",
    ".....b......",
    ".....b......",
    ".....b......",
    ".....b......",
    ".....B......",
    "............",
  ],
  doxa: [
    "............",
    "..WWWWWWWW..",
    "..WwwwwwwW..",
    "..WwkkkkwW..",
    "..WwwwwwwW..",
    "..WwkkkkkW..",
    "..WwwwwwwW..",
    "..WwkkkwwW..",
    "..WwwwwwwW..",
    "..WWWWWWWW..",
    "............",
    "............",
  ],
  lantern: [
    "....bbbb....",
    "...b....b...",
    "....GGGG....",
    "...GyyyyG...",
    "...GyOOyG...",
    "...GyOOyG...",
    "...GyoOyG...",
    "...GyyyyG...",
    "....GGGG....",
    "....gggg....",
    "............",
    "............",
  ],
  waifu: [
    "............",
    ".pppppppppp.",
    "pPPPPPPPPPPp",
    "pPPPPPPPPPPp",
    "pPPkPPPPkPPp",
    "pPPPPPPPPPPp",
    "pPPPPmmPPPPp",
    "pPPPPPPPPPPp",
    "pPPPPPPPPPPp",
    ".pppppppppp.",
    "............",
    "............",
  ],
  horn: [
    "............",
    "............",
    "...........b",
    "...........w",
    "..yy......Ww",
    ".yKKY.....Ww",
    ".yKKWWW.WWw.",
    "..YwWWWWWww.",
    "...wwwwwww..",
    "....wwww....",
    "............",
    "............",
  ],
  club: [
    ".......bbb..",
    "......bbbbb.",
    "......bbBbb.",
    ".....yyyyyy.",
    ".....bbbbB..",
    "....bbB.....",
    "...bbB......",
    "..bbB.......",
    ".bbB........",
    ".BB.........",
    "............",
    "............",
  ],
  bike: [
    "............",
    "............",
    "............",
    "....bbb.kkk.",
    ".....G...G..",
    "....GGG..G..",
    ".sssG.GGsGss",
    "ss.GssGsGG.s",
    "s.GGGGGGGG..",
    "s....s.s....",
    "ss..ss.ss..s",
    ".ssss...ssss",
  ],
  chair: [
    "..c......c..",
    "..bccccccb..",
    "..bbbbbbbb..",
    "..b.B..B.b..",
    "..b.B..B.b..",
    "..bbbbbbbb..",
    ".cccccccccc.",
    ".bbbbbbbbbb.",
    ".BBBBBBBBBB.",
    "..b......b..",
    "..b.BBBB.b..",
    ".bb......bb.",
  ],
};

/** Draws the item with its top left corner at (x, y), each picture pixel px canvas pixels wide. */
export function drawItem(g: CanvasRenderingContext2D, id: ItemId, x: number, y: number, px = 1) {
  const rows = ART[id];
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      const col = PAL[rows[r][c]];
      if (!col) continue;
      g.fillStyle = col;
      g.fillRect(x + c * px, y + r * px, px, px);
    }
  }
}

/** An item lying on the ground, standing on the tile (r, c) of 16 px: a shadow, the thing, and a little sparkle. */
export function drawGroundItem(g: CanvasRenderingContext2D, id: ItemId, r: number, c: number, t: number) {
  const cx = c * 16 + 8;
  const base = r * 16 + 14;
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fillRect(cx - 5, base - 1, 10, 2);
  drawItem(g, id, cx - 6, base - 12, 1);
  const s = Math.floor(t * 2 + r + c) % 2;
  g.fillStyle = "rgba(255,240,160,0.9)";
  g.fillRect(cx + 5, base - 13 - s, 1, 1);
  g.fillRect(cx - 7, base - 8 + s, 1, 1);
}
