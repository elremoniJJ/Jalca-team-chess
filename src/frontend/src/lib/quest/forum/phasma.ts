/**
 * Phasma's quest. He is a ghost who came back to the town for his cards (Pokémon-like cards, but of boots and shoes),
 * which cowlevel hid in the house he gave to Spoon. The steps are kept as ordinary quest perks (fq-phasma-N):
 *   1  met in the house; he is looking for cowlevel and Spoon
 *   2  the hero has told him they are safe, cowlevel has explained, and the hero took the lantern
 *   3,4,5  a card found under the bed / under the bookshelf / in the kitchen drawer (tested one by one, not as a step)
 *   6,7,8  Phasma has been given one / two / all three of those cards
 * (stage C adds the last card in the box in the river).
 */
import { cowTalk } from "./cow-speech";
import { type Look, drawPersonRaw } from "./art";
import { errandStep, questPerk } from "./errands";

export const PHASMA = "phasma";
export const phasmaStep = (perks: string[]) => errandStep(perks, PHASMA);
/** Phasma's window plays its show until his quest is over. */
/**
 * Steps of his quest: 1 met, 2 lantern taken, 3-5 cards found in the house, 6-8 given to him, 9 cowlevel and Spoon
 * said where the last card is (the boxa), 10 the card found in the boxa, 11 escaped from the boxa with the Doxa note,
 * 12 Phasma has gone to Solana and the tip is given: the quest is over.
 */
export const PHASMA_DONE_STEP = 12;
export const BOXA_HINT_STEP = 9;
export const BOXA_CARD_STEP = 10;
/** The way down into the boxa is open while the hint is given and the quest is not over. */
export const boxaOpen = (perks: string[]) => phasmaStep(perks) >= BOXA_HINT_STEP && phasmaStep(perks) < PHASMA_DONE_STEP;
export const phasmaWindowOpen = (perks: string[]) => phasmaStep(perks) < PHASMA_DONE_STEP;

// ---- The card hunt (stage B) ---------------------------------------------------------------------------------

export type SpotId = "bed" | "shelf" | "drawer";
/** Where the three cards of the house are hidden. `x`,`y`: the arrow on the room picture; `hx`: where the hero stands. */
export const SPOTS: { id: SpotId; label: string; x: number; y: number; hx: number; n: number; card: number }[] = [
  { id: "drawer", label: "the kitchen drawer", x: 52, y: 100, hx: 56, n: 5, card: 2 },
  { id: "shelf", label: "under the bookshelf", x: 242, y: 128, hx: 236, n: 4, card: 1 },
  { id: "bed", label: "under the bed", x: 290, y: 132, hx: 270, n: 3, card: 0 },
];
export const spotFound = (perks: string[], id: SpotId) => perks.includes(questPerk(PHASMA, SPOTS.find((x) => x.id === id)?.n ?? 3));
export const cardsFound = (perks: string[]) => SPOTS.filter((x) => perks.includes(questPerk(PHASMA, x.n))).length;
/** How many cards Phasma already holds (0-3). */
export const cardsGiven = (perks: string[]) => [8, 7, 6].reduce((a, n, i) => (a || !perks.includes(questPerk(PHASMA, n)) ? a : 3 - i), 0);
export const givenPerk = (n: number) => questPerk(PHASMA, 5 + n);

export const CARD_NAMES = ["Gumshoe", "Highwater", "Stiletto"];

/** A boot or shoe in pixels (16 x 10 squares), each of the three cards a different make and colour. */
export function drawShoe(g: G, kind: number, x: number, y: number, s: number) {
  const R = (c: string, a: number, b: number, w: number, h: number) => {
    g.fillStyle = c;
    g.fillRect(Math.round(x + a * s), Math.round(y + b * s), Math.ceil(w * s), Math.ceil(h * s));
  };
  if (kind === 0) {
    R("#f2f2f2", 1, 8, 14, 2);
    R("#c92a2a", 2, 4, 11, 4);
    R("#7a1414", 10, 5, 5, 3);
    R("#f2f2f2", 4, 3, 3, 2);
    R("#c92a2a", 2, 2, 4, 3);
    R("#222", 3, 5, 5, 1);
  } else if (kind === 1) {
    R("#1d1d1d", 2, 8, 13, 2);
    R("#2f7a3a", 3, 0, 6, 8);
    R("#2f7a3a", 3, 5, 12, 3);
    R("#f0c419", 3, 0, 6, 1);
    R("#52b05e", 4, 1, 1, 6);
  } else {
    R("#d6a521", 1, 7, 2, 3);
    R("#5b2a86", 3, 5, 10, 3);
    R("#7a44ad", 9, 4, 5, 3);
    R("#d6a521", 6, 3, 2, 2);
    R("#1a0a2a", 3, 8, 11, 1);
  }
}

