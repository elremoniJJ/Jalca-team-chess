/** The death scenes: a short pixel scene for every way the hero can die, 192 x 108 pixels, about six seconds each. */
import { LOOKS, drawPerson, hash } from "./art";
import { drawBallOf } from "./maze-art";
import { heroIsFemale } from "../hero-gender";

/** The scene is drawn on a 192 x 108 grid, on a canvas twice that size, so the edges are finer. */
const LW = 192;
const LH = 108;
export const DEATH_W = LW * 2;
export const DEATH_H = LH * 2;
export const DEATH_TIME = 6;
/** The scene cannot be skipped before this many seconds. */
export const DEATH_SKIP_AFTER = 1.5;

/** "freddyBox" is not a death: Freddy Longarms lifts the hero and drops him in the box, where he can still save himself. */
/** "terror" is not a death either: with no courage, the snakes close in and he bolts across the plain. */
export type DeathKind = "wall" | "floor" | "snake" | "freddyBox" | "terror" | "bears" | "pit" | "pitLust" | "pitDopamine" | "pitSloth" | "pitRage" | "ball" | "ballLust" | "ballDopamine" | "ballSloth" | "ballRage" | "spikes";

/** How long a scene lasts, in seconds. */
export const sceneTime = (k: DeathKind) => (k === "terror" ? 3 : DEATH_TIME);

export const DEATH_CAPTION: Record<DeathKind, { title: string; text: string }> = {
  wall: { title: "At the foot of the canyon", text: "Pale shapes come down the cliff to look at you. Then you rise, and the ghost town takes you in." },
  floor: { title: "In the dark under the canyon", text: "Skeletons, goblins and a wraith stand over your body. Then you rise, and the ghost town takes you in." },
  snake: { title: "On the Snake Plain", text: "The flying snakes close in from every side. Then you rise, and the ghost town takes you in." },
  bears: { title: "In the Bear Hills", text: "The bears gather round, sniff you over and lumber away. Then you rise, and the ghost town takes you in." },
  terror: { title: "Without courage", text: "The flying snakes circle, you freeze, and then you run." },
  pit: { title: "In the maze", text: "The leaves gave way and the spikes did the rest. Then you rise, and the ghost town takes you in." },
  pitLust: { title: "In the Lust maze", text: "The leaves gave way, and you fell among rose petals and lace, onto the spikes beneath. Then you rise, and the ghost town takes you in." },
  pitDopamine: { title: "In the Dopamine maze", text: "The leaves gave way, and you fell among glittering sweets and gems, onto the spikes beneath. Then you rise, and the ghost town takes you in." },
  pitSloth: { title: "In the Sloth maze", text: "The leaves gave way, and you fell softly into cushions, onto the spikes beneath. Then you rise, and the ghost town takes you in." },
  pitRage: { title: "In the Rage maze", text: "The leaves gave way, and you fell among glowing embers, onto the spikes beneath. Then you rise, and the ghost town takes you in." },
  spikes: { title: "On the spikes", text: "The walls of the maze have iron spikes along the top, and you came down on them. Then you rise, and the ghost town takes you in." },
  ball: { title: "The ball of money", text: "The great coin-ball rolls right over you, and your pockets burst. Everything you carried is gone. Then you rise, and the ghost town takes you in." },
  ballLust: { title: "The bouncing pair", text: "They bounce, and bounce, and come down on you. You lie there with hearts in your eyes, and everything you carried is gone. Then you rise, and the ghost town takes you in." },
  ballDopamine: { title: "The shiny ball", text: "You cannot look away from the swirling colours, and it rolls over you while you stare. Everything you carried is gone. Then you rise, and the ghost town takes you in." },
  ballSloth: { title: "The sloth ball", text: "It comes so slowly that you think you have all the time in the world. You do not. Everything you carried is gone. Then you rise, and the ghost town takes you in." },
  ballRage: { title: "The ball of fire", text: "It hits you in a roar of flames. Everything you carried is gone, and so are your clothes. Then you rise, and the ghost town takes you in." },
  freddyBox: { title: "Freddy Longarms", text: "His arms lift you off the ground and carry you to the box. He drops you in next to Cow and Spoon, and the lid slams shut." },
};

type G = CanvasRenderingContext2D;
const px = (g: G, c: string, x: number, y: number, w: number, h: number) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ease = (k: number) => 1 - (1 - clamp01(k)) * (1 - clamp01(k));
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));

// ------------------------------------------------------------------ backgrounds

function rocks(g: G, seed: number, y0: number, y1: number, col: string, hi: string, n: number) {
  for (let i = 0; i < n; i++) {
    const h = hash(seed, i, 3);
    const x = Math.floor(h * 997) % LW;
    const y = y0 + (Math.floor(h * 313) % Math.max(1, y1 - y0));
    const w = 4 + (Math.floor(h * 71) % 9);
    px(g, col, x, y, w, 3);
    px(g, hi, x + 1, y, w - 2, 1);
  }
}

const GROUND_Y = 74;

function bgWall(g: G, t: number) {
  px(g, "#0b0d18", 0, 0, LW, LH);
  px(g, "#161a2c", 0, 0, LW, 8);
  for (let i = 0; i < 18; i++) px(g, "#c9d3ff", Math.floor(hash(7, i, 1) * 997) % LW, Math.floor(hash(7, i, 2) * 6), 1, 1);
  // the two cliffs
  for (let y = 8; y < GROUND_Y; y += 4) {
    const w = 30 + ((y * 7) % 11);
    px(g, y % 8 === 0 ? "#2a2520" : "#322b24", 0, y, w, 4);
    px(g, y % 8 === 0 ? "#2a2520" : "#322b24", LW - w, y, w, 4);
    px(g, "#463b30", w - 2, y, 2, 4);
    px(g, "#463b30", LW - w, y, 2, 4);
  }
  px(g, "#1d1a1a", 0, GROUND_Y, LW, LH - GROUND_Y);
  px(g, "#2c2723", 0, GROUND_Y, LW, 2);
  rocks(g, 11, GROUND_Y + 2, LH - 4, "#2a2523", "#3b332d", 22);
  // a dangling rope end
  const sw = Math.sin(t * 1.3) * 1.5;
  for (let y = 8; y < 40; y += 2) px(g, "#b59c6a", 96 + Math.round(sw * (y / 40)), y, 1, 2);
}

function bgFloor(g: G, t: number) {
  px(g, "#0b0a12", 0, 0, LW, LH);
  for (let i = 0; i < 6; i++) px(g, "#14121e", 0, 10 + i * 10, LW, 5);
  for (let i = 0; i < 9; i++) {
    const x = 6 + i * 22 + (i % 2) * 5;
    const h = 8 + ((i * 13) % 18);
    for (let y = 0; y < h; y++) px(g, "#16131a", x + Math.floor(y / 6), y, Math.max(2, 8 - Math.floor(y / 2)), 1);
  }
  px(g, "#15121a", 0, GROUND_Y - 2, LW, LH);
  px(g, "#241f2a", 0, GROUND_Y - 2, LW, 2);
  rocks(g, 5, GROUND_Y, LH - 3, "#241f2a", "#352e3c", 20);
  // stalagmites
  for (const x of [14, 60, 150, 178]) for (let y = 0; y < 14; y++) px(g, "#1d1822", x - Math.floor((14 - y) / 4), GROUND_Y - 14 + y, 2 + Math.floor((14 - y) / 2), 1);
  // drips
  for (let i = 0; i < 3; i++) {
    const dt = (t * 0.7 + i * 0.37) % 1;
    px(g, "#6f86a8", 28 + i * 62, 6 + dt * 70, 1, 2);
  }
}

