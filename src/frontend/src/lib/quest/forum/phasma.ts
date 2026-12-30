/**
 * Phasma's quest. He is a ghost who came back to the town for his cards (Pokémon-like cards, but of boots and shoes),
 * which cowlevel hid in the house he gave to Spoon. The steps are kept as ordinary quest perks (fq-phasma-N):
 *   1  met in the house; he is looking for cowlevel and Spoon
 *   2  the hero has told him they are safe, cowlevel has explained, and the hero took the lantern
 * (stages B and C add the card hunt and the box in the river).
 */
import { type Look, drawPersonRaw } from "./art";
import { errandStep } from "./errands";

export const PHASMA = "phasma";
export const phasmaStep = (perks: string[]) => errandStep(perks, PHASMA);
/** Phasma's window plays its show until his quest is over. */
export const PHASMA_DONE_STEP = 9;
export const phasmaWindowOpen = (perks: string[]) => phasmaStep(perks) < PHASMA_DONE_STEP;

/** The faint shouts that carry out of the house to anyone close. */
export const SHOUTS = ["Where are they?!", "Got to be around here somewhere!", "Argh!", "That stupid cow!"];

export const CW = 320;
export const CH = 180;
const WHITE: Look = { skin: "#f4f4ff", hair: "#f4f4ff", body: "#f4f4ff", accent: "#f4f4ff", legs: "#f4f4ff", extra: "hood" };
const DARK: Look = { skin: "#2a2a36", hair: "#101018", body: "#17171f", accent: "#2a2a36", legs: "#101018", extra: "hood" };

type G = CanvasRenderingContext2D;

/** Phasma: a thin white outline round dark colours, a little see-through, always drifting. */
export function drawPhasma(g: G, x: number, y: number, face: number, t: number, scale = 2.6, alpha = 1, step = 0) {
  const bob = Math.sin(t * 2.2) * 1.2;
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.scale(scale, scale);
  g.globalAlpha = alpha;
  for (const [dx, dy] of [[-0.6, 0], [0.6, 0], [0, -0.6], [0, 0.6]]) drawPersonRaw(g, WHITE, dx, dy + bob, face, step, 0);
  drawPersonRaw(g, DARK, 0, bob, face, step, 0);
  g.restore();
}

/** Anyone else, drawn bigger. */
export function drawActor(g: G, look: Look, x: number, y: number, face: number, step: number, scale = 2.6, bob = 0) {
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.scale(scale, scale);
  drawPersonRaw(g, look, 0, 0, face, step, bob);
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
  g.fillStyle = "#1a1410";
  g.fillRect(0, 0, CW, CH);
  // Weathered boards round the window.
  for (let i = 0; i < 12; i++) {
    g.fillStyle = i % 2 ? "#3a2c1f" : "#44342a";
    g.fillRect(0, i * 16, CW, 15);
    g.fillStyle = "rgba(0,0,0,0.25)";
    g.fillRect(0, i * 16 + 15, CW, 1);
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
  drawPhasma(g, 60 + x * 200, 160, face, t, 6.2, a * 0.75);
  g.restore();
}

/** The dirty glass, two panes one above the other, and the wooden frame over them. */
export function drawGlass(g: G, t: number) {
  const X0 = 52, Y0 = 14, X1 = 268, Y1 = 166;
  // Grime: smears and spots, darker at the corners.
  for (let i = 0; i < 70; i++) {
    const x = X0 + rnd(i) * (X1 - X0), y = Y0 + rnd(i + 99) * (Y1 - Y0);
    g.fillStyle = `rgba(${60 + rnd(i + 3) * 30},${70 + rnd(i + 5) * 20},${55},${0.1 + rnd(i + 7) * 0.2})`;
    g.fillRect(Math.round(x), Math.round(y), 3 + Math.round(rnd(i + 11) * 18), 1 + Math.round(rnd(i + 13) * 5));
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
  // The frame: an outer frame, and a bar between the two panes.
  g.fillStyle = "#5a4430";
  g.fillRect(X0 - 8, Y0 - 8, X1 - X0 + 16, 8);
  g.fillRect(X0 - 8, Y1, X1 - X0 + 16, 10);
  g.fillRect(X0 - 8, Y0 - 8, 8, Y1 - Y0 + 18);
  g.fillRect(X1, Y0 - 8, 8, Y1 - Y0 + 18);
  const mid = Math.round((Y0 + Y1) / 2);
  g.fillRect(X0, mid - 3, X1 - X0, 6);
  g.fillStyle = "rgba(0,0,0,0.35)";
  g.fillRect(X0, mid + 3, X1 - X0, 1);
  g.fillRect(X0 - 8, Y1 + 9, X1 - X0 + 16, 1);
  g.fillStyle = "rgba(255,255,255,0.12)";
  g.fillRect(X0, mid - 3, X1 - X0, 1);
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