/** A card with a shoe on it. Small (in the dark) or large (the reveal); `w` decides the size. */
export function drawCard(g: G, kind: number, x: number, y: number, w: number, t = 0) {
  const h = Math.round(w * 1.4);
  const edges = ["#d33", "#3b3", "#a4f"];
  g.fillStyle = "#e9c84a";
  g.fillRect(Math.round(x), Math.round(y), w, h);
  g.fillStyle = "#faf1c8";
  const b = Math.max(1, Math.round(w / 18));
  g.fillRect(Math.round(x) + b, Math.round(y) + b, w - 2 * b, h - 2 * b);
  g.fillStyle = edges[kind];
  g.fillRect(Math.round(x) + b * 2, Math.round(y) + b * 2, w - 4 * b, Math.round(h * 0.12));
  // The picture.
  g.fillStyle = ["#f3d2c0", "#cfe6cf", "#dcc8ee"][kind];
  g.fillRect(Math.round(x) + b * 2, Math.round(y + h * 0.2), w - 4 * b, Math.round(h * 0.42));
  const s = Math.max(1, Math.floor((w - 6 * b) / 16));
  drawShoe(g, kind, x + (w - 16 * s) / 2, y + h * 0.2 + (h * 0.42 - 10 * s) / 2, s);
  // Little lines of text, and a shine that moves over the face.
  g.fillStyle = "#6a5a2a";
  for (let i = 0; i < 3; i++) g.fillRect(Math.round(x) + b * 3, Math.round(y + h * (0.68 + i * 0.08)), Math.round((w - 6 * b) * (i === 2 ? 0.5 : 0.9)), Math.max(1, b));
  if (w > 40) {
    g.fillStyle = "#2a1a0a";
    g.font = `bold ${Math.round(w / 8)}px monospace`;
    g.textBaseline = "top";
    g.fillText(CARD_NAMES[kind].toUpperCase(), Math.round(x) + b * 3, Math.round(y) + b * 2 + 1);
    g.fillStyle = "rgba(255,255,255,0.22)";
    const sx = Math.round(x + ((t * 0.5) % 1.4 - 0.2) * w);
    g.fillRect(Math.max(Math.round(x), sx), Math.round(y), Math.min(w / 6, Math.round(x + w) - Math.max(Math.round(x), sx)), h);
  }
}

/** The faint shouts that carry out of the house to anyone close. */
export const SHOUTS = ["Where are they?", "They must be\nhere somewhere!", "The cow hid them\non purpose!"];

export const CW = 320;
export const CH = 180;
const WHITE: Look = { skin: "#f4f4ff", hair: "#f4f4ff", body: "#f4f4ff", accent: "#f4f4ff", legs: "#f4f4ff", extra: "hood" };
const DARK: Look = { skin: "#2a2a36", hair: "#101018", body: "#17171f", accent: "#2a2a36", legs: "#101018", extra: "hood" };

type G = CanvasRenderingContext2D;

/** Phasma: a thin white outline round dark colours, a little see-through, always drifting. */
export function drawPhasma(g: G, x: number, y: number, face: number, t: number, scale = 3, alpha = 1, step = 0) {
  const S = Math.max(1, Math.round(scale));
  const bob = Math.round(Math.sin(t * 2.2) * 1.2);
  const at = (dx: number, dy: number, look: Look) => {
    g.save();
    g.translate(Math.round(x) + dx, Math.round(y) + dy);
    g.scale(S, S);
    g.globalAlpha = alpha;
    drawPersonRaw(g, look, 0, bob, face, step, 0);
    g.restore();
  };
  // The outline is one picture-pixel wide, and everything is a whole number of pixels, so no gaps show between the squares.
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) at(dx, dy, WHITE);
  at(0, 0, DARK);
}