function bgPlain(g: G, t: number, withBox: boolean) {
  px(g, "#3a2a3e", 0, 0, LW, 30);
  px(g, "#6a3f48", 0, 30, LW, 16);
  px(g, "#a8654a", 0, 46, LW, 10);
  px(g, "#d6924f", 0, 56, LW, 8);
  px(g, "#e8c070", 40, 52, 10, 10);
  px(g, "#5d5a5f", 0, 64, LW, LH - 64);
  px(g, "#706c70", 0, 64, LW, 2);
  rocks(g, 9, 68, LH - 3, "#4a474c", "#6b676d", 24);
  // the great box, far away
  const bx = 8, by = withBox ? 40 : 44;
  px(g, "#2a1c14", bx, by, 34, 24);
  px(g, "#3d2a1d", bx, by, 34, 3);
  for (const k of [6, 15, 24]) px(g, "#6a6a72", bx + k, by, 2, 24);
  for (let k = 0; k < 5; k++) px(g, "#c9a83a", bx + 3 + k * 7, by + 12, 3, 3);
  void t;
}

// ------------------------------------------------------------------ people and things

/** The dead hero, lying on his back, head to the left. */
function drawBody(g: G, x: number, y: number, fade: number) {
  const L = LOOKS.hero;
  g.globalAlpha = 1 - fade * 0.55;
  px(g, "rgba(0,0,0,0.45)", x - 2, y + 1, 22, 2);
  px(g, L.legs, x + 11, y - 3, 8, 3);
  px(g, "#2b2220", x + 19, y - 3, 2, 3);
  px(g, L.body, x + 4, y - 4, 8, 4);
  px(g, L.accent, x + 4, y - 2, 8, 1);
  px(g, L.skin, x + 5, y - 6, 4, 2);
  px(g, L.skin, x - 1, y - 5, 5, 5);
  px(g, L.hair, x - 2, y - 6, 5, 2);
  if (heroIsFemale()) {
    // Long hair spread on the ground behind her head, and the pink bow.
    px(g, L.hair, x - 6, y - 4, 5, 3);
    px(g, L.hair, x - 7, y - 2, 4, 2);
    px(g, "#e8708f", x - 1, y - 7, 2, 2);
    px(g, "#e8708f", x + 2, y - 7, 2, 2);
  }
  px(g, "#1a1210", x, y - 3, 1, 1);
  px(g, "#1a1210", x + 2, y - 3, 1, 1);
  g.globalAlpha = 1;
}

function drawSkeleton(g: G, x: number, y: number, face: number, t: number, ph: number) {
  const b = Math.round(Math.sin(t * 3 + ph) * 0.8);
  const f = face;
  px(g, "#d9d4c4", x - 2, y - 14 + b, 5, 5);
  px(g, "#1a1418", x - 1 + f, y - 12 + b, 1, 1);
  px(g, "#e0382e", x - 1 + f, y - 12 + b, 1, 1);
  px(g, "#e0382e", x + 1 + (f > 0 ? 0 : -1), y - 12 + b, 1, 1);
  px(g, "#1a1418", x - 1, y - 10 + b, 3, 1);
  px(g, "#cfc9b8", x - 1, y - 9 + b, 3, 1);
  for (let r = 0; r < 3; r++) px(g, "#cfc9b8", x - 2, y - 8 + r * 2 + b, 5, 1);
  px(g, "#cfc9b8", x, y - 9 + b, 1, 6);
  px(g, "#cfc9b8", x - 2, y - 3, 1, 3);
  px(g, "#cfc9b8", x + 2, y - 3, 1, 3);
  // an arm hanging over the body, with a rusty sword held low
  px(g, "#cfc9b8", x + f * 3, y - 8 + b, 1, 5);
  px(g, "#8f8f9a", x + f * 4, y - 6 + b + Math.round(Math.sin(t * 2 + ph)), 1, 7);
}

function drawGoblin(g: G, x: number, y: number, face: number, t: number, ph: number) {
  const b = Math.round(Math.abs(Math.sin(t * 4 + ph)) * 1.2);
  px(g, "#4d7a30", x - 3, y - 8 - b, 6, 5);
  px(g, "#5f9238", x - 3, y - 8 - b, 6, 1);
  px(g, "#4d7a30", x - 6, y - 8 - b, 3, 2);
  px(g, "#4d7a30", x + 3, y - 8 - b, 3, 2);
  px(g, "#f2d14a", x - 2 + (face > 0 ? 1 : 0), y - 6 - b, 1, 1);
  px(g, "#f2d14a", x + 1 + (face > 0 ? 1 : 0), y - 6 - b, 1, 1);
  px(g, "#2a1c14", x - 1, y - 4 - b, 3, 1);
  px(g, "#6a4a2a", x - 3, y - 3 - b, 6, 3);
  px(g, "#3d2a1d", x - 3, y - 1, 2, 1 + b);
  px(g, "#3d2a1d", x + 1, y - 1, 2, 1 + b);
  px(g, "#4d7a30", x + face * 3, y - 3 - b, 1, 3);
  // club
  const sw = Math.round(Math.sin(t * 2.4 + ph) * 2);
  px(g, "#7a5530", x + face * 5 + sw, y - 9, 2, 7);
  px(g, "#5b3f22", x + face * 4 + sw, y - 11, 4, 3);
}

function drawWraith(g: G, x: number, y: number, t: number, ph: number, alpha = 0.85) {
  const fl = Math.sin(t * 2 + ph) * 2;
  const yy = y - 3 + fl;
  g.globalAlpha = alpha;
  px(g, "#232a52", x - 4, yy - 17, 8, 4);
  px(g, "#2c3566", x - 5, yy - 13, 10, 9);
  px(g, "#232a52", x - 6, yy - 6, 12, 5);
  for (let i = 0; i < 6; i++) px(g, "#232a52", x - 6 + i * 2, yy - 1, 2, 2 + ((i + Math.floor(t * 4)) % 3));
  px(g, "#070914", x - 3, yy - 15, 6, 4);
  g.globalAlpha = 1;
  px(g, "#7fe8ff", x - 2, yy - 14, 1, 1);
  px(g, "#7fe8ff", x + 1, yy - 14, 1, 1);
  g.globalAlpha = alpha * 0.8;
  px(g, "#2c3566", x - 8, yy - 10 + Math.round(Math.sin(t * 3 + ph)), 3, 2);
  px(g, "#2c3566", x + 5, yy - 10 + Math.round(Math.sin(t * 3 + ph + 1)), 3, 2);
  g.globalAlpha = 1;
}

