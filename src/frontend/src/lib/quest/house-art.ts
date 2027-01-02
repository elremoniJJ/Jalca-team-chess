import { type HouseDef, type HouseTheme, houseTheme } from "./houses";
import type { Glow, TimeOfDay } from "./tod";

/** The room is 256 x 256 logical pixels; every piece is drawn at that size with outlines, shading and highlights. */
export const ROOM = 256;
export const ROOM_WALL = 80;
export const DOOR_X0 = 112;
export const DOOR_X1 = 144;

type C = CanvasRenderingContext2D;
const INK = "#0b0b10";

const r = (c: C, x: number, y: number, w: number, h: number, col: string) => {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), w, h);
};
/** A solid piece with a dark outline all round it. */
const solid = (c: C, x: number, y: number, w: number, h: number, col: string, hi?: string, lo?: string) => {
  r(c, x - 1, y - 1, w + 2, h + 2, INK);
  r(c, x, y, w, h, col);
  if (hi) r(c, x, y, w, 1, hi);
  if (lo) r(c, x, y + h - 1, w, 1, lo);
};
const hash = (x: number, y: number, s = 0): number => {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
const shadow = (c: C, x: number, y: number, w: number, h: number, a = 0.28) => r(c, x, y, w, h, `rgba(0,0,0,${a})`);

// ---------------------------------------------------------------- walls and floor

function villageWall(c: C): void {
  r(c, 0, 0, ROOM, ROOM_WALL, "#dccaa6");
  for (let y = 0; y < ROOM_WALL; y += 2) for (let x = 0; x < ROOM; x += 2) if (hash(x, y) > 0.82) r(c, x, y, 2, 2, hash(x, y, 1) > 0.5 ? "#e6d6b4" : "#cdb994");
  // Timber framing: posts, a rail and the crown beam.
  for (const x of [0, 126, 250]) {
    r(c, x, 0, 6, ROOM_WALL, "#5a3a1c");
    r(c, x, 0, 1, ROOM_WALL, "#7a5228");
    r(c, x + 5, 0, 1, ROOM_WALL, "#3a2410");
  }
  r(c, 0, 0, ROOM, 7, "#5a3a1c");
  r(c, 0, 0, ROOM, 1, "#8a6236");
  r(c, 0, 6, ROOM, 1, "#3a2410");
  // Wainscot: boards on the lower wall.
  r(c, 0, 56, ROOM, 24, "#7a5430");
  for (let x = 0; x < ROOM; x += 8) {
    r(c, x, 58, 1, 22, "#5e3f22");
    r(c, x + 1, 58, 1, 22, "#8c6438");
  }
  r(c, 0, 54, ROOM, 4, "#4a2e16");
  r(c, 0, 54, ROOM, 1, "#8a6236");
  r(c, 0, 75, ROOM, 5, "#3a2410");
  r(c, 0, 75, ROOM, 1, "#5a3a1c");
}

function forestWall(c: C): void {
  for (let y = 0; y < ROOM_WALL; y += 10) {
    r(c, 0, y, ROOM, 10, "#6b4423");
    r(c, 0, y, ROOM, 2, "#8a5e30");
    r(c, 0, y + 2, ROOM, 1, "#9a6e3c");
    r(c, 0, y + 7, ROOM, 2, "#4a2e16");
    r(c, 0, y + 9, ROOM, 1, "#2e1c0c");
    for (let x = ((y / 10) % 2) * 17; x < ROOM; x += 34) {
      r(c, x, y + 3, 9, 1, "#5a3818");
      r(c, x + 3, y + 5, 6, 1, "#7a5228");
    }
    // Moss in the chinks, and the knots.
    for (let x = 0; x < ROOM; x += 5) if (hash(x, y, 3) > 0.9) r(c, x, y + 8, 5, 2, "#4a7a3a");
    for (let x = 0; x < ROOM; x += 11) if (hash(x, y, 5) > 0.93) {
      r(c, x, y + 3, 4, 4, "#3a2410");
      r(c, x + 1, y + 4, 2, 2, "#5a3a1c");
    }
  }
  // Log ends at the corners.
  for (const x of [0, 248]) for (let y = 0; y < ROOM_WALL; y += 10) {
    r(c, x, y, 8, 10, "#4a2e16");
    r(c, x + 1, y + 1, 6, 8, "#b08a50");
    r(c, x + 3, y + 3, 2, 4, "#8a6432");
  }
  // Roof beam.
  r(c, 0, 0, ROOM, 6, "#3a2410");
  r(c, 0, 5, ROOM, 1, "#1c1208");
  r(c, 0, 0, ROOM, 1, "#5a3a1c");
  // A plank skirting along the floor line.
  r(c, 0, 74, ROOM, 6, "#3a2410");
  r(c, 0, 74, ROOM, 1, "#5a3a1c");
}

function floor(c: C, forest: boolean): void {
  if (themedFloor(c)) {
    floorShade(c);
    return;
  }
  const base = forest ? ["#5e3c1e", "#68441f", "#56361a", "#63401f"] : ["#8e6c3a", "#9a7640", "#846434", "#927038"];
  const line = forest ? "#3e2612" : "#6a4e26";
  for (let y = ROOM_WALL, row = 0; y < ROOM; y += 14, row++) {
    for (let x = -((row % 3) * 22); x < ROOM; x += 66) {
      const w = 66;
      r(c, x, y, w, 14, base[Math.floor(hash(x, y, 9) * 4)]);
      r(c, x, y, w, 1, forest ? "#74502a" : "#a88448");
      r(c, x, y + 13, w, 1, line);
      r(c, x, y, 1, 14, line);
      // Grain and a nail at each end.
      for (let g = 0; g < 3; g++) r(c, x + 6 + Math.floor(hash(x, y, g) * 46), y + 3 + g * 3, 8 + Math.floor(hash(y, x, g) * 14), 1, forest ? "#4e3016" : "#7c5c2e");
      r(c, x + 3, y + 6, 1, 1, "#2a1c0c");
      r(c, x + w - 4, y + 6, 1, 1, "#2a1c0c");
    }
  }
  // Shade beside the walls.
  r(c, 0, ROOM_WALL, ROOM, 5, "rgba(0,0,0,.28)");
  r(c, 0, ROOM_WALL + 5, ROOM, 3, "rgba(0,0,0,.12)");
  r(c, 0, ROOM_WALL, 5, ROOM - ROOM_WALL, "rgba(0,0,0,.2)");
  r(c, ROOM - 5, ROOM_WALL, 5, ROOM - ROOM_WALL, "rgba(0,0,0,.2)");
}

function frontWall(c: C, forest: boolean): void {
  const col = themeNow === "delta" ? "#3a2a1c" : themeNow === "cave" ? "#4a443e" : themeNow === "palace" ? "#c9a02a" : themeNow === "cell" ? "#3a3744" : forest ? "#3a2410" : "#4a3018";
  r(c, 0, 246, DOOR_X0 - 4, 10, col);
  r(c, DOOR_X1 + 4, 246, ROOM - DOOR_X1 - 4, 10, col);
  r(c, 0, 246, DOOR_X0 - 4, 1, "#6a4a28");
  r(c, DOOR_X1 + 4, 246, ROOM - DOOR_X1 - 4, 1, "#6a4a28");
  // The doorway: daylight and grass outside, a frame and a step.
  if (themeNow === "village" || themeNow === "forest") {
    r(c, DOOR_X0, 246, DOOR_X1 - DOOR_X0, 10, VIEW[todNow].door);
    r(c, DOOR_X0 + 3, 250, 6, 2, VIEW[todNow].doorDk);
    r(c, DOOR_X1 - 10, 252, 6, 2, VIEW[todNow].doorDk);
  } else themedDoorway(c);
  r(c, DOOR_X0 - 4, 240, 4, 16, "#5a3a1c");
  r(c, DOOR_X1, 240, 4, 16, "#5a3a1c");
  r(c, DOOR_X0 - 4, 238, DOOR_X1 - DOOR_X0 + 8, 4, "#6b4423");
  r(c, DOOR_X0 - 4, 238, DOOR_X1 - DOOR_X0 + 8, 1, "#8a6236");
  r(c, DOOR_X0 + 2, 236, 28, 3, "#c79a44");
  // The doormat.
  solid(c, DOOR_X0 + 3, 228, 26, 9, "#a04a3a", "#c06a52", "#7a3426");
  for (let x = DOOR_X0 + 6; x < DOOR_X0 + 28; x += 4) r(c, x, 231, 2, 1, "#e0b63a");
}

// ---------------------------------------------------------------- the other homes of Stage 1

/** A boat house: weathered planks, ship's ribs and a beam. */
function deltaWall(c: C): void {
  for (let y = 0; y < ROOM_WALL; y += 8) {
    r(c, 0, y, ROOM, 8, (y / 8) % 2 ? "#587a82" : "#68888f");
    r(c, 0, y, ROOM, 1, "#7aa0a8");
    r(c, 0, y + 7, ROOM, 1, "#3e5a60");
    for (let x = 6; x < ROOM; x += 24) r(c, x + ((y / 8) % 2) * 12, y + 3, 1, 1, "#2a3e44");
  }
  for (const x of [0, 126, 250]) {
    r(c, x, 0, 6, ROOM_WALL, "#4a3522");
    r(c, x, 0, 1, ROOM_WALL, "#6a4e34");
    r(c, x + 5, 0, 1, ROOM_WALL, "#2a1c10");
  }
  r(c, 0, 0, ROOM, 7, "#3a2a1c");
  r(c, 0, 0, ROOM, 1, "#6a4e34");
  r(c, 0, 54, ROOM, 3, "#3a2a1c");
  r(c, 0, 57, ROOM, 23, "#3a4e54");
  for (let x = 0; x < ROOM; x += 10) r(c, x, 57, 1, 23, "#2a3a40");
  r(c, 0, 75, ROOM, 5, "#2a1c10");
}

/** A cave home: rough rock, with stalactites along the roof. */
function caveWall(c: C): void {
  r(c, 0, 0, ROOM, ROOM_WALL, "#6a635c");
  for (let y = 0; y < ROOM_WALL; y += 8) for (let x = (y / 8) % 2 ? -5 : 0; x < ROOM; x += 10) {
    const k = hash(x, y, 4);
    r(c, x, y, 10, 8, k > 0.66 ? "#756d65" : k > 0.33 ? "#645d56" : "#6e675f");
    r(c, x, y, 10, 1, "#7f776f");
    r(c, x, y + 7, 10, 1, "#4a443e");
    r(c, x + 9, y, 1, 8, "#4a443e");
  }
  for (let x = 0; x < ROOM; x += 9) {
    const h = 6 + Math.floor(hash(x, 1, 6) * 12);
    for (let i = 0; i < h; i += 2) r(c, x + Math.floor(i / 4), i, Math.max(1, 8 - i), 2, "#4a443e");
    r(c, x, 0, 8, 3, "#3a342e");
  }
  r(c, 0, 72, ROOM, 8, "#3a342e");
  r(c, 0, 72, ROOM, 1, "#5a534c");
}

/** A lush house in a marble palace: veined marble, gold trim and pilasters. */
function palaceWall(c: C): void {
  r(c, 0, 0, ROOM, ROOM_WALL, "#efe8d6");
  for (let x = 2; x < ROOM; x += 6) if (hash(x, 3) > 0.5) r(c, x, 8 + Math.floor(hash(x, 5) * 40), 1, 6 + Math.floor(hash(x, 7) * 16), "#d8cfb8");
  r(c, 0, 0, ROOM, 7, "#e0b63a");
  r(c, 0, 0, ROOM, 1, "#fff3b8");
  r(c, 0, 6, ROOM, 1, "#a88420");
  for (const x of [0, 118, 244]) {
    r(c, x, 6, 12, ROOM_WALL - 6, "#fbf9f2");
    r(c, x + 9, 6, 3, ROOM_WALL - 6, "#d8cfb8");
    r(c, x - 1, 6, 14, 4, "#e0b63a");
    r(c, x - 1, 66, 14, 4, "#e0b63a");
  }
  r(c, 0, 56, ROOM, 24, "#cdbd8e");
  for (let x = 16; x < ROOM - 12; x += 44) {
    r(c, x, 59, 36, 17, "#e0d2a4");
    r(c, x, 59, 36, 1, "#e0b63a");
    r(c, x, 75, 36, 1, "#a88420");
  }
  r(c, 0, 54, ROOM, 3, "#e0b63a");
  r(c, 0, 75, ROOM, 5, "#8a6a28");
}

/** A cell that is somebody's home: damp stone bricks, moss and an iron ring. */
function cellWall(c: C): void {
  for (let y = 0; y < ROOM_WALL; y += 8) for (let x = (y / 8) % 2 ? -8 : 0; x < ROOM; x += 16) {
    const k = hash(x, y, 2);
    r(c, x, y, 16, 8, k > 0.6 ? "#625f70" : k > 0.3 ? "#5b5866" : "#54515f");
    r(c, x, y, 16, 1, "#74718a");
    r(c, x, y + 7, 16, 1, "#34313f");
    r(c, x + 15, y, 1, 8, "#34313f");
  }
  for (const [mx, my, mw] of [[30, 48, 22], [150, 60, 30], [220, 40, 18]] as [number, number, number][]) {
    r(c, mx, my, mw, 3, "#4a6a3a");
    r(c, mx + 3, my + 3, mw - 8, 2, "#3a5a2e");
  }
  r(c, 88, 10, 3, 40, "rgba(40,60,90,.35)");
  r(c, 0, 0, ROOM, 7, "#26222f");
  r(c, 0, 70, ROOM, 10, "#3a3744");
  r(c, 0, 70, ROOM, 1, "#5a5668");
}

/** Floors of the other homes. Returns false for the plain plank floors. */
function themedFloor(c: C): boolean {
  if (themeNow === "delta") {
    const base = ["#6a4e34", "#735638", "#5e4530", "#684c32"];
    for (let y = ROOM_WALL, row = 0; y < ROOM; y += 14, row++) {
      for (let x = -((row % 3) * 22); x < ROOM; x += 66) {
        r(c, x, y, 66, 12, base[Math.floor(hash(x, y, 9) * 4)]);
        r(c, x, y, 66, 1, "#8a6a48");
        r(c, x, y + 12, 66, 2, "#2c86c2");
        r(c, x, y + 13, 66, 1, "#1a5a8a");
        r(c, x, y, 1, 14, "#2a1c10");
        for (let g = 0; g < 2; g++) r(c, x + 6 + Math.floor(hash(x, y, g) * 46), y + 4 + g * 3, 8 + Math.floor(hash(y, x, g) * 14), 1, "#4e3824");
        r(c, x + 3, y + 5, 1, 1, "#1a1008");
      }
    }
    return true;
  }
  if (themeNow === "cave") {
    for (let y = ROOM_WALL, row = 0; y < ROOM; y += 14, row++) {
      for (let x = -((row % 2) * 17); x < ROOM; x += 34) {
        const k = hash(x, y, 3);
        r(c, x, y, 34, 14, k > 0.6 ? "#666058" : k > 0.3 ? "#5d5650" : "#544e48");
        r(c, x, y, 34, 1, "#756e66");
        r(c, x, y + 13, 34, 1, "#3a342e");
        r(c, x + 33, y, 1, 14, "#3a342e");
        if (hash(x, y, 8) > 0.7) r(c, x + 8, y + 5, 10, 1, "#3a342e");
      }
    }
    return true;
  }
  if (themeNow === "palace") {
    for (let y = ROOM_WALL; y < ROOM; y += 16) for (let x = 0; x < ROOM; x += 16) {
      const light = ((x + y) / 16) % 2 === 0;
      r(c, x, y, 16, 16, light ? "#f2eee3" : "#3a3a44");
      r(c, x, y, 16, 1, light ? "#ffffff" : "#54545e");
      r(c, x, y + 15, 16, 1, light ? "#cdc6b0" : "#26262e");
      if (light && hash(x, y, 2) > 0.7) r(c, x + 4, y + 5, 7, 1, "#d8d0bc");
    }
    return true;
  }
  if (themeNow === "cell") {
    for (let y = ROOM_WALL, row = 0; y < ROOM; y += 14, row++) {
      for (let x = -((row % 2) * 20); x < ROOM; x += 40) {
        const k = hash(x, y, 5);
        r(c, x, y, 40, 14, k > 0.6 ? "#555262" : k > 0.3 ? "#4e4b58" : "#47444f");
        r(c, x, y, 40, 1, "#625f70");
        r(c, x, y + 13, 40, 1, "#2c2838");
        r(c, x + 39, y, 1, 14, "#2c2838");
      }
    }
    for (let i = 0; i < 14; i++) r(c, 20 + Math.floor(hash(i, 2) * 200), ROOM_WALL + 12 + Math.floor(hash(i, 3) * 140), 6 + Math.floor(hash(i, 4) * 6), 1, "#c8a84a");
    return true;
  }
  return false;
}

function floorShade(c: C): void {
  r(c, 0, ROOM_WALL, ROOM, 5, "rgba(0,0,0,.28)");
  r(c, 0, ROOM_WALL + 5, ROOM, 3, "rgba(0,0,0,.12)");
  r(c, 0, ROOM_WALL, 5, ROOM - ROOM_WALL, "rgba(0,0,0,.2)");
  r(c, ROOM - 5, ROOM_WALL, 5, ROOM - ROOM_WALL, "rgba(0,0,0,.2)");
}

/** What hangs on the walls of the other homes. */
function themedHangings(c: C): void {
  if (themeNow === "delta") {
    // A fishing net, a lifebuoy, a lantern and fish drying on a line.
    for (let i = 0; i < 6; i++) r(c, 18 + i * 7, 14, 1, 30, "#c8b890");
    for (let j = 0; j < 5; j++) r(c, 18, 14 + j * 7, 36, 1, "#c8b890");
    r(c, 16, 12, 40, 2, "#4a3522");
    solid(c, 76, 20, 22, 22, "#f4f0e4");
    r(c, 82, 26, 10, 10, "#5a7f86");
    for (const [bx, by] of [[76, 30], [92, 30], [84, 20], [84, 36]] as [number, number][]) r(c, bx, by, 6, 6, "#c0392b");
    r(c, 120, 12, 1, 10, "#3a2a1c");
    solid(c, 116, 22, 9, 12, "#3a2a1c");
    r(c, 118, 24, 5, 8, "#ffd870");
    for (const fx of [140, 152, 164]) {
      r(c, fx, 14, 1, 4, "#3a2a1c");
      r(c, fx - 2, 18, 5, 10, "#9aa8b0");
      r(c, fx - 3, 26, 7, 3, "#7a8890");
    }
    r(c, 136, 14, 36, 1, "#3a2a1c");
  } else if (themeNow === "cave") {
    // Antlers, a skull, furs and a glowing crystal.
    for (const ax of [20, 42]) {
      r(c, ax, 18, 2, 14, "#e8dcb4");
      r(c, ax - 4, 18, 4, 2, "#e8dcb4");
      r(c, ax + 2, 22, 4, 2, "#e8dcb4");
    }
    solid(c, 24, 30, 14, 10, "#e8dcb4");
    r(c, 27, 33, 3, 3, INK);
    r(c, 33, 33, 3, 3, INK);
    solid(c, 62, 14, 30, 36, "#8a5a32", "#b0804c");
    r(c, 68, 20, 18, 24, "#74482a");
    for (const [kx, ky, kc] of [[106, 38, "#8ad8f0"], [114, 30, "#b8a0f0"], [122, 40, "#8ad8f0"]] as [number, number, string][]) {
      r(c, kx, ky, 5, 14, kc);
      r(c, kx + 1, ky - 4, 3, 5, "#fff");
    }
    r(c, 150, 10, 2, 8, "#3a2410");
    solid(c, 146, 18, 10, 6, "#7a5228");
    r(c, 148, 12, 6, 6, "#ff9a3c");
    r(c, 150, 9, 2, 4, "#ffe27a");
  } else if (themeNow === "palace") {
    // Tapestries, a gilded mirror and a chandelier.
    for (const tx of [14, 206]) {
      solid(c, tx, 12, 34, 42, "#7a2a5a", "#e0b63a");
      r(c, tx + 5, 18, 24, 30, "#a04a7a");
      r(c, tx + 13, 24, 8, 18, "#e0b63a");
      r(c, tx + 15, 20, 4, 4, "#e0b63a");
    }
    solid(c, 62, 16, 26, 34, "#e0b63a");
    r(c, 65, 19, 20, 28, "#bfe0ee");
    r(c, 68, 22, 3, 12, "#fff");
    r(c, 124, 0, 2, 10, "#a88420");
    for (let i = -2; i <= 2; i++) {
      r(c, 121 + i * 7, 10 + Math.abs(i), 5, 3, "#e0b63a");
      r(c, 123 + i * 7, 5 + Math.abs(i), 1, 5, "#ffe27a");
    }
  } else if (themeNow === "cell") {
    // A chain and shackles, tally marks, a little picture somebody drew, a flower in a tin cup.
    for (let i = 0; i < 6; i++) r(c, 20, 12 + i * 6, 3, 4, "#8d8aa0");
    solid(c, 14, 48, 16, 5, "#5a5668", "#8d8aa0");
    for (let i = 0; i < 4; i++) r(c, 54 + i * 5, 20, 1, 12, "#c8c4d8");
    r(c, 52, 24, 22, 1, "#c8c4d8");
    solid(c, 86, 16, 26, 20, "#e8dcb4");
    r(c, 90, 20, 18, 12, "#8fc0e8");
    r(c, 94, 26, 8, 6, "#78b858");
    r(c, 100, 22, 4, 4, "#f4c430");
    solid(c, 128, 34, 8, 8, "#8d8aa0", "#c8c4d8");
    r(c, 131, 26, 2, 8, "#4f9a4a");
    r(c, 129, 24, 6, 3, "#f08ab0");
  }
}

/** The window of the other homes: what can be seen through it. */
function themedView(c: C, x: number, y: number): void {
  const V = VIEW[todNow];
  if (themeNow === "delta") {
    r(c, x + 1, y + 24, 32, 15, todNow === "night" ? "#17355a" : todNow === "dusk" ? "#3a6a8a" : "#2c86c2");
    r(c, x + 3, y + 28, 8, 1, "rgba(255,255,255,.45)");
    r(c, x + 18, y + 32, 10, 1, "rgba(255,255,255,.35)");
    r(c, x + 22, y + 12, 1, 14, "#4a3522");
    r(c, x + 22, y + 12, 8, 6, todNow === "night" ? "#8a90a8" : "#f4f0e4");
  } else if (themeNow === "cave") {
    r(c, x + 1, y + 24, 32, 15, todNow === "night" ? "#2a3a30" : "#7a7f87");
    for (const [px, pw, ph] of [[2, 14, 16], [14, 16, 22], [24, 9, 12]] as [number, number, number][]) for (let i = 0; i < ph; i++) r(c, x + px + Math.floor(i / 2), y + 26 - i + 2, Math.max(1, pw - i), 1, i > ph - 5 ? "#f3f6fa" : "#8b909b");
  } else if (themeNow === "palace") {
    r(c, x + 1, y + 24, 32, 15, todNow === "night" ? "#1c3a2a" : "#4a9a5a");
    r(c, x + 4, y + 28, 10, 8, "#2f7d3a");
    r(c, x + 20, y + 26, 10, 10, "#2f7d3a");
    r(c, x + 15, y + 22, 4, 16, "#f4f0e4");
  } else if (themeNow === "cell") {
    r(c, x + 1, y + 24, 32, 15, "#3a3744");
    for (let bx = 6; bx < 32; bx += 7) r(c, x + bx, y + 1, 2, 38, "#1a1722");
  }
  void V;
}

/** The doorway view and shade for the homes that are not on grass. */
function themedDoorway(c: C): void {
  const col = themeNow === "delta" ? ["#2c86c2", "#4aa1d8"] : themeNow === "cave" ? ["#8f846a", "#a69a80"] : themeNow === "palace" ? ["#f2eee3", "#d8d0bc"] : ["#3a3547", "#443f55"];
  r(c, DOOR_X0, 246, DOOR_X1 - DOOR_X0, 10, col[0]);
  r(c, DOOR_X0 + 3, 250, 6, 2, col[1]);
  r(c, DOOR_X1 - 10, 252, 6, 2, col[1]);
  if (DARKEN[todNow] > 0 && (themeNow === "delta" || themeNow === "palace")) r(c, DOOR_X0, 246, DOOR_X1 - DOOR_X0, 10, `rgba(0,0,0,${DARKEN[todNow]})`);
}

// ---------------------------------------------------------------- the time of day outside

/** What the windows and the doorway show, and the light that falls through them, at each time of day. */
const VIEW: Record<TimeOfDay, { sky: string; skyF: string; skyTop: string; glow: string; sun: string; ground: string; groundF: string; tree: string; beam: string; door: string; doorDk: string }> = {
  midday: { sky: "#9ccdee", skyF: "#8acfa8", skyTop: "#9ccdee", glow: "#9ccdee", sun: "#fff0a0", ground: "#78b858", groundF: "#4f9a4a", tree: "#2f7d3a", beam: "rgba(255,244,200,.16)", door: "#8ccb66", doorDk: "#6aa03e" },
  dawn: { sky: "#f4b8a0", skyF: "#e8b8a0", skyTop: "#8aa4d8", glow: "#fbd3a0", sun: "#fff0b0", ground: "#6a9a58", groundF: "#447a46", tree: "#2a6a38", beam: "rgba(255,190,170,.15)", door: "#78b068", doorDk: "#5a9048" },
  dusk: { sky: "#e8905a", skyF: "#d88a60", skyTop: "#7a5a9a", glow: "#f0a060", sun: "#ffcf70", ground: "#4f7a40", groundF: "#33603a", tree: "#204a2c", beam: "rgba(255,150,80,.18)", door: "#587a44", doorDk: "#456a38" },
  night: { sky: "#1a2048", skyF: "#18244a", skyTop: "#0e1230", glow: "#1a2048", sun: "#1a2048", ground: "#1e3a2a", groundF: "#162e22", tree: "#0e2818", beam: "rgba(150,170,230,.10)", door: "#1f3a2a", doorDk: "#17301f" },
};
let todNow: TimeOfDay = "midday";
let themeNow: HouseTheme = "village";
const DARKEN: Record<TimeOfDay, number> = { midday: 0, dawn: 0.08, dusk: 0.26, night: 0.5 };

// ---------------------------------------------------------------- the things in a room

function window_(c: C, x: number, y: number, forest: boolean, t: number): void {
  // The frame, the glass with a tree and a cloud, the sill and curtains.
  const V = VIEW[todNow];
  solid(c, x, y, 34, 40, "#8cc3e8");
  r(c, x + 1, y + 1, 32, 38, forest ? V.skyF : V.sky);
  r(c, x + 1, y + 1, 32, 12, V.skyTop);
  if (todNow === "night") {
    for (const [sx, sy] of [[5, 4], [12, 9], [20, 3], [27, 8], [9, 15], [25, 16]] as [number, number][]) r(c, x + sx, y + sy, 1, 1, "#f4f0d0");
    r(c, x + 24, y + 4, 5, 5, "#f0ecc8");
    r(c, x + 26, y + 4, 3, 4, V.skyTop);
  } else if (todNow === "dusk" || todNow === "dawn") {
    r(c, x + 1, y + 18, 32, 6, V.glow);
    r(c, x + 5, y + 16, 8, 8, V.sun);
  } else {
    r(c, x + 8, y + 10, 10, 3, "#f4f9fc");
    r(c, x + 10, y + 8, 7, 2, "#f4f9fc");
  }
  r(c, x + 1, y + 24, 32, 15, forest ? V.groundF : V.ground);
  r(c, x + 22, y + 14, 6, 10, V.tree);
  r(c, x + 24, y + 24, 2, 5, "#5a3b1e");
  r(c, x + 16, y + 1, 2, 38, "#5a3a1c");
  r(c, x + 1, y + 19, 32, 2, "#5a3a1c");
  r(c, x + 3, y + 3, 1, 8, "rgba(255,255,255,.5)");
  solid(c, x - 3, y + 39, 40, 4, "#7a5430", "#a07a44");
  r(c, x + 4, y + 35, 6, 4, "#a33a2c");
  r(c, x + 5, y + 31, 4, 4, "#4f9a4a");
  r(c, x + 6, y + 29, 2, 3, "#e87a9a");
  themedView(c, x, y);
  if (themeNow === "cell") {
    void t;
    return;
  }
  // Curtains.
  r(c, x - 5, y - 3, 44, 3, themeNow === "palace" ? "#a88420" : themeNow === "delta" ? "#3a5a7a" : themeNow === "cave" ? "#4a3a2a" : "#6a2a2a");
  for (const [cx, cw] of [[x - 4, 7], [x + 31, 7]] as [number, number][]) {
    r(c, cx, y - 1, cw, 38, themeNow === "palace" ? "#7a2a5a" : themeNow === "delta" ? "#dcd8c8" : themeNow === "cave" ? "#8a6a4a" : "#a33a3a");
    for (let i = 0; i < cw; i += 2) r(c, cx + i, y - 1, 1, 38, themeNow === "palace" ? "#5a1a44" : themeNow === "delta" ? "#b8b4a4" : themeNow === "cave" ? "#6a4a2a" : "#8a2c2c");
    r(c, cx, y + 20, cw, 2, "#e0b63a");
  }
  void t;
  // Light falling on the floor.
  c.fillStyle = V.beam;
  c.beginPath();
  c.moveTo(x + 2, ROOM_WALL + 4);
  c.lineTo(x + 32, ROOM_WALL + 4);
  c.lineTo(x + 58, ROOM_WALL + 70);
  c.lineTo(x + 20, ROOM_WALL + 70);
  c.closePath();
  c.fill();
}

function bed(c: C, x: number, y: number, forest: boolean): void {
  // A wooden bed seen from the front: headboard at the back, a mattress, a folded blanket, a pillow.
  shadow(c, x - 2, y + 40, 66, 6);
  solid(c, x, y, 62, 12, "#5a3a1c", "#8a6236");
  r(c, x + 2, y + 2, 58, 2, "#7a5228");
  for (const px of [x + 2, x + 54]) solid(c, px, y + 36, 6, 8, "#4a2e16");
  solid(c, x + 2, y + 10, 58, 30, forest ? "#d8c8a0" : "#f0e8d6", "#ffffff", "#c8bca0");
  // Pillows.
  solid(c, x + 6, y + 13, 22, 10, "#fdfbf4", "#ffffff", "#d8d0c0");
  solid(c, x + 34, y + 13, 22, 10, "#fdfbf4", "#ffffff", "#d8d0c0");
  r(c, x + 9, y + 16, 16, 1, "#e6ded0");
  r(c, x + 37, y + 16, 16, 1, "#e6ded0");
  // The blanket, with stripes and a turned-down edge.
  const a = forest ? "#4a6a8a" : "#b23a3a";
  const b = forest ? "#6a8aaa" : "#d24a4a";
  r(c, x + 3, y + 24, 56, 15, a);
  for (let i = 0; i < 56; i += 8) r(c, x + 3 + i, y + 24, 4, 15, b);
  r(c, x + 3, y + 24, 56, 3, forest ? "#e8e0d0" : "#f6efe0");
  r(c, x + 3, y + 26, 56, 1, "rgba(0,0,0,.25)");
  r(c, x + 3, y + 38, 56, 1, "rgba(0,0,0,.3)");
  if (forest) {
    r(c, x + 40, y + 28, 16, 8, "#8a6a4a");
    r(c, x + 42, y + 30, 12, 4, "#a8865e");
  }
}

function table(c: C, x: number, y: number, t: number): void {
  shadow(c, x, y + 26, 60, 5);
  for (const px of [x + 3, x + 49]) solid(c, px, y + 12, 5, 14, "#5a3a1c", "#7a5228");
  solid(c, x, y, 58, 14, "#a26f38", "#c8924c", "#6a4622");
  r(c, x + 1, y + 2, 56, 1, "#8a5c2c");
  // A checked cloth with a loaf, a jug, a bowl and a candle.
  r(c, x + 8, y + 1, 42, 10, "#f2ecdc");
  for (let i = 0; i < 42; i += 6) for (let j = 0; j < 10; j += 4) if (((i / 6) | 0) % 2 === ((j / 4) | 0) % 2) r(c, x + 8 + i, y + 1 + j, 6, 2, "#d23a3a");
  solid(c, x + 12, y - 5, 12, 6, "#c9893a", "#e0a858");
  r(c, x + 15, y - 4, 1, 3, "#a26a26");
  r(c, x + 19, y - 4, 1, 3, "#a26a26");
  solid(c, x + 30, y - 7, 6, 9, "#3a7ab0", "#6aa6d8");
  r(c, x + 36, y - 5, 2, 4, "#3a7ab0");
  solid(c, x + 40, y - 2, 8, 4, "#e8e0d0", "#ffffff", "#b8b0a0");
  r(c, x + 53, y - 4, 2, 5, "#e8dcb4");
  r(c, x + 53, y - 7 - (Math.floor(t / 150) % 2), 2, 3, "#ffcf3a");
  r(c, x + 53, y - 6, 2, 1, "#ff8a2a");
  // Stools.
  for (const sx of [x - 12, x + 62]) {
    solid(c, sx, y + 12, 10, 4, "#7a5228", "#a07a44");
    solid(c, sx + 2, y + 16, 2, 9, "#4a2e16");
    solid(c, sx + 6, y + 16, 2, 9, "#4a2e16");
  }
}

function hearth(c: C, x: number, t: number, forest: boolean): void {
  // A stone fireplace in the back wall with a mantel, logs and a living fire.
  const y = 22;
  solid(c, x - 6, y, 58, 64, themeNow === "cave" ? "#5a544e" : themeNow === "palace" ? "#ebe3d0" : themeNow === "cell" ? "#4e4b58" : forest ? "#6a6a6a" : "#7a7a82");
  for (let row = 0; row < 7; row++) for (let i = 0; i < 6; i++) {
    const sx = x - 5 + i * 10 + (row % 2) * 5;
    if (sx > x + 44) continue;
    const tone = ["#8a8a92", "#7a7a82", "#9a9aa2", "#70707a"][Math.floor(hash(i, row, 2) * 4)];
    r(c, sx, y + 2 + row * 9, Math.min(9, x + 50 - sx), 8, tone);
    r(c, sx, y + 2 + row * 9, Math.min(9, x + 50 - sx), 1, "rgba(255,255,255,.18)");
  }
  solid(c, x + 2, y + 22, 38, 44, "#1c1410");
  r(c, x + 3, y + 23, 36, 8, "#0c0906");
  // Logs and flames.
  solid(c, x + 6, y + 58, 30, 5, "#5a3a1c", "#7a5228");
  solid(c, x + 10, y + 53, 22, 5, "#6a4622", "#8a6236");
  const f = Math.floor(t / 130) % 4;
  r(c, x + 11, y + 41 - f, 20, 12 + f, "#d2551a");
  r(c, x + 14, y + 36 - f, 14, 17 + f, "#f08a2a");
  r(c, x + 17, y + 32 - (f % 2) * 2, 8, 18, "#ffcf3a");
  r(c, x + 19, y + 42, 4, 10, "#fff2a0");
  // The mantel shelf, candlesticks and a clock.
  solid(c, x - 9, y - 3, 64, 6, "#7a5228", "#a07a44", "#4a2e16");
  solid(c, x + 1, y - 13, 4, 10, "#e8dcb4");
  r(c, x + 2, y - 16 - (f % 2), 2, 3, "#ffcf3a");
  solid(c, x + 43, y - 13, 4, 10, "#e8dcb4");
  r(c, x + 44, y - 16 - ((f + 1) % 2), 2, 3, "#ffcf3a");
  solid(c, x + 14, y - 16, 18, 13, "#8a5a2a", "#b98a4e");
  r(c, x + 17, y - 14, 12, 9, "#f2ecdc");
  r(c, x + 23, y - 13, 1, 5, INK);
  r(c, x + 23, y - 9, 4, 1, INK);
  // Warm light on the floor.
  const g = c.createRadialGradient(x + 20, 100, 4, x + 20, 100, 60);
  g.addColorStop(0, "rgba(255,170,70,.28)");
  g.addColorStop(1, "rgba(255,170,70,0)");
  c.fillStyle = g;
  c.fillRect(x - 40, ROOM_WALL, 120, 70);
}

function chest(c: C, x: number, y: number): void {
  shadow(c, x - 1, y + 24, 38, 4);
  solid(c, x, y + 8, 36, 17, "#8a5a2a", "#b98a4e", "#5a3a1c");
  solid(c, x, y, 36, 10, "#9a6a34", "#c8924c");
  for (const px of [x + 3, x + 30]) r(c, px, y, 3, 25, "#3a3a44");
  r(c, x + 16, y + 6, 5, 7, "#e0b63a");
  r(c, x + 18, y + 8, 1, 3, INK);
}

function plant(c: C, x: number, y: number): void {
  solid(c, x, y + 10, 12, 10, "#a2543a", "#c8745a", "#7a3a26");
  r(c, x + 1, y + 12, 10, 1, "#7a3a26");
  for (const [dx, dy, w, h, col] of [[1, 0, 4, 11, "#3f8a4a"], [4, -4, 4, 13, "#4fa05a"], [7, 1, 4, 10, "#3f8a4a"], [-2, 4, 5, 6, "#4fa05a"], [9, 5, 5, 5, "#4fa05a"]] as [number, number, number, number, string][]) {
    r(c, x + dx, y + dy, w, h, col);
    r(c, x + dx, y + dy, 1, h, "#6ac070");
  }
}

function bookshelf(c: C, x: number, y: number): void {
  solid(c, x, y, 70, 64, "#5a3a1c");
  r(c, x + 2, y + 2, 66, 60, "#2e1c0c");
  const cols = ["#a33a2c", "#3a6ab0", "#7a4bb8", "#e0b63a", "#3f8a4a", "#c0562a", "#2a8a8a"];
  for (let row = 0; row < 3; row++) {
    const by = y + 2 + row * 20;
    let bx = x + 3;
    let i = 0;
    while (bx < x + 64) {
      const w = 3 + Math.floor(hash(i, row, 4) * 4);
      const h = 12 + Math.floor(hash(i, row, 6) * 6);
      const col = cols[Math.floor(hash(i, row, 8) * cols.length)];
      r(c, bx, by + 17 - h, w, h, col);
      r(c, bx, by + 17 - h, 1, h, "rgba(255,255,255,.25)");
      r(c, bx + 1, by + 17 - h + 3, w - 2, 1, "#e8d8a0");
      bx += w + 1;
      i++;
      if (hash(i, row, 3) > 0.9) bx += 5;
    }
    r(c, x + 2, by + 17, 66, 3, "#7a5228");
    r(c, x + 2, by + 17, 66, 1, "#a07a44");
  }
}

function cauldron(c: C, x: number, y: number, t: number): void {
  shadow(c, x - 2, y + 30, 46, 6);
  // Fire under it, three legs, the pot, its rim and the bubbling green brew.
  const f = Math.floor(t / 120) % 3;
  r(c, x + 10, y + 26 - f, 6, 7 + f, "#f08a2a");
  r(c, x + 20, y + 25, 6, 8, "#ffcf3a");
  r(c, x + 28, y + 27 - f, 5, 6 + f, "#d2551a");
  for (const lx of [x + 4, x + 20, x + 36]) solid(c, lx, y + 24, 4, 9, "#2a2a32");
  solid(c, x + 1, y + 8, 40, 20, "#2c2c34", "#5a5a66", "#17171c");
  r(c, x + 5, y + 12, 5, 10, "rgba(255,255,255,.12)");
  solid(c, x - 2, y + 4, 46, 7, "#4a4a54", "#7a7a88", "#2a2a32");
  r(c, x + 2, y + 5, 38, 4, "#63c24a");
  r(c, x + 4, y + 5, 34, 1, "#a6e08a");
  const b = Math.floor(t / 260) % 4;
  for (let i = 0; i < 3; i++) {
    const bx = x + 8 + i * 12 + (b + i) % 3 * 2;
    r(c, bx, y + 2 - ((b + i) % 2) * 2, 4, 4, "#a6e08a");
    r(c, bx + 1, y + 3 - ((b + i) % 2) * 2, 2, 2, "#e6ffd0");
  }
  // Steam.
  for (let i = 0; i < 3; i++) {
    const sy = y - 6 - ((t / 60 + i * 9) % 22);
    c.fillStyle = `rgba(210,240,200,${0.35 - ((t / 60 + i * 9) % 22) / 80})`;
    c.fillRect(Math.round(x + 10 + i * 10 + Math.sin(t / 400 + i) * 2), Math.round(sy), 6, 4);
  }
  // A ladle.
  r(c, x + 36, y - 6, 2, 20, "#5a3a1c");
  r(c, x + 34, y + 10, 6, 4, "#9a9aa4");
}

function potions(c: C, x: number, y: number): void {
  // A potion table: a long wooden table with bottles, a skull, a mortar.
  shadow(c, x - 1, y + 28, 54, 5);
  solid(c, x + 2, y + 14, 5, 15, "#4a2e16");
  solid(c, x + 43, y + 14, 5, 15, "#4a2e16");
  solid(c, x, y + 10, 52, 8, "#7a5228", "#a07a44", "#4a2e16");
  const bottle = (bx: number, h: number, col: string, wide: number) => {
    solid(c, bx, y + 10 - h, wide, h, col);
    r(c, bx + 1, y + 10 - h + 1, 1, h - 2, "rgba(255,255,255,.45)");
    solid(c, bx + Math.floor(wide / 2) - 1, y + 10 - h - 4, 3, 4, "#b98a4e");
  };
  bottle(x + 3, 12, "#7a4bb8", 7);
  bottle(x + 13, 16, "#3f9a4a", 6);
  bottle(x + 22, 10, "#d23a3a", 8);
  solid(c, x + 34, y + 3, 7, 7, "#efe6cf", "#ffffff", "#b8b0a0");
  r(c, x + 35, y + 5, 2, 2, INK);
  r(c, x + 38, y + 5, 2, 2, INK);
  solid(c, x + 43, y + 4, 8, 6, "#8a8a94", "#b0b0bc");
}

function broom(c: C, x: number, y: number): void {
  solid(c, x, y, 3, 40, "#7a5228", "#a07a44");
  solid(c, x - 4, y + 34, 11, 10, "#c79a44", "#e8c068", "#8a6a2a");
  for (let i = 0; i < 11; i += 2) r(c, x - 4 + i, y + 38, 1, 6, "#8a6a2a");
  r(c, x - 4, y + 34, 11, 2, "#5a3a1c");
}

function rug(c: C, x: number, y: number, w: number, h: number, a: string, b: string, trim: string, motif: "star" | "clover" | "stripes"): void {
  solid(c, x, y, w, h, a);
  r(c, x + 2, y + 2, w - 4, h - 4, b);
  r(c, x + 2, y + 2, w - 4, 1, trim);
  r(c, x + 2, y + h - 3, w - 4, 1, trim);
  r(c, x + 2, y + 2, 1, h - 4, trim);
  r(c, x + w - 3, y + 2, 1, h - 4, trim);
  for (let i = 0; i < w; i += 3) {
    r(c, x + i, y - 2, 1, 2, trim);
    r(c, x + i, y + h, 1, 2, trim);
  }
  const mx = x + Math.floor(w / 2);
  const my = y + Math.floor(h / 2);
  if (motif === "star") {
    r(c, mx - 1, my - 6, 3, 12, trim);
    r(c, mx - 6, my - 1, 12, 3, trim);
    r(c, mx - 3, my - 3, 7, 7, a);
    r(c, mx - 1, my - 1, 3, 3, trim);
  } else if (motif === "clover") {
    for (const [dx, dy] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) {
      r(c, mx + dx - 2, my + dy - 2, 5, 5, trim);
      r(c, mx + dx - 1, my + dy - 1, 3, 3, b);
    }
    r(c, mx, my + 5, 2, 7, trim);
  } else {
    for (let i = 6; i < w - 6; i += 6) r(c, x + i, y + 4, 2, h - 8, trim);
  }
}

function potOfGold(c: C, x: number, y: number, t: number): void {
  shadow(c, x - 1, y + 32, 50, 6);
  solid(c, x + 2, y + 10, 42, 24, "#24242c", "#4a4a56", "#101014");
  r(c, x + 7, y + 14, 6, 14, "rgba(255,255,255,.12)");
  solid(c, x, y + 6, 46, 6, "#34343e", "#5a5a66");
  for (const lx of [x + 6, x + 34]) solid(c, lx, y + 32, 6, 5, "#24242c");
  // Coins heaped over the rim.
  const coins: [number, number][] = [[6, 0], [14, -3], [22, -5], [30, -2], [38, 1], [10, 2], [26, -1], [18, 1]];
  coins.forEach(([dx, dy], i) => {
    solid(c, x + dx, y + dy, 7, 5, i % 2 ? "#f4c430" : "#e0a800", "#ffe88a", "#a87800");
  });
  const s = Math.floor(t / 200) % 4;
  const [sx, sy] = [[20, -9], [32, -6], [10, -6], [26, -10]][s];
  r(c, x + sx, y + sy, 1, 5, "#ffffff");
  r(c, x + sx - 2, y + sy + 2, 5, 1, "#ffffff");
}

function workbench(c: C, x: number, y: number): void {
  // A cobbler's bench: a shoe on a last, a hammer, little tools on the wall behind.
  shadow(c, x - 1, y + 34, 64, 5);
  for (const px of [x + 3, x + 50]) solid(c, px, y + 16, 6, 19, "#4a2e16", "#6a4622");
  solid(c, x, y + 10, 60, 10, "#a26f38", "#c8924c", "#6a4622");
  solid(c, x + 6, y + 1, 16, 10, "#3a2a1a", "#5a4228");
  solid(c, x + 5, y + 7, 18, 4, "#1c120a");
  solid(c, x + 26, y + 6, 9, 5, "#7a7a84", "#a8a8b4");
  solid(c, x + 35, y + 2, 3, 9, "#7a5228");
  solid(c, x + 42, y + 4, 12, 6, "#3a7a3a", "#5aa05a");
  r(c, x + 46, y + 3, 4, 2, "#f4c430");
  // Tools hanging above.
  r(c, x + 2, y - 24, 56, 3, "#5a3a1c");
  for (const [dx, h, col] of [[6, 14, "#a8a8b4"], [16, 12, "#b98a4e"], [28, 16, "#a8a8b4"], [40, 11, "#b98a4e"], [50, 15, "#a8a8b4"]] as [number, number, string][]) {
    r(c, x + dx, y - 21, 2, h, col);
    r(c, x + dx - 1, y - 21 + h, 4, 3, "#5a3a1c");
  }
}

function barrel(c: C, x: number, y: number): void {
  shadow(c, x - 1, y + 25, 28, 4);
  solid(c, x, y, 26, 26, "#8a5a2a", "#b98a4e", "#5a3a1c");
  for (const by of [y + 5, y + 19]) {
    r(c, x, by, 26, 3, "#3a3a44");
    r(c, x, by, 26, 1, "#6a6a78");
  }
  for (let i = 5; i < 26; i += 6) r(c, x + i, y, 1, 26, "#6a4622");
  r(c, x + 3, y + 9, 1, 8, "rgba(255,255,255,.2)");
}

function rainbow(c: C, cx: number, cy: number): void {
  const bands = ["#d23a3a", "#e8892c", "#f4c430", "#3f9a4a", "#3a6ab0", "#7a4bb8"];
  bands.forEach((col, i) => {
    const rad = 30 - i * 3;
    c.fillStyle = col;
    for (let a = Math.PI; a <= Math.PI * 2 + 0.001; a += 0.04) {
      c.fillRect(Math.round(cx + Math.cos(a) * rad), Math.round(cy + Math.sin(a) * rad), 3, 3);
    }
  });
}

function hangings(c: C, forest: boolean, kind: HouseDef["kind"]): void {
  if (kind === "leprechaun") {
    rainbow(c, 74, 60);
    // Shamrock bunting.
    for (let i = 0; i < 8; i++) {
      const bx = 130 + i * 15;
      const by = 16 + Math.abs(i - 3.5) * 1.2;
      r(c, bx - 1, by - 2, 16, 1, "#4a2e16");
      r(c, bx + 3, by, 8, 6, "#3f9a4a");
      r(c, bx + 5, by + 6, 4, 3, "#2e7a3a");
      r(c, bx + 6, by + 1, 2, 3, "#8ad88a");
    }
  } else if (kind === "teacher") {
    // Stars and a moon painted on the wall, herbs hanging from the beam.
    for (const [sx, sy] of [[104, 18], [170, 26], [232, 30], [130, 44]]) {
      r(c, sx, sy - 3, 1, 7, "#f4c430");
      r(c, sx - 3, sy, 7, 1, "#f4c430");
    }
    r(c, 110, 40, 12, 12, "#f4e6a0");
    r(c, 114, 40, 10, 12, forest ? "#6b4423" : "#dccaa6");
    for (const [hx, col] of [[96, "#5a9a4a"], [104, "#c0a040"], [112, "#7aaa5a"], [212, "#a55a8a"], [222, "#5a9a4a"]] as [number, string][]) {
      r(c, hx, 7, 1, 10, "#4a2e16");
      r(c, hx - 3, 17, 7, 13, col);
      r(c, hx - 2, 30, 5, 3, col);
    }
  } else if (themeNow !== "village" && themeNow !== "forest") {
    themedHangings(c);
  } else if (forest) {
    // Antlers, a pelt and dried herbs.
    solid(c, 236, 22, 14, 14, "#7a4a26");
    for (const [ax, ay] of [[232, 16], [250, 16]]) {
      r(c, ax, ay, 2, 10, "#e8dcb4");
      r(c, ax - 3, ay, 3, 2, "#e8dcb4");
      r(c, ax + 2, ay + 2, 3, 2, "#e8dcb4");
    }
    solid(c, 18, 18, 28, 32, "#9a6a3a", "#b88a54");
    r(c, 24, 24, 16, 20, "#84582e");
    for (const [hx, col] of [[64, "#5a9a4a"], [72, "#c0a040"], [80, "#7aaa5a"]] as [number, string][]) {
      r(c, hx, 7, 1, 8, "#4a2e16");
      r(c, hx - 3, 15, 7, 12, col);
    }
  } else {
    // A framed picture and a shelf of jars.
    solid(c, 20, 16, 34, 28, "#c9a06a", "#e8c88a", "#7a5228");
    r(c, 24, 20, 26, 20, "#8cc3e8");
    r(c, 24, 32, 26, 8, "#78b858");
    r(c, 36, 24, 8, 8, "#f4c430");
    solid(c, 64, 36, 44, 5, "#7a5228", "#a07a44");
    for (const [jx, col] of [[68, "#a33a2c"], [80, "#e0b63a"], [92, "#5a9a4a"]] as [number, string][]) {
      solid(c, jx, 24, 9, 12, col, "rgba(255,255,255,.4)");
      solid(c, jx + 1, 21, 7, 3, "#b98a4e");
    }
  }
}

/** Light and shade laid over the whole room: darker corners and a lamp-lit middle. */
function ambience(c: C): void {
  const g = c.createRadialGradient(128, 150, 60, 128, 150, 190);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(10,5,0,.42)");
  c.fillStyle = g;
  c.fillRect(0, 0, ROOM, ROOM);
}

/** The whole room, furniture and all, for one house. `t` is the time in milliseconds (flames and bubbles move). */
export function paintHouseRoom(c: C, h: HouseDef, t: number, tod: TimeOfDay = "midday"): void {
  todNow = tod;
  c.imageSmoothingEnabled = false;
  themeNow = houseTheme(h);
  if (themeNow === "delta") deltaWall(c);
  else if (themeNow === "cave") caveWall(c);
  else if (themeNow === "palace") palaceWall(c);
  else if (themeNow === "cell") cellWall(c);
  else if (h.forest) forestWall(c);
  else villageWall(c);
  floor(c, h.forest);
  hangings(c, h.forest, h.kind);
  if (h.kind === "teacher") {
    bookshelf(c, 22, 8);
    window_(c, 190, 17, h.forest, t);
    rug(c, 96, 150, 64, 40, "#3a2060", "#5a3590", "#e0b63a", "star");
    potions(c, 18, 96);
    cauldron(c, 172, 94, t);
    broom(c, 226, 150);
    plant(c, 226, 100);
  } else if (h.kind === "leprechaun") {
    window_(c, 190, 17, h.forest, t);
    rug(c, 92, 150, 72, 42, "#1b5e25", "#2e8b3a", "#f4c430", "clover");
    potOfGold(c, 24, 98, t);
    workbench(c, 172, 96);
    barrel(c, 200, 172);
    barrel(c, 172, 180);
    for (const [mx, my] of [[60, 190], [76, 200], [44, 206]] as [number, number][]) {
      solid(c, mx, my, 12, 5, "#d23a3a", "#f06a5a");
      r(c, mx + 3, my + 1, 2, 2, "#ffffff");
      r(c, mx + 8, my + 2, 2, 2, "#ffffff");
      solid(c, mx + 4, my + 5, 5, 7, "#f4f4f0");
    }
  } else if (h.kind === "cyclops") {
    window_(c, 190, 17, h.forest, t);
    bed(c, 16, 84, true);
    rug(c, 92, 150, 72, 42, "#4a2e16", "#7a5a3a", "#e8dcb4", "stripes");
    cauldron(c, 172, 94, t);
    barrel(c, 200, 172);
    barrel(c, 172, 180);
    // Bones, and a club as big as a man.
    for (const [bx, by] of [[60, 190], [84, 200], [48, 206]] as [number, number][]) {
      solid(c, bx, by, 14, 4, "#e8dcb4", "#fff");
      r(c, bx - 2, by - 1, 3, 6, "#e8dcb4");
      r(c, bx + 13, by - 1, 3, 6, "#e8dcb4");
    }
    solid(c, 226, 128, 6, 50, "#6a4524", "#8a6236");
    solid(c, 222, 120, 14, 16, "#5a3a1c", "#7a5228");
  } else {
    hearth(c, 112, t, h.forest);
    window_(c, 190, 17, h.forest, t);
    bed(c, 16, 84, h.forest);
    rug(c, 84, 150, 70, 40, h.forest ? "#4a2e16" : "#5a2a2a", h.forest ? "#7a5a3a" : "#8a3a3a", "#e0b63a", "stripes");
    table(c, 168, 146, t);
    chest(c, 204, 92);
    plant(c, 88, 100);
  }
  frontWall(c, h.forest);
  ambience(c);
}

/** Solid furniture (feet boxes) and where the person of the house stands, for each kind. */
export function roomLayout(h: HouseDef): { solid: { x0: number; y0: number; x1: number; y1: number }[]; occ: { x: number; y: number } } {
  if (h.kind === "teacher") {
    return {
      solid: [
        { x0: 170, y0: 100, x1: 216, y1: 128 },
        { x0: 16, y0: 104, x1: 72, y1: 126 },
        { x0: 220, y0: 100, x1: 240, y1: 120 },
      ],
      occ: { x: 128, y: 124 },
    };
  }
  if (h.kind === "leprechaun") {
    return {
      solid: [
        { x0: 22, y0: 104, x1: 72, y1: 130 },
        { x0: 170, y0: 104, x1: 234, y1: 128 },
        { x0: 198, y0: 176, x1: 228, y1: 198 },
        { x0: 170, y0: 184, x1: 200, y1: 206 },
      ],
      occ: { x: 128, y: 122 },
    };
  }
  if (h.kind === "cyclops") {
    return {
      solid: [
        { x0: 14, y0: 96, x1: 80, y1: 128 },
        { x0: 170, y0: 100, x1: 216, y1: 128 },
        { x0: 198, y0: 176, x1: 228, y1: 198 },
        { x0: 170, y0: 184, x1: 200, y1: 206 },
      ],
      occ: { x: 128, y: 124 },
    };
  }
  return {
    solid: [
      { x0: 14, y0: 96, x1: 80, y1: 128 },
      { x0: 156, y0: 158, x1: 236, y1: 176 },
      { x0: 202, y0: 100, x1: 242, y1: 116 },
      { x0: 86, y0: 108, x1: 102, y1: 118 },
    ],
    occ: { x: 146, y: 116 },
  };
}

/** The lights of a room that glow when it is dim outside: the fire, the candles, the cauldron, the pot of gold, the window. */
export function roomGlows(h: HouseDef): Glow[] {
  const win: Glow = { x: 207, y: 38, r: 46, color: "rgba(120,150,230,.32)" };
  if (h.kind === "teacher") return [win, { x: 186, y: 112, r: 52, color: "rgba(90,230,120,.40)" }, { x: 30, y: 110, r: 34, color: "rgba(200,120,255,.25)" }];
  if (h.kind === "leprechaun") return [win, { x: 38, y: 112, r: 54, color: "rgba(255,210,70,.45)" }];
  if (h.kind === "cyclops") return [win, { x: 186, y: 112, r: 60, color: "rgba(255,130,50,.5)" }];
  return [win, { x: 132, y: 78, r: 84, color: "rgba(255,150,60,.5)" }, { x: 195, y: 150, r: 26, color: "rgba(255,200,90,.35)" }];
}