/** Anyone else, drawn bigger (a whole-number scale, so the little squares never show gaps between them). */
export function drawActor(g: G, look: Look, x: number, y: number, face: number, step: number, scale = 3, bob = 0) {
  const S = Math.max(1, Math.round(scale));
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.scale(S, S);
  drawPersonRaw(g, look, 0, 0, face, step, Math.round(bob));
  g.restore();
}

const rnd = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// ---- The window ----------------------------------------------------------------------------------------------

/** What the window shows at `t` seconds: the ghost drifts left to right, then right to left, then jumps at the glass. */
export const WINDOW_SECS = { ltr: [2.2, 5.6], rtl: [6.4, 9.8], scare: 11.2, end: 14 } as const;

export function drawWindow(g: G, t: number) {
  g.fillStyle = "#14100c";
  g.fillRect(0, 0, CW, CH);
  // Weathered boards: uneven widths, grain, knots, gaps, splits, nails, and old peeling paint.
  let y = 0;
  let i = 0;
  while (y < CH) {
    const h = 12 + Math.floor(rnd(i + 1) * 7);
    const tone = 0.7 + rnd(i + 5) * 0.5;
    g.fillStyle = `rgb(${Math.round(58 * tone)},${Math.round(44 * tone)},${Math.round(32 * tone)})`;
    g.fillRect(0, y, CW, h - 1);
    for (let k = 0; k < 18; k++) {
      g.fillStyle = `rgba(0,0,0,${0.12 + rnd(i * 31 + k) * 0.18})`;
      g.fillRect(Math.round(rnd(i * 17 + k) * CW), y + 1 + Math.floor(rnd(i * 13 + k) * (h - 3)), 14 + Math.round(rnd(i + k) * 50), 1);
    }
    if (rnd(i + 9) > 0.45) {
      const kx = Math.round(rnd(i + 11) * CW);
      g.fillStyle = "#1c130c";
      g.beginPath();
      g.ellipse(kx, y + h / 2, 4, h / 3, 0, 0, Math.PI * 2);
      g.fill();
    }
    // A split running down a board, and a loose end that curls away.
    if (rnd(i + 21) > 0.6) {
      g.fillStyle = "#0a0705";
      const sx = Math.round(rnd(i + 23) * CW);
      g.fillRect(sx, y, 1, h - 1);
      g.fillRect(sx + 1, y + 2, 1, h - 5);
    }
    // Flakes of pale old paint left on the wood.
    for (let k = 0; k < 7; k++) {
      g.fillStyle = `rgba(150,150,130,${0.12 + rnd(i * 5 + k) * 0.2})`;
      g.fillRect(Math.round(rnd(i * 7 + k + 50) * CW), y + 1 + Math.floor(rnd(i * 3 + k) * (h - 3)), 2 + Math.round(rnd(i + k + 3) * 5), 1 + Math.round(rnd(i + k) * 2));
    }
    // Nails, rusted.
    g.fillStyle = "#5a3a22";
    g.fillRect(10, y + Math.floor(h / 2), 2, 2);
    g.fillRect(CW - 12, y + Math.floor(h / 2), 2, 2);
    g.fillStyle = "rgba(0,0,0,0.55)";
    g.fillRect(0, y + h - 1, CW, 1);
    // Damp, and green creeping up from the bottom.
    if (y > CH - 60) {
      g.fillStyle = `rgba(50,75,40,${0.1 + (y - (CH - 60)) / 400})`;
      g.fillRect(0, y, CW, h - 1);
    }
    y += h;
    i++;
  }
  const X0 = 52, Y0 = 14, X1 = 268, Y1 = 166;
  // The room behind the glass: very dark, with a weak glow low down.
  const room = g.createLinearGradient(0, Y0, 0, Y1);
  room.addColorStop(0, "#0a0b0e");
  room.addColorStop(1, "#1b1710");
  g.fillStyle = room;
  g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  const glow = 0.12 + 0.05 * Math.sin(t * 3) + 0.03 * Math.sin(t * 11);
  const rg = g.createRadialGradient(160, 150, 4, 160, 150, 90);
  rg.addColorStop(0, `rgba(255,170,70,${glow})`);
  rg.addColorStop(1, "rgba(255,170,70,0)");
  g.fillStyle = rg;
  g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
}

/** The ghost behind the glass, `x` along the window (0..1). */
export function drawWindowGhost(g: G, x: number, a: number, t: number, face: number) {
  g.save();
  g.beginPath();
  g.rect(52, 14, 216, 152);
  g.clip();
  drawPhasma(g, 60 + x * 200, 160, face, t, 6, a * 0.75);
  g.restore();
}