/** A flying snake, as seen over the plain: a long wavy body, two flapping wings, a red eye and a flicking tongue. */
/** A big brown bear on all fours, seen from the side, nose down and sniffing. (x, y) is under its middle. */
function drawBear(g: G, x: number, y: number, face: number, t: number, ph: number) {
  const f = face < 0 ? -1 : 1;
  const b = Math.round(Math.sin(t * 2 + ph) * 0.7);
  const sniff = Math.sin(t * 4 + ph) > 0.2 ? 1 : 0;
  const at = (cx: number, cy: number, w: number, h: number, c: string) => px(g, c, x + (f > 0 ? cx : -cx - w), y + cy, w, h);
  at(-9, 0, 20, 2, "rgba(0,0,0,0.35)");
  // legs
  for (const lx of [-8, -4, 3, 7]) at(lx, -5, 3, 5, "#3e2a1a");
  // body and the hump on the shoulders
  at(-10, -13 + b, 21, 9, "#5a3d26");
  at(-9, -14 + b, 11, 2, "#6a4a30");
  at(-10, -9 + b, 21, 2, "#3e2a1a");
  // head, ears, snout
  at(10, -12 + b + sniff, 7, 7, "#5a3d26");
  at(11, -14 + b + sniff, 2, 2, "#3e2a1a");
  at(14, -14 + b + sniff, 2, 2, "#3e2a1a");
  at(15, -9 + b + sniff, 4, 4, "#8a6a48");
  at(18, -9 + b + sniff, 2, 2, "#150e08");
  at(13, -11 + b + sniff, 1, 1, "#150e08");
  // tail
  at(-12, -11 + b, 2, 2, "#3e2a1a");
}

function drawFlyer(g: G, x: number, y: number, t: number, dir: number, ph: number) {
  const n = 12;
  const flap = Math.sin(t * 9 + ph);
  for (let i = n - 1; i >= 1; i--) {
    const bx = x - dir * i * 2;
    const by = y + Math.sin(t * 6 + i * 0.8 + ph) * 2.2;
    const col = i % 3 === 0 ? "#2a4426" : "#355a30";
    px(g, "#14240f", bx - 1, by - 1, 4, 4);
    px(g, col, bx, by, 2, 2);
    px(g, "#6f9a5a", bx, by, 2, 1);
    if (i === 3 || i === 4) {
      // the wings: dark leather with a paler edge, flapping up and down
      const wy = by - 3 - Math.round(flap * 3) - (i === 4 ? 1 : 0);
      px(g, "#3d5236", bx - 3, wy, 7, 4);
      px(g, "#8fb878", bx - 3, wy, 7, 1);
      px(g, "#3d5236", bx - 2, wy - 2, 5, 2);
      px(g, "#1d2a1c", bx - 3, wy + 3, 7, 1);
    }
  }
  px(g, "#14240f", x - 1, y - 2, 6, 6);
  px(g, "#2f5a2a", x, y - 1, 4, 4);
  px(g, "#6f9a5a", x, y - 1, 4, 1);
  px(g, "#e0382e", x + (dir > 0 ? 2 : 1), y, 1, 1);
  if (Math.floor(t * 5 + ph) % 2 === 0) {
    px(g, "#d63a3a", x + (dir > 0 ? 4 : -2), y + 1, 2, 1);
    px(g, "#d63a3a", x + (dir > 0 ? 6 : -3), y, 1, 1);
    px(g, "#d63a3a", x + (dir > 0 ? 6 : -3), y + 2, 1, 1);
  }
}

function drawCrow(g: G, x: number, y: number, face: number, t: number, ph: number) {
  const b = Math.round(Math.sin(t * 5 + ph));
  px(g, "#15131a", x - 3, y - 5 + b, 6, 4);
  px(g, "#15131a", x + face * 2, y - 7 + b, 3, 3);
  px(g, "#c9a43a", x + face * 4 + (face > 0 ? 0 : -1), y - 6 + b, 2, 1);
  px(g, "#e0382e", x + face * 2 + (face > 0 ? 1 : 0), y - 6 + b, 1, 1);
  px(g, "#15131a", x - face * 4, y - 4 + b, 3, 2);
  px(g, "#6a5a40", x - 1, y - 1, 1, 1);
}

/** Freddy Longarms: a man in a green jacket, with arms that hang down to his knees. */
function drawFreddy(g: G, x: number, y: number, t: number) {
  const L = { skin: "#d9a67c", hair: "#7a3a1e", body: "#4f7a3a", accent: "#34562a", legs: "#3a4a6a" };
  const head = Math.round(Math.sin(t * 2.2) * 1);
  px(g, L.legs, x - 3, y - 8, 3, 8);
  px(g, L.legs, x + 1, y - 8, 3, 8);
  px(g, "#2b2220", x - 4, y - 1, 4, 1);
  px(g, "#2b2220", x + 1, y - 1, 4, 1);
  px(g, L.body, x - 4, y - 18, 9, 11);
  px(g, L.accent, x, y - 18, 1, 11);
  px(g, L.skin, x - 3, y - 25 + head, 7, 7);
  px(g, L.hair, x - 3, y - 26 + head, 7, 2);
  px(g, "#1a1210", x - 2, y - 22 + head, 1, 1);
  px(g, "#1a1210", x + 1, y - 22 + head, 1, 1);
  px(g, "#5a2a1e", x - 1, y - 20 + head, 3, 1);
  // the arms: far too long, swaying
  const sw = Math.round(Math.sin(t * 1.6) * 1);
  px(g, L.body, x - 6, y - 17, 2, 16);
  px(g, L.body, x + 5, y - 17, 2, 16);
  px(g, L.skin, x - 7 + sw, y - 2, 3, 3);
  px(g, L.skin, x + 5 - sw, y - 2, 3, 3);
}

/** The hero's spirit, a pale outline of him, rising from the body. */
function drawSpirit(g: G, x: number, y: number, a: number) {
  if (a <= 0) return;
  g.globalAlpha = a * 0.7;
  const w = Math.round(Math.sin(y * 0.3) * 1);
  px(g, "#cfeaff", x - 3 + w, y - 18, 6, 6);
  px(g, "#9fcaf0", x - 4 + w, y - 12, 8, 8);
  px(g, "#cfeaff", x - 3 + w, y - 4, 2, 5);
  px(g, "#cfeaff", x + 1 + w, y - 4, 2, 5);
  if (heroIsFemale()) {
    // The spirit has long hair and a bow too.
    px(g, "#cfeaff", x - 4 + w, y - 16, 1, 7);
    px(g, "#cfeaff", x + 3 + w, y - 16, 1, 7);
    px(g, "#ffc0d4", x - 3 + w, y - 19, 2, 2);
    px(g, "#ffc0d4", x + 1 + w, y - 19, 2, 2);
  }
  px(g, "#0b1a2e", x - 2 + w, y - 16, 1, 1);
  px(g, "#0b1a2e", x + 1 + w, y - 16, 1, 1);
  g.globalAlpha = a * 0.3;
  px(g, "#cfeaff", x - 5 + w, y - 20, 10, 1);
  g.globalAlpha = 1;
}

// ------------------------------------------------------------------ the scenes

interface Guest {
  /** Where it ends up, and where it comes from. */
  x: number;
  from: number;
  /** Seconds before it starts to arrive. */
  at: number;
}

const arrive = (t: number, gu: Guest) => gu.from + (gu.x - gu.from) * ease(seg(t, gu.at, gu.at + 1.6));

/** The hero standing, small, for the carry scene. */
function drawHeroUp(g: G, x: number, y: number) {
  const L = LOOKS.hero;
  px(g, L.legs, x - 3, y - 8, 3, 8);
  px(g, L.legs, x + 1, y - 8, 3, 8);
  px(g, L.body, x - 4, y - 17, 9, 9);
  px(g, L.accent, x - 4, y - 11, 9, 1);
  px(g, L.skin, x - 3, y - 24, 7, 7);
  px(g, L.hair, x - 3, y - 25, 7, 2);
  px(g, "#1a1210", x - 2, y - 21, 1, 1);
  px(g, "#1a1210", x + 1, y - 21, 1, 1);
}

/** An arm that is far too long: a thick line of pixels from the shoulder to the hand. */
function longArm(g: G, x0: number, y0: number, x1: number, y1: number) {
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 2));
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    px(g, k > 0.92 ? "#d9a67c" : i % 6 < 3 ? "#4f7a3a" : "#44692f", x0 + (x1 - x0) * k - 1, y0 + (y1 - y0) * k - 1, 3, 3);
  }
  px(g, "#d9a67c", x1 - 3, y1 - 3, 6, 6);
}

/** Not a death: Freddy lifts the hero with his long arms and drops him in the box. */
function drawFreddyBox(g: G, t: number) {
  bgPlain(g, t, false);
  px(g, "rgba(0,0,0,0.25)", 0, 64, LW, 44);
  const FX = 36, FY = 100;
  // the box, close up on the right
  const BX = 128, BY = 56, BW = 56, BH = 44;
  const lid = seg(t, 2.4, 3.2) * (1 - seg(t, 4.5, 4.7)); // 1 = open
  // the hero's route: walks into the arms, is lifted, carried over the box, dropped in
  const reach = ease(seg(t, 0.4, 1.4));
  const lift = ease(seg(t, 1.4, 2.4));
  const carry = ease(seg(t, 2.4, 3.8));
  const drop = ease(seg(t, 3.9, 4.5));
  const hx = 86 + (BX + BW / 2 - 86) * carry;
  const hy = 100 - lift * 34 + drop * 40 - Math.sin(carry * Math.PI) * 6;
  // Freddy
  big(g, FX, FY, () => drawFreddy(g, 0, 0, t));
  // the box: back wall, then the hero, then the front wall, so he sinks into it
  px(g, "#1a110c", BX, BY, BW, BH);
  px(g, "#0b0705", BX + 3, BY + 3, BW - 6, 6);
  if (hy < BY + 6 || drop < 1) big(g, hx, hy, () => drawHeroUp(g, 0, 0));
  px(g, "#2f1f15", BX, BY + 10, BW, BH - 10);
  px(g, "#3d2a1d", BX, BY + 10, BW, 3);
  for (const k of [8, 24, 40]) px(g, "#6a6a72", BX + k, BY + 10, 3, BH - 10);
  for (let k = 0; k < 5; k++) px(g, "#c9a83a", BX + 5 + k * 11, BY + 24, 4, 4);
  // the lid: up when open, down and locked when shut
  const lidY = BY + 2 - lid * 14;
  px(g, "#4a3322", BX - 2, lidY, BW + 4, 8);
  px(g, "#5d422d", BX - 2, lidY, BW + 4, 2);
  if (lid < 0.05 && t > 4.5) px(g, "#c9a83a", BX + BW / 2 - 2, BY + 6, 5, 5);
  // the arms, from his shoulders to the hero
  if (reach > 0) {
    const sx = FX + 8, sy = FY - 34;
    const tx = hx + (1 - reach) * 40, ty = hy - 26 + (1 - reach) * 30;
    longArm(g, sx, sy, tx - 4, ty);
    longArm(g, sx - 12, sy + 2, tx + 4, ty + 6);
  }
  // fade in, and to black at the end
  const dark = Math.max(1 - seg(t, 0, 0.5), seg(t, 5, DEATH_TIME));
  if (dark > 0) {
    g.globalAlpha = dark;
    px(g, "#000", 0, 0, LW, LH);
    g.globalAlpha = 1;
  }
}

/** The hero, terrified: shaking, eyes wide, mouth open, hands up. */
function drawScaredHero(g: G, x: number, y: number, t: number, run: boolean) {
  const L = LOOKS.hero;
  const sh = run ? 0 : Math.round(Math.sin(t * 40) * 1);
  const st = run ? (Math.floor(t * 12) % 2 === 0 ? 1 : -1) : 0;
  x += sh;
  px(g, L.legs, x - 3 + st, y - 8, 3, 8);
  px(g, L.legs, x + 1 - st, y - 8, 3, 8);
  px(g, L.body, x - 4, y - 17, 9, 9);
  px(g, L.accent, x - 4, y - 11, 9, 1);
  // arms: up beside the head
  px(g, L.skin, x - 7, y - 24, 2, 7);
  px(g, L.skin, x + 6, y - 24, 2, 7);
  px(g, L.body, x - 6, y - 17, 2, 4);
  px(g, L.body, x + 5, y - 17, 2, 4);
  px(g, L.skin, x - 3, y - 24, 7, 7);
  px(g, L.hair, x - 3, y - 25, 7, 2);
  px(g, "#ffffff", x - 3, y - 22, 3, 3);
  px(g, "#ffffff", x + 1, y - 22, 3, 3);
  px(g, "#1a1210", x - 2, y - 21, 1, 1);
  px(g, "#1a1210", x + 2, y - 21, 1, 1);
  px(g, "#5a1e1e", x - 1, y - 19, 3, 2);
  if (!run) {
    px(g, "#8fd0ff", x + 5, y - 26 + (Math.floor(t * 6) % 3), 1, 2);
    px(g, "#8fd0ff", x - 6, y - 27 + (Math.floor(t * 6 + 1) % 3), 1, 2);
  }
}

/** The terror scene: about three seconds. The hero freezes, flying snakes circle him, then he bolts. */
function drawTerror(g: G, t: number) {
  bgPlain(g, t, false);
  const T = 3;
  const bolt = seg(t, 1.7, T);
  const hx = 96 - ease(bolt) * 140;
  const hy = 96;
  big(g, hx, hy, () => drawScaredHero(g, 0, 0, t, bolt > 0));
  if (bolt > 0) {
    for (let i = 0; i < 4; i++) {
      const k = (t * 6 + i * 0.7) % 1;
      g.globalAlpha = 1 - k;
      px(g, "#8a8480", hx + 14 + i * 7 + k * 6, hy - 2 - k * 6, 3, 3);
    }
    g.globalAlpha = 1;
  }
  const n = 5;
  for (let i = 0; i < n; i++) {
    const a = t * (2.2 + i * 0.25) + i * (6.28 / n);
    const swoop = Math.sin(t * 3 + i * 1.7) * 9;
    const cx = 96 - ease(bolt) * 90;
    const sx = cx + Math.cos(a) * (34 + (i % 2) * 14);
    const sy = 54 + Math.sin(a * 0.9) * 9 + swoop + ease(bolt) * 10;
    const dir = -Math.sin(a) >= 0 ? 1 : -1;
    big(g, sx, sy, () => drawFlyer(g, 0, 0, t, dir, i));
  }
  const dark = Math.max(1 - seg(t, 0, 0.3), seg(t, 2.6, T));
  if (dark > 0) {
    g.globalAlpha = dark;
    px(g, "#000", 0, 0, LW, LH);
    g.globalAlpha = 1;
  }
}