/** The dirty glass, two panes one above the other, and the old wooden frame over them. */
export function drawGlass(g: G, t: number) {
  const X0 = 52, Y0 = 14, X1 = 268, Y1 = 166;
  // Grime: smears and spots, darker at the corners.
  for (let i = 0; i < 90; i++) {
    const x = X0 + rnd(i) * (X1 - X0), y = Y0 + rnd(i + 99) * (Y1 - Y0);
    g.fillStyle = `rgba(${60 + rnd(i + 3) * 30},${70 + rnd(i + 5) * 20},${55},${0.1 + rnd(i + 7) * 0.2})`;
    g.fillRect(Math.round(x), Math.round(y), 3 + Math.round(rnd(i + 11) * 18), 1 + Math.round(rnd(i + 13) * 5));
  }
  // Rain runs down the glass.
  for (let i = 0; i < 14; i++) {
    const x = X0 + 6 + rnd(i + 400) * (X1 - X0 - 12);
    g.fillStyle = "rgba(20,30,20,0.28)";
    g.fillRect(Math.round(x), Y0, 1, Math.round(30 + rnd(i + 420) * (Y1 - Y0 - 30)));
  }
  g.fillStyle = "rgba(160,190,170,0.07)";
  g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  // A streak of light on the glass.
  g.fillStyle = "rgba(255,255,255,0.05)";
  g.beginPath();
  g.moveTo(X0 + 20, Y0);
  g.lineTo(X0 + 50, Y0);
  g.lineTo(X0 + 10, Y1);
  g.lineTo(X0 - 10, Y1);
  g.closePath();
  g.fill();
  // The glass is cracked, with a chipped corner.
  g.strokeStyle = "rgba(220,230,230,0.55)";
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(X1 - 2, Y0 + 2);
  g.lineTo(X1 - 40, Y0 + 30);
  g.lineTo(X1 - 52, Y0 + 62);
  g.moveTo(X1 - 40, Y0 + 30);
  g.lineTo(X1 - 74, Y0 + 36);
  g.moveTo(X0 + 3, Y1 - 3);
  g.lineTo(X0 + 36, Y1 - 38);
  g.lineTo(X0 + 30, Y1 - 62);
  g.stroke();
  g.fillStyle = "#14100c";
  g.beginPath();
  g.moveTo(X0, Y1);
  g.lineTo(X0 + 20, Y1);
  g.lineTo(X0, Y1 - 14);
  g.fill();
  // The frame: swollen, cracked, painted once and peeled. An outer frame, and a bar between the panes.
  const wood = (x: number, y: number, w: number, h: number, vertical: boolean, seed: number) => {
    g.fillStyle = "#5a4430";
    g.fillRect(x, y, w, h);
    for (let k = 0; k < 16; k++) {
      g.fillStyle = `rgba(0,0,0,${0.15 + rnd(seed + k) * 0.25})`;
      if (vertical) g.fillRect(x + Math.floor(rnd(seed + k + 40) * w), y + Math.floor(rnd(seed + k + 80) * h * 0.8), 1, 8 + Math.round(rnd(seed + k) * 30));
      else g.fillRect(x + Math.floor(rnd(seed + k + 40) * w * 0.8), y + Math.floor(rnd(seed + k + 80) * h), 10 + Math.round(rnd(seed + k) * 40), 1);
    }
    for (let k = 0; k < 10; k++) {
      g.fillStyle = `rgba(165,170,150,${0.25 + rnd(seed + k + 120) * 0.3})`;
      g.fillRect(x + Math.floor(rnd(seed + k + 130) * (w - 2)), y + Math.floor(rnd(seed + k + 150) * (h - 1)), 2 + Math.round(rnd(seed + k) * 4), 1 + Math.round(rnd(seed + k + 5) * 2));
    }
    g.fillStyle = "rgba(0,0,0,0.5)";
    if (vertical) g.fillRect(x + w - 1, y, 1, h);
    else g.fillRect(x, y + h - 1, w, 1);
  };
  wood(X0 - 8, Y0 - 8, X1 - X0 + 16, 8, false, 500);
  wood(X0 - 8, Y1, X1 - X0 + 16, 10, false, 600);
  wood(X0 - 8, Y0 - 8, 8, Y1 - Y0 + 18, true, 700);
  wood(X1, Y0 - 8, 8, Y1 - Y0 + 18, true, 800);
  const mid = Math.round((Y0 + Y1) / 2);
  wood(X0, mid - 3, X1 - X0, 6, false, 900);
  g.fillStyle = "rgba(255,255,255,0.1)";
  g.fillRect(X0, mid - 3, X1 - X0, 1);
  // A rusty latch and hinges, a nail or two sticking out, moss in the lower corners, a spider's web in the upper.
  g.fillStyle = "#6a3a1c";
  g.fillRect(X1 - 2, mid - 2, 6, 3);
  g.fillRect(X0 - 7, mid - 6, 6, 2);
  g.fillRect(X0 - 7, mid + 4, 6, 2);
  g.fillStyle = "#8a8a8a";
  g.fillRect(X1 + 3, Y0 + 10, 2, 1);
  for (let k = 0; k < 34; k++) {
    g.fillStyle = k % 3 ? "#44573a" : "#5d7048";
    g.fillRect(X0 - 8 + Math.floor(rnd(k + 1000) * 26), Y1 + 8 - Math.floor(rnd(k + 1100) * 8), 2, 1 + (k % 2));
    g.fillRect(X1 + 8 - Math.floor(rnd(k + 1200) * 26), Y1 + 8 - Math.floor(rnd(k + 1300) * 8), 2, 1 + (k % 2));
  }
  g.strokeStyle = "rgba(225,225,235,0.55)";
  g.beginPath();
  for (let k = 1; k <= 5; k++) {
    g.moveTo(X0 - 6, Y0 - 6 + k * 7);
    g.lineTo(X0 - 6 + k * 7, Y0 - 6);
  }
  g.moveTo(X0 - 6, Y0 - 6);
  g.lineTo(X0 + 22, Y0 + 22);
  g.stroke();
  void t;
}