/** Draw something at twice the size, with its feet (or its anchor) at x, y. */
function big(g: G, x: number, y: number, fn: () => void) {
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.scale(1.5, 1.5);
  fn();
  g.restore();
}

/** Draw one frame of a death scene, t seconds in (0 to DEATH_TIME). */
export function drawDeath(g: G, kind: DeathKind, t: number) {
  g.imageSmoothingEnabled = false;
  g.save();
  g.scale(2, 2);
  if (kind === "terror") drawTerror(g, t);
  else drawScene(g, kind, t);
  g.restore();
}

/** The hills at dusk: dark crags and pines. */
function bgHills(g: G, t: number) {
  px(g, "#1b1424", 0, 0, LW, LH);
  px(g, "#3a2240", 0, 0, LW, 10);
  px(g, "#7a3a4a", 0, 10, LW, 8);
  px(g, "#c8683a", 0, 18, LW, 6);
  px(g, "#f0a050", 0, 24, LW, 3);
  for (let i = 0; i < 12; i++) px(g, "#241a30", i * 17 - 4, 26 + (i % 3) * 3, 22, 48 - (i % 3) * 3);
  for (let i = 0; i < 10; i++) {
    const x = 6 + i * 19 + (i % 2) * 6;
    px(g, "#0d1a14", x, 44 - (i % 3) * 4, 3, 32);
    for (let k = 0; k < 4; k++) px(g, "#10241a", x - 5 + k, 46 + k * 7 - (i % 3) * 4, 13 - k * 2, 5);
  }
  px(g, "#2a2218", 0, GROUND_Y, LW, LH - GROUND_Y);
  px(g, "#3a3024", 0, GROUND_Y, LW, 3);
  rocks(g, 21, GROUND_Y + 4, LH - 4, "#4a4034", "#6a5a48", 16);
  void t;
}

/** The hero lands on a spiked wall of the maze: the body lies across the spikes, a leaf drifts down, the spirit rises. */
function drawSpikeWall(g: G, t: number) {
  // The dark corridor behind: old stone and a faint torch glow.
  px(g, "#0d0b10", 0, 0, LW, LH);
  for (let y = 0; y < 62; y += 8) for (let x = ((y / 8) % 2) * 8; x < LW; x += 16) px(g, "#18141c", x, y, 15, 7);
  const glow = 0.12 + Math.sin(t * 5) * 0.03;
  g.globalAlpha = glow;
  px(g, "#ffb050", 150, 8, 30, 34);
  g.globalAlpha = 1;
  px(g, "#4a3020", 163, 20, 3, 12);
  px(g, "#ffc060", 162, 16, 5, 5);
  px(g, "#ff8a30", 163, 17, 3, 3);
  // The dirt floor behind the wall.
  px(g, "#3a2f22", 0, 60, LW, 10);
  rocks(g, 11, 61, 68, "#2c2418", "#4a3c2a", 24);
  // The body falls in and settles across the spike tips.
  const drop = ease(seg(t, 0.2, 0.9));
  const bounce = t > 0.9 ? Math.sin(seg(t, 0.9, 1.5) * Math.PI) * (1 - seg(t, 0.9, 1.5)) * 5 : 0;
  const bx = 54;
  const by = -20 + (63 + 20) * drop - bounce;
  const bodyFade = seg(t, 3.4, 4.6);
  g.save();
  g.translate(bx, by);
  g.scale(2.2, 2.2);
  drawBody(g, 0, 0, bodyFade);
  g.restore();
  // The wall: a stone slab with iron spikes along its top. The spikes under the body poke up in front of it.
  px(g, "#5a5240", 0, 70, LW, 38);
  for (let y = 70; y < LH; y += 8) for (let x = ((y / 8) % 2) * 9; x < LW; x += 18) px(g, "#6c6450", x, y, 17, 1);
  px(g, "#3b3627", 0, 70, LW, 3);
  px(g, "#7a7258", 0, 73, LW, 1);
  const spike = (x: number, lit: boolean) => {
    for (let y = 0; y < 14; y++) px(g, lit ? "#e0e4ec" : "#aeb2bc", x - Math.floor(y / 5), 56 + y, 1 + Math.floor(y / 2.5), 1);
    px(g, "#6a6e78", x + 1, 58, 1, 12);
  };
  for (let x = 5; x < LW; x += 10) spike(x, false);
  // Three spikes come up through the body.
  if (t > 0.95) for (const x of [65, 75, 85]) for (let y = 0; y < 7; y++) px(g, "#d4d8e0", x - Math.floor(y / 4), 56 + y - 4, 1 + Math.floor(y / 3), 1);
  // A few leaves drift down.
  for (let i = 0; i < 4; i++) {
    const k = (t * 0.25 + i * 0.27) % 1;
    px(g, i % 2 ? "#a06a2a" : "#7a8a3a", 20 + i * 44 + Math.sin(t * 2 + i) * 6, k * 62, 3, 2);
  }
  const spirit = seg(t, 3.4, 5.2);
  big(g, 110 + Math.sin(t * 2) * 3, 56 - spirit * 40, () => drawSpirit(g, 0, 0, spirit * (1 - seg(t, 5, 6))));
  const dark = Math.max(1 - seg(t, 0, 0.5), seg(t, 5, DEATH_TIME));
  if (dark > 0) {
    g.globalAlpha = dark;
    px(g, "#000", 0, 0, LW, LH);
    g.globalAlpha = 1;
  }
}

/**
 * The hero steps on the leaves and they give way: a cross-section of the pit, with the hero falling through the cover
 * onto the iron spikes at the bottom. In the Money maze the pit is full of gold coins; each maze's pit holds its own treasure.
 */
function drawPit(g: G, t: number, variant: "money" | "lust" | "dopamine" | "sloth" | "rage" = "money") {
  // Dusk sky above, the ground cut away below.
  px(g, "#3a2a3e", 0, 0, LW, 14);
  px(g, "#7a4a4a", 0, 10, LW, 6);
  px(g, "#2a2218", 0, 16, LW, LH - 16);
  rocks(g, 17, 18, LH - 2, "#3a3024", "#5a4a36", 60);
  // The pit: a shaft in the dirt.
  px(g, "#0e0a08", 62, 16, 68, LH - 16);
  for (let y = 16; y < LH; y += 3) {
    px(g, "#4a3a28", 60 - (y % 6 === 0 ? 1 : 0), y, 2, 3);
    px(g, "#4a3a28", 130 + (y % 6 === 0 ? 0 : 1), y, 2, 3);
  }
  // Gold coins in heaps all across the bottom, round the spikes.
  const gold = (x: number, y: number, k: number) => {
    if (variant === "money") {
      px(g, "#8a6414", x, y + 1, 5, 2);
      px(g, k % 2 ? "#f0c040" : "#ffd860", x, y, 5, 2);
      px(g, "#fff0a0", x + 1, y, 2, 1);
    } else if (variant === "lust") {
      // Rose petals, hearts and scraps of lace.
      const c = ["#e0407a", "#ff7ab0", "#a02050", "#ffc0d8"][k % 4];
      if (k % 5 === 0) {
        px(g, "#ff5a96", x, y, 2, 2);
        px(g, "#ff5a96", x + 3, y, 2, 2);
        px(g, "#ff5a96", x, y + 1, 5, 2);
        px(g, "#ff5a96", x + 1, y + 3, 3, 1);
      } else if (k % 5 === 1) {
        px(g, "#f4e8f0", x, y, 5, 1);
        px(g, "#f4e8f0", x + 1, y + 1, 1, 1);
        px(g, "#f4e8f0", x + 3, y + 1, 1, 1);
      } else {
        px(g, c, x, y, 5, 2);
        px(g, "#fff", x + 1, y, 1, 1);
      }
    } else if (variant === "dopamine") {
      // Gems, sweets and glowing pills.
      const c = ["#33ffe0", "#ff44d0", "#ffe040", "#6a8aff", "#7aff5a"][k % 5];
      if (k % 3 === 0) {
        px(g, c, x + 1, y, 3, 1);
        px(g, c, x, y + 1, 5, 2);
        px(g, c, x + 1, y + 3, 3, 1);
        px(g, "#fff", x + 1, y + 1, 1, 1);
      } else px(g, c, x, y, 5, 3);
      px(g, "rgba(255,255,255,0.8)", x + 3, y, 1, 1);
    } else if (variant === "sloth") {
      // Soft green cushions and leaves.
      px(g, ["#6a8a3a", "#8aa050", "#4a6a2a", "#a0b060"][k % 4], x, y, 7, 3);
      px(g, "#c0d080", x + 1, y, 4, 1);
      if (k % 4 === 0) px(g, "#e8dcc0", x + 5, y - 1, 1, 2);
    } else {
      // Glowing embers and cinders.
      px(g, ["#e05020", "#ff8030", "#601a10", "#ffb040"][k % 4], x, y, 4, 2);
      if (k % 3 === 0) px(g, "#ffe080", x + 1, y, 2, 1);
    }
  };
  for (let i = 0; i < 70; i++) {
    const x = 64 + hash(i, 1, 90) * 60;
    const heap = 1 - Math.abs(x - 96) / 40;
    gold(Math.round(x), 90 + Math.floor(hash(i, 2, 90) * 12) - Math.round(Math.max(0, heap) * 4), i);
  }
  const glint = (i: number) => {
    const k = (t * 1.4 + i * 0.31) % 1;
    if (k < 0.12) {
      const x = 68 + hash(i, 3, 90) * 54;
      const y = 86 + hash(i, 4, 90) * 14;
      px(g, "#fff", x, y - 1, 1, 3);
      px(g, "#fff", x - 1, y, 3, 1);
    }
  };
  for (let i = 0; i < 9; i++) glint(i);
  if (variant === "rage") {
    g.globalAlpha = 0.18 + Math.sin(t * 8) * 0.05;
    px(g, "#ff5020", 62, 70, 68, 40);
    g.globalAlpha = 1;
  }
  // The hero falls through the cover and lands across the spikes.
  const fall = seg(t, 0.35, 1.5);
  const landed = fall >= 1;
  const hy = -14 + (72 - -14) * (fall * fall);
  if (!landed) {
    g.save();
    g.translate(96, hy);
    g.scale(1.6, 1.6);
    drawPerson(g, LOOKS.hero, 0, 0, 1, 1, 0);
    g.restore();
  } else {
    g.save();
    g.translate(80, 86);
    g.scale(2, 2);
    drawBody(g, 0, 0, seg(t, 3.4, 4.6));
    g.restore();
  }
  // The iron spikes, points up, standing among the coins.
  for (let x = 66; x < 128; x += 8) for (let y = 0; y < 14; y++) px(g, "#c4c8d2", x - Math.floor(y / 5), 82 + y, 1 + Math.floor(y / 2.5), 1);
  // The leaf cover, torn through where the hero fell, drifting down after him.
  const cover = (x: number, y: number, k: number) => px(g, ["#a06a2a", "#7a8a3a", "#8c5a24", "#b08a30"][k % 4], x, y, 4, 2);
  if (t < 0.4) for (let x = 62; x < 130; x += 3) cover(x, 14 + (x % 2), x);
  else {
    for (let x = 62; x < 82; x += 3) cover(x, 14 + (x % 2), x);
    for (let x = 112; x < 130; x += 3) cover(x, 14 + (x % 2), x);
    for (let i = 0; i < 14; i++) {
      const k = Math.min(1, Math.max(0, (t - 0.4 - i * 0.05) / 2.2));
      if (k < 1) cover(Math.round(84 + hash(i, 5, 91) * 28 + Math.sin(t * 3 + i) * 4), Math.round(14 + k * 70), i);
    }
  }
  // The spirit leaves the pit.
  const spirit = seg(t, 3.4, 5.2);
  big(g, 96 + Math.sin(t * 2) * 3, 74 - spirit * 60, () => drawSpirit(g, 0, 0, spirit * (1 - seg(t, 5, 6))));
  const dark = Math.max(1 - seg(t, 0, 0.5), seg(t, 5, DEATH_TIME));
  if (dark > 0) {
    g.globalAlpha = dark;
    px(g, "#000", 0, 0, LW, LH);
    g.globalAlpha = 1;
  }
}

// ------------------------------------------------------------------ the five ball deaths

type BallKind = "money" | "lust" | "dopamine" | "sloth" | "rage";
const GY = 82; // the floor of the maze corridor

function bgMazeCorridor(g: G, t: number, kind: BallKind) {
  const tint: Record<BallKind, [string, string, string, string]> = {
    money: ["#0d0b10", "#1a161e", "#3a2f22", "#ffb050"],
    lust: ["#14090f", "#2a1320", "#4a2a36", "#ff6aa8"],
    dopamine: ["#0a0d18", "#161c30", "#34405a", "#6affe0"],
    sloth: ["#0c110a", "#18221a", "#3e4a2c", "#a0c860"],
    rage: ["#140806", "#2a1210", "#4a2a20", "#ff6030"],
  };
  const [bg, brick, floor, glow] = tint[kind];
  px(g, bg, 0, 0, LW, LH);
  for (let y = 0; y < 70; y += 8) for (let x = ((y / 8) % 2) * 8; x < LW; x += 16) px(g, brick, x, y, 15, 7);
  g.globalAlpha = 0.1 + Math.sin(t * 5) * 0.03;
  px(g, glow, 150, 6, 36, 40);
  g.globalAlpha = 1;
  px(g, "#4a3020", 166, 20, 3, 12);
  px(g, glow, 165, 15, 5, 5);
  px(g, floor, 0, 70, LW, LH - 70);
  px(g, "rgba(0,0,0,0.25)", 0, 70, LW, 2);
  rocks(g, 21, 72, LH - 3, "#241c14", "#4a3c2a", 26);
}