/** The jump scare: the ghost is right in front of the player, on the other side of the glass. */
export function drawScare(g: G, k: number, t: number) {
  const a = Math.min(1, k * 5);
  g.save();
  g.globalAlpha = a;
  // A pale, wide face filling the pane.
  const cx = 160 + Math.sin(t * 60) * (k < 0.4 ? 2 : 0.5), cy = 92;
  const rg = g.createRadialGradient(cx, cy, 10, cx, cy, 96);
  rg.addColorStop(0, "rgba(240,244,255,0.95)");
  rg.addColorStop(0.6, "rgba(200,210,235,0.6)");
  rg.addColorStop(1, "rgba(200,210,235,0)");
  g.fillStyle = rg;
  g.fillRect(52, 14, 216, 152);
  g.fillStyle = "#07070c";
  // Hollow eyes and a wide, dragging mouth.
  g.beginPath();
  g.ellipse(cx - 28, cy - 14, 11, 17, 0, 0, Math.PI * 2);
  g.ellipse(cx + 28, cy - 14, 11, 17, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(cx, cy + 40, 20, 30 + Math.sin(t * 9) * 4, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

// ---- The house inside ------------------------------------------------------------------------------------------

export const FLOOR_Y = 150;

/** The cabin: log walls, an old kitchen on the left, a bed on the right, a small table in the middle, a bookshelf. */
export function drawHouse(g: G, t: number, lit: boolean, light: { x: number; y: number } | null) {
  // Back wall: horizontal logs.
  for (let i = 0; i < 9; i++) {
    g.fillStyle = i % 2 ? "#3b2a1c" : "#45321f";
    g.fillRect(0, i * 14, CW, 13);
    g.fillStyle = "rgba(0,0,0,0.35)";
    g.fillRect(0, i * 14 + 13, CW, 1);
    for (let k = 0; k < 6; k++) {
      g.fillStyle = "rgba(0,0,0,0.12)";
      g.fillRect(Math.round(rnd(i * 7 + k) * CW), i * 14 + 3, 10 + Math.round(rnd(i + k) * 16), 1);
    }
  }
  // Floor planks.
  g.fillStyle = "#2a1e14";
  g.fillRect(0, 126, CW, CH - 126);
  for (let i = 0; i < 10; i++) {
    g.fillStyle = i % 2 ? "#33261a" : "#2d2116";
    g.fillRect(0, 128 + i * 6, CW, 5);
  }
  // The kitchen: a counter with a sink and drawers, an old stove, shelves with pots.
  g.fillStyle = "#4a3624";
  g.fillRect(6, 82, 96, 46);
  g.fillStyle = "#6a5238";
  g.fillRect(4, 78, 100, 6);
  g.fillStyle = "#2a2a2e";
  g.fillRect(16, 74, 24, 6);
  g.fillStyle = "#3a3a40";
  g.fillRect(44, 56, 20, 26);
  g.fillStyle = "#1a1a1e";
  g.fillRect(50, 46, 8, 12);
  for (const [dx, dy] of [[10, 92], [38, 92], [66, 92], [10, 108], [38, 108], [66, 108]]) {
    g.fillStyle = "#3a2a1c";
    g.fillRect(dx, dy, 26, 12);
    g.fillStyle = "#9a7a46";
    g.fillRect(dx + 11, dy + 5, 4, 2);
  }
  g.fillStyle = "#5a4430";
  g.fillRect(70, 34, 40, 3);
  g.fillStyle = "#6a6a72";
  g.fillRect(74, 24, 10, 10);
  g.fillRect(90, 26, 8, 8);
  // The small dining table and two stools.
  g.fillStyle = "#5a4228";
  g.fillRect(138, 118, 52, 6);
  g.fillRect(142, 124, 4, 16);
  g.fillRect(182, 124, 4, 16);
  g.fillStyle = "#4a3620";
  g.fillRect(128, 130, 10, 6);
  g.fillRect(194, 130, 10, 6);
  g.fillStyle = "#c8c0a8";
  g.fillRect(150, 114, 8, 4);
  // The bookshelf against the back wall.
  g.fillStyle = "#3e2c1a";
  g.fillRect(224, 40, 36, 90);
  for (let i = 0; i < 4; i++) {
    g.fillStyle = "#2a1c10";
    g.fillRect(226, 52 + i * 20, 32, 2);
    for (let k = 0; k < 6; k++) {
      g.fillStyle = ["#6a2a2a", "#2a4a6a", "#5a5a2a", "#4a2a5a"][(i + k) % 4];
      g.fillRect(228 + k * 5, 38 + i * 20 + 10 - (k % 2) * 2, 4, 12 + (k % 2) * 2);
    }
  }
  // The bed.
  g.fillStyle = "#4a3624";
  g.fillRect(268, 96, 48, 36);
  g.fillStyle = "#7a7468";
  g.fillRect(270, 90, 46, 20);
  g.fillStyle = "#8a2a2a";
  g.fillRect(270, 104, 46, 24);
  g.fillStyle = "#c8c0a8";
  g.fillRect(272, 92, 14, 8);
  // The dark: only a dim lamp and the hero's own light. A lit room is only half dark.
  const night = g.createRadialGradient(light?.x ?? 40, (light?.y ?? 120) - 10, lit ? 40 : 8, light?.x ?? 40, (light?.y ?? 120) - 10, lit ? 230 : 120);
  night.addColorStop(0, lit ? "rgba(6,4,2,0.0)" : "rgba(6,4,2,0.55)");
  night.addColorStop(1, lit ? "rgba(6,4,2,0.55)" : "rgba(6,4,2,0.93)");
  g.fillStyle = night;
  g.fillRect(0, 0, CW, CH);
  if (lit) {
    g.fillStyle = `rgba(255,190,90,${0.07 + 0.02 * Math.sin(t * 9)})`;
    g.fillRect(0, 0, CW, CH);
  }
}

// ---- The square -----------------------------------------------------------------------------------------------

/** The town square at dusk, where cowlevel and Spoon stand by the dummies. */
export function drawSquare(g: G, t: number) {
  const sky = g.createLinearGradient(0, 0, 0, 110);
  sky.addColorStop(0, "#3a3050");
  sky.addColorStop(1, "#c88a6a");
  g.fillStyle = sky;
  g.fillRect(0, 0, CW, 120);
  // The church and the houses behind.
  g.fillStyle = "#2a2230";
  g.fillRect(40, 56, 70, 64);
  g.beginPath();
  g.moveTo(40, 56);
  g.lineTo(75, 24);
  g.lineTo(110, 56);
  g.fill();
  g.fillRect(70, 10, 10, 30);
  g.fillStyle = "#352a30";
  g.fillRect(150, 70, 50, 50);
  g.fillRect(220, 78, 60, 42);
  g.fillStyle = "rgba(255,190,90,0.7)";
  g.fillRect(160, 84, 6, 8);
  g.fillRect(232, 90, 6, 8);
  // Cobbles.
  g.fillStyle = "#4a4048";
  g.fillRect(0, 120, CW, CH - 120);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(0,0,0,${0.1 + rnd(i) * 0.15})`;
    g.fillRect(Math.round(rnd(i + 1) * CW), 122 + Math.round(rnd(i + 2) * 56), 10 + Math.round(rnd(i + 3) * 8), 1);
  }
  // A lamp post.
  g.fillStyle = "#1a1418";
  g.fillRect(288, 70, 3, 70);
  g.fillStyle = `rgba(255,200,110,${0.85 + 0.1 * Math.sin(t * 7)})`;
  g.fillRect(284, 64, 11, 9);
}

// ---- The talk ------------------------------------------------------------------------------------------------

export type Who = "hero" | "phasma" | "cow" | "spoon" | "dio";
export interface Node {
  who: Who;
  text: string;
  next?: string;
  /** What the hero can say (when `who` is "hero"). */
  choices?: { label: string; to: string }[];
  /** Goes on by itself after this many seconds. */
  auto?: number;
  /** Something that happens when this line comes up. */
  act?: "toSquare" | "phasmaIn" | "heroJoin" | "dioIn" | "phasmaOut" | "end" | "lantern" | "hint";
  /** Taken instead of `next` when the hero has already saved cowlevel and Spoon. */
  nextFreed?: string;
}

export const NAME: Record<Who, string> = { hero: "You", phasma: "Phasma", cow: "cowlevel", spoon: "Spoon", dio: "Dionysus" };

export const SCRIPT: Record<string, Node> = {
  // ---- In the house, the first time ----
  h1: { who: "phasma", text: "Where are they?! ...Oh. A visitor. Mind the mess. I cannot find my cards.", next: "h2" },
  h2: { who: "hero", text: "", choices: [{ label: "Where did you last put them?", to: "h3" }] },
  h3: { who: "phasma", text: "I did not put them anywhere. I came to pick them up, but cowlevel hid them somewhere in this house.", next: "h4" },
  h4: { who: "hero", text: "", choices: [{ label: "Isn't this your house?", to: "h5" }] },
  h5: { who: "phasma", text: "It used to be. I gave it to Spoon, because I am moving to Solana.", next: "h6" },
  h6: { who: "phasma", text: "Spoon says he does not know where the cards are. cowlevel may have hidden them as a joke. And now neither of them can be found.", next: "h6b", nextFreed: "h7" },
  // Not saved yet.
  h6b: { who: "hero", text: "", choices: [{ label: "I'll try to find them.", to: "h6c" }] },
  h6c: { who: "phasma", text: "Please do. It will help.", next: "end1" },
  // Saved already, or saved later.
  h7: { who: "hero", text: "", choices: [{ label: "They are not missing. I saved them from Freddy Longarms.", to: "h8" }] },
  h8: { who: "phasma", text: "What? Really?!", act: "toSquare", next: "sq1" },
  // ---- Back in the house with no news ----
  p1: { who: "phasma", text: "Any news of cowlevel and Spoon? I still cannot find my cards.", next: "p1b" },
  p1b: { who: "hero", text: "", choices: [{ label: "Not yet. I'll keep looking.", to: "p1c" }] },
  p1c: { who: "phasma", text: "Hurry. My ship will not wait for ever.", next: "end0" },
  // ---- Back in the house after the lantern ----
  p2: { who: "phasma", text: "They are hidden somewhere in the dark of this house. Hold your lantern up. It should show you.", next: "end0" },
  // ---- Cards handed over (g1..g3 = how many he holds now) ----
  g1: { who: "phasma", text: "My card! My boots card! ...Oh, thank you. Three are still missing.", next: "end0" },
  g2: { who: "phasma", text: "Another one! You are better at this than I am. Two are still missing.", next: "end0" },
  g3: { who: "phasma", text: "Three of them! I could almost cry, if I had the tears. But one is still missing.", next: "end0" },
  // ---- Back in the house with some of the cards ----
  p4: { who: "phasma", text: "Three are still missing. Keep your lantern high, and watch the dark. It is not as empty as it looks.", next: "end0" },
  p5: { who: "phasma", text: "Two are still missing. There are three hiding places in this house, I am sure of it.", next: "end0" },
  p6: { who: "phasma", text: "Only one is missing now. Perhaps cowlevel can remember where it went.", next: "end0" },
  p9: { who: "phasma", text: "The last card is in the boxa, under the huge box on the Snake Plain. Mind the snakes, and mind Freddy Longarms. Take your lantern.", next: "end0" },
  p10: { who: "phasma", text: "You found the last card?! ...Hold on to it a little longer. Come back when you are out of that cellar.", next: "end0" },
  // ---- cowlevel and Spoon say where the last card is ----
  hn1: { who: "cow", text: "Only one card missing? I hid four. I am quite sure I hid four.", next: "hn2" },
  hn2: { who: "spoon", text: "Unless...", next: "hn3" },
  hn3: { who: "spoon", text: "You lost it when you were trapped in the boxa.", next: "hn4" },
  hn4: { who: "cow", text: "...The boxa. Freddy Longarms shoved me down into the cellar under it. The card must have fallen out of my pocket.", next: "hn5" },
  hn5: { who: "hero", text: "", choices: [{ label: "I'll go down and look for it.", to: "hn6" }] },
  hn6: { who: "cow", text: "Take the lantern. And mind his hands. They are long.", act: "hint", next: "end2" },
  // ---- cowlevel again, when the lantern was lost ----
  lr1: { who: "cow", text: "You lost the lantern? Careless. Luckily I keep a spare.", next: "lr2" },
  lr2: { who: "hero", text: "", choices: [{ label: "Take the lantern.", to: "lr3" }] },
  lr3: { who: "cow", text: "Mind the dark this time.", act: "lantern", next: "end2" },
  // ---- The square ----
  sq1: { who: "phasma", text: "..!", auto: 1.4, act: "phasmaIn", next: "sq2" },
  sq2: { who: "cow", text: "...", auto: 1.3, next: "sq3" },
  sq3: { who: "spoon", text: "..?", auto: 1.3, act: "heroJoin", next: "sq4" },
  sq4: { who: "phasma", text: "Just tell me where they are.", next: "sq5" },
  sq5: { who: "cow", text: "...", auto: 1.4, next: "sq6" },
  sq6: { who: "spoon", text: "I really do not know where they are.", next: "sq7" },
  sq7: { who: "hero", text: "", choices: [{ label: "Did you hide Phasma's cards?", to: "sq8" }, { label: "(Let them talk.)", to: "sq8b" }] },
  sq8b: { who: "phasma", text: "cowlevel. Did you hide them?", next: "sq8" },
  sq8: { who: "cow", text: "Maybe.", next: "sq9" },
  sq9: { who: "phasma", text: "Spoon said you did!", next: "sq10" },
  sq10: { who: "spoon", text: "Perhaps cowlevel should be the one to tell us.", next: "sq11" },
  sq11: { who: "cow", text: "You are going to leave. Phasma is going to leave!", next: "sq12" },
  sq12: { who: "spoon", text: "We do not want him to leave. That is true.", act: "dioIn", next: "sq13" },
  sq13: { who: "dio", text: "Let him go. The world outside this ghost town is big, and good to explore. Perhaps he will come back one day.", next: "sq14" },
  sq14: { who: "cow", text: "...Fine.", next: "sq15" },
  sq15: { who: "cow", text: "The cards told me they did not want to leave.", next: "sq16" },
  sq16: { who: "phasma", text: "Don't lie! Cards don't speak!", next: "sq17" },
  sq17: { who: "cow", text: "They do, if you listen carefully. And I cannot remember exactly where I hid them.", next: "sq18" },
  sq18: { who: "phasma", text: "ARGH!", auto: 1.8, act: "phasmaOut", next: "sq19" },
  sq19: { who: "cow", text: "Sorry. If you want to help him leave our happy ghost town, this lantern could help. They were hidden well. In the dark.", next: "sq20" },
  sq20: { who: "hero", text: "", choices: [{ label: "Take the lantern.", to: "sq21" }] },
  sq21: { who: "cow", text: "Good luck. Mind the dark.", act: "lantern", next: "end2" },
};

// cowlevel spells some words the way they sound.
for (const n of Object.values(SCRIPT)) if (n.who === "cow" && n.text.length > 3) n.text = cowTalk(n.text);