/** The hero standing, or flat on the floor. */
function heroAt(g: G, x: number, flat: number, face: number, t: number) {
  g.save();
  g.translate(Math.round(x), GY);
  g.scale(2.4, 2.4 * (1 - flat * 0.88));
  drawPerson(g, LOOKS.hero, 0, 0, face, Math.floor(t * 4) % 2, 0);
  g.restore();
}

function drawBallDeath(g: G, t: number, kind: BallKind) {
  bgMazeCorridor(g, t, kind);
  const R = 22;
  const HX = 56;
  let ballX = 260;
  let flat = 0;
  let hero = true;
  let roll = 0;
  const hit = kind === "sloth" ? 3.0 : kind === "lust" ? 2.6 : 1.9;
  const start = 0.3;
  // The approach: from the right, at a different pace for each ball.
  const a = ease(seg(t, start, hit));
  const lin = seg(t, start, hit);
  const prog = kind === "sloth" ? lin : kind === "dopamine" ? lin : a;
  ballX = 250 + (HX + 6 - 250) * prog;
  // After the hit it carries on to the left (or the sloth settles on the hero).
  const after = seg(t, hit, hit + 1.4);
  if (kind !== "sloth" && kind !== "lust") ballX = HX + 6 - after * 120;
  roll = (250 - ballX) * 1.1;
  let ballY = GY;
  if (kind === "lust") {
    // Bounces: three hops that get closer, the last comes down on him.
    const k = seg(t, start, hit);
    const hopN = k * 3;
    const f = hopN % 1;
    ballY = GY - Math.sin(f * Math.PI) * (30 - Math.floor(hopN) * 6);
    roll = hopN * Math.PI * 6;
    ballX = 250 + (HX + 6 - 250) * k;
    const post = seg(t, hit, hit + 1.5);
    ballY -= Math.sin(post * Math.PI * 2) * 6 * (1 - post);
    ballX = HX + 6 + post * 80;
    if (t >= hit) ballY = GY - Math.abs(Math.sin(post * Math.PI * 3)) * 12 * (1 - post);
  }
  const struck = t >= hit;
  if (struck) flat = ease(seg(t, hit, hit + 0.25));
  if (kind === "sloth" && struck) {
    // The sloth ball settles slowly on top of the flat hero and the sloth falls asleep.
    ballX = HX + 6 + Math.max(0, 10 - (t - hit) * 10);
  }
  // The body.
  const standing = !struck || flat < 1;
  if (hero && t < hit + 0.25) {
    // The hero turns to look and cringes; the dopamine hero stares, spellbound.
    const face = 1;
    heroAt(g, HX, flat, face, kind === "dopamine" ? 0 : t);
    if (kind === "dopamine" && !struck) {
      // Swirling eyes: a little rainbow whirl above his head.
      const cols = ["#ff3a6a", "#ffee3a", "#3aee8a", "#3ab4ff", "#a45aff"];
      for (let i = 0; i < 5; i++) {
        const aa = t * 6 + i * 1.25;
        px(g, cols[i], HX + Math.cos(aa) * 6 - 1, GY - 42 + Math.sin(aa) * 2, 2, 2);
      }
    }
    if (kind === "lust" && !struck) for (let i = 0; i < 3; i++) px(g, "#ff5a96", HX - 8 + i * 8, GY - 46 - ((t * 14 + i * 5) % 10), 3, 3);
  } else {
    // Flat in the dirt: the hero lies pressed to the floor.
    g.save();
    g.translate(HX - 12, GY);
    g.scale(1.9, 1.9);
    drawBody(g, 0, 0, seg(t, 3.4, 4.6));
    g.restore();
  }
  void standing;
  // The ball itself (and any helpers belonging to it).
  const rollNow = roll;
  if (kind === "rage") {
    // Flames lick the floor behind it.
    for (let i = 0; i < 6; i++) px(g, i % 2 ? "#ff8a20" : "#ffd050", ballX + 14 + i * 5, GY - 3 - ((t * 20 + i * 3) % 5), 3, 3);
  }
  drawBallOf(g, kind, ballX, ballY, R, rollNow, t);
  // What the impact does.
  if (struck) {
    const p = t - hit;
    if (kind === "money") {
      // Pockets burst: coins fly up in arcs and land all round.
      for (let i = 0; i < 18; i++) {
        const vx = (hash(i, 1, 55) - 0.3) * 60;
        const vy = 40 + hash(i, 2, 55) * 40;
        const x = HX + vx * p * 0.8;
        const y = GY - 10 - (vy * p - 60 * p * p);
        if (y < GY - 1 && p < 2.2) {
          px(g, "#8a6414", x, y + 1, 4, 2);
          px(g, "#ffd860", x, y, 4, 2);
        } else if (p >= 2.2) {
          px(g, "#8a6414", x, GY - 1, 4, 2);
          px(g, "#ffd860", x, GY - 2, 4, 2);
        }
      }
    } else if (kind === "lust") {
      for (let i = 0; i < 8; i++) {
        const k = (p * 0.5 + i * 0.125) % 1;
        px(g, i % 2 ? "#ff5a96" : "#ffb0d0", HX - 14 + i * 5 + Math.sin(t * 4 + i) * 3, GY - 12 - k * 40, 3, 3);
        px(g, i % 2 ? "#ff5a96" : "#ffb0d0", HX - 15 + i * 5 + Math.sin(t * 4 + i) * 3, GY - 13 - k * 40, 1, 1);
      }
    } else if (kind === "dopamine") {
      const cols = ["#ff3a6a", "#ffb02a", "#ffee3a", "#3aee8a", "#3ab4ff", "#a45aff"];
      for (let i = 0; i < 26; i++) {
        const ang = hash(i, 1, 66) * Math.PI * 2;
        const sp = 20 + hash(i, 2, 66) * 50;
        const x = HX + Math.cos(ang) * sp * Math.min(p, 1.2);
        const y = GY - 10 - Math.abs(Math.sin(ang)) * sp * Math.min(p, 1.2) + 30 * p * p;
        if (y < GY) px(g, cols[i % 6], x, y, 2, 2);
      }
    } else if (kind === "sloth") {
      // Zzz over the sleeping sloth.
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.4 + i * 0.33) % 1;
        px(g, "#e8f0ff", ballX + 12 + i * 4, GY - 44 - k * 16, 3, 1);
        px(g, "#e8f0ff", ballX + 13 + i * 4, GY - 43 - k * 16, 1, 1);
        px(g, "#e8f0ff", ballX + 12 + i * 4, GY - 42 - k * 16, 3, 1);
      }
    } else if (kind === "rage") {
      // He burns: flames over the body, then only embers and ash.
      const burn = 1 - seg(t, hit + 1.2, hit + 2.8);
      for (let i = 0; i < 10; i++) {
        const h = 8 + hash(i, 3, 77) * 12;
        const fl = (Math.sin(t * 14 + i * 1.7) + 1) * 0.5;
        const hh = h * burn * (0.6 + fl * 0.5);
        if (hh > 1) {
          px(g, "#ff5a10", HX - 22 + i * 4, GY - hh, 3, hh);
          px(g, "#ffd050", HX - 21 + i * 4, GY - hh * 0.6, 1, hh * 0.6);
        }
      }
      for (let i = 0; i < 6; i++) {
        const k = (t * 0.9 + i * 0.17) % 1;
        px(g, "#ffb040", HX - 18 + i * 7 + Math.sin(t * 5 + i) * 2, GY - 12 - k * 30, 1, 1);
      }
    }
  }
  // The spirit rises.
  const spirit = seg(t, 3.4, 5.2);
  big(g, 56 + Math.sin(t * 2) * 3, 74 - spirit * 60, () => drawSpirit(g, 0, 0, spirit * (1 - seg(t, 5, 6))));
  const dark = Math.max(1 - seg(t, 0, 0.5), seg(t, 5, DEATH_TIME));
  if (dark > 0) {
    g.globalAlpha = dark;
    px(g, "#000", 0, 0, LW, LH);
    g.globalAlpha = 1;
  }
}

function drawScene(g: G, kind0: DeathKind, t: number) {
  if (kind0 === "pit" || kind0 === "pitLust" || kind0 === "pitDopamine" || kind0 === "pitSloth" || kind0 === "pitRage") {
    drawPit(g, t, kind0 === "pit" ? "money" : (kind0.slice(3).toLowerCase() as "lust" | "dopamine" | "sloth" | "rage"));
    return;
  }
  if (kind0 === "ball" || kind0 === "ballLust" || kind0 === "ballDopamine" || kind0 === "ballSloth" || kind0 === "ballRage") {
    drawBallDeath(g, t, kind0 === "ball" ? "money" : (kind0.slice(4).toLowerCase() as BallKind));
    return;
  }
  if (kind0 === "spikes") {
    drawSpikeWall(g, t);
    return;
  }
  // The maze deaths are played out in the dark, like the canyon floor.
  const kind: DeathKind = kind0 === "ball" ? "floor" : kind0;
  if (kind === "freddyBox") {
    drawFreddyBox(g, t);
    return;
  }
  const plain = kind === "snake" || kind === "bears";
  const bodyX = 66;
  const by = plain ? 92 : 90;
  const gy = plain ? 86 : 82;
  const spirit = seg(t, 3.4, 5.2);

  if (kind === "wall") bgWall(g, t);
  else if (kind === "floor") bgFloor(g, t);
  else if (kind === "bears") bgHills(g, t);
  else bgPlain(g, t, false);

  big(g, bodyX, by, () => drawBody(g, 0, 0, seg(t, 3.4, 4.6)));

  if (kind === "wall") {
    // wraiths drift down the cliffs, crows land on the stones
    const wr: Guest[] = [
      { x: 40, from: 20, at: 0.3 },
      { x: 150, from: 175, at: 0.7 },
      { x: 100, from: 96, at: 1.1 },
    ];
    for (let i = 0; i < wr.length; i++) {
      const gu = wr[i];
      const k = ease(seg(t, gu.at, gu.at + 1.6));
      big(g, arrive(t, gu), gy - 8 - (1 - k) * 50 - (i === 2 ? 14 : 0), () => drawWraith(g, 0, 0, t, i));
    }
    big(g, 20, gy + 14, () => drawCrow(g, 0, 0, 1, t, 1));
    big(g, 168, gy + 12, () => drawCrow(g, 0, 0, -1, t, 2));
    if (t > 1.4) big(g, 30 + ((t - 1.4) * 9) % 8, gy + 18, () => drawCrow(g, 0, 0, 1, t, 3));
  } else if (kind === "floor") {
    const sk: Guest[] = [
      { x: 36, from: -20, at: 0.3 },
      { x: 118, from: 215, at: 0.6 },
    ];
    const gb: Guest[] = [
      { x: 14, from: -30, at: 0.9 },
      { x: 150, from: 225, at: 1.1 },
    ];
    for (let i = 0; i < sk.length; i++) big(g, arrive(t, sk[i]), gy, () => drawSkeleton(g, 0, 0, i === 0 ? 1 : -1, t, i));
    for (let i = 0; i < gb.length; i++) big(g, arrive(t, gb[i]), gy + 4, () => drawGoblin(g, 0, 0, i === 0 ? 1 : -1, t, i));
    big(g, 92, gy - 14 - (1 - ease(seg(t, 0.4, 2.2))) * 50, () => drawWraith(g, 0, 0, t, 1, ease(seg(t, 0.4, 1.4)) * 0.85));
  } else if (kind === "bears") {
    // three bears lumber in, circle the body and sniff it over
    const bs: Guest[] = [
      { x: 104, from: 215, at: 0.3 },
      { x: 38, from: -30, at: 0.7 },
      { x: 138, from: 230, at: 1.2 },
    ];
    for (let i = 0; i < bs.length; i++) {
      const sway = t > bs[i].at + 1.6 ? Math.sin(t * 0.9 + i * 2) * 4 : 0;
      big(g, arrive(t, bs[i]) + sway, gy + 2 + (i === 1 ? 4 : 0), () => drawBear(g, 0, 0, i === 1 ? 1 : -1, t, i));
    }
    // an upright bear roars at the sky
    if (t > 2) {
      const k = ease(seg(t, 2, 2.6));
      big(g, 168, gy - 12 * (1 - k), () => drawBear(g, 0, 0, -1, t, 5));
    }
  } else {
    // the plain: flying snakes circle and dive on the body, a wraith watches
    for (let i = 0; i < 4; i++) {
      const a = t * (1.1 + i * 0.12) + i * 1.6;
      const swoop = ease(seg(t, 0.4 + i * 0.35, 2.6 + i * 0.35)) * 24 + Math.sin(t * 3 + i) * 2;
      const sx = bodyX + 12 + Math.cos(a) * (30 + i * 9);
      const sy = by - 44 + Math.sin(a * 0.8) * 8 + swoop;
      const dir = -Math.sin(a) >= 0 ? 1 : -1;
      big(g, sx, sy, () => drawFlyer(g, 0, 0, t, dir, i));
    }
    if (t > 0.8) big(g, 122, 80 - (1 - ease(seg(t, 0.8, 2.4))) * 30, () => drawWraith(g, 0, 0, t, 3, ease(seg(t, 0.8, 1.8)) * 0.8));
  }

  big(g, bodyX + 18 + Math.sin(t * 2) * 3, by - 14 - spirit * 40, () => drawSpirit(g, 0, 0, spirit * (1 - seg(t, 5, 6))));

  // fade in at the start, to black at the end
  const dark = Math.max(1 - seg(t, 0, 0.5), seg(t, 5, DEATH_TIME));
  if (dark > 0) {
    g.globalAlpha = dark;
    px(g, "#000", 0, 0, LW, LH);
    g.globalAlpha = 1;
  }
}
