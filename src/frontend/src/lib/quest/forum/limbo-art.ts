/** The bus stop of Limbo: a shelter, a bench, a road, and a bus that comes. Drawn in a 256 x 144 picture. */
import { LOOKS, drawPerson } from "./art";
import type { TimeOfDay } from "./scene";

type G = CanvasRenderingContext2D;
export const LIMBO_W = 256;
export const LIMBO_H = 144;
const px = (g: G, c: string, x: number, y: number, w: number, h: number) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};

/** Where things are, for the bubbles. */
export const SEAT = { hero: { x: 104, feet: 101 }, lady: { x: 142, feet: 101 } };
/** The bus's left edge when it has stopped: its door (47 from the left edge) is then in front of the hero. */
export const BUS_STOP_LEFT = 57;

const SKY: Record<TimeOfDay, [string, string, string, string]> = {
  dawn: ["#6a78b8", "#d8909a", "#f4c090", "#f8d8a0"],
  midday: ["#5aa8e8", "#86c4f0", "#b4e0f8", "#d8f0fc"],
  dusk: ["#3a2a3e", "#6a3f48", "#a8654a", "#e8c070"],
  night: ["#070914", "#0e1226", "#161c38", "#1e2646"],
};

function sky(g: G, tod: TimeOfDay, t: number) {
  const [a, b, c, d] = SKY[tod];
  px(g, a, 0, 0, LIMBO_W, 26);
  px(g, b, 0, 26, LIMBO_W, 20);
  px(g, c, 0, 46, LIMBO_W, 16);
  px(g, d, 0, 62, LIMBO_W, 30);
  if (tod === "night") {
    for (let i = 0; i < 40; i++) {
      const x = (i * 97) % LIMBO_W;
      const y = (i * 53) % 60;
      px(g, Math.sin(t * 2 + i) > 0.6 ? "#fff" : "#9aa4d8", x, y, 1, 1);
    }
    px(g, "#e8ecff", 206, 14, 12, 12);
    px(g, "#0e1226", 210, 12, 10, 12);
  } else if (tod === "midday") {
    px(g, "#fff8d8", 206, 12, 12, 12);
    const cx = (t * 3) % (LIMBO_W + 60) - 30;
    px(g, "#f4fbff", cx, 20, 30, 6);
    px(g, "#f4fbff", cx + 6, 16, 18, 6);
  } else {
    px(g, tod === "dawn" ? "#fff0b0" : "#ffcf70", 30, 66, 14, 14);
    px(g, tod === "dawn" ? "#f8d890" : "#e8a850", 28, 70, 18, 8);
  }
}

function backdrop(g: G, tod: TimeOfDay) {
  const dark = tod === "night" ? "#0a0d1c" : tod === "dusk" ? "#2a1f32" : tod === "dawn" ? "#4a4468" : "#6a7a98";
  const mid = tod === "night" ? "#10142a" : tod === "dusk" ? "#3a2a3e" : tod === "dawn" ? "#5a5278" : "#7a8aa8";
  // A far, empty town: low roofs and a church spire, no windows lit.
  for (let i = 0; i < 12; i++) {
    const x = i * 22 - 6;
    const h = 14 + ((i * 7) % 5) * 4;
    px(g, i % 2 ? dark : mid, x, 92 - h, 20, h);
    px(g, i % 2 ? mid : dark, x + 2, 90 - h, 16, 2);
  }
  px(g, dark, 216, 54, 8, 40);
  px(g, dark, 218, 46, 4, 8);
  px(g, dark, 219, 40, 2, 6);
  // Lamp posts along the pavement.
  for (const x of [18, 232]) {
    px(g, "#2a2a32", x, 66, 2, 30);
    px(g, "#2a2a32", x - 3, 64, 8, 2);
  }
}

function lampGlow(g: G, tod: TimeOfDay, t: number) {
  if (tod !== "night" && tod !== "dusk") return;
  const flick = 0.55 + Math.sin(t * 9) * 0.04 + (Math.sin(t * 1.3) > 0.97 ? -0.3 : 0);
  for (const x of [18, 232]) {
    g.globalAlpha = (tod === "night" ? 0.26 : 0.14) * flick;
    px(g, "#ffd88a", x - 14, 62, 30, 38);
    g.globalAlpha = 1;
    px(g, "#ffe8a8", x - 2, 64, 6, 2);
  }
}

function ground(g: G) {
  px(g, "#7a7a82", 0, 92, LIMBO_W, 26);
  px(g, "#8e8e96", 0, 92, LIMBO_W, 2);
  for (let x = 0; x < LIMBO_W; x += 16) px(g, "#6a6a72", x, 104 + ((x / 16) % 2) * 3, 15, 1);
  px(g, "#b8b8c0", 0, 118, LIMBO_W, 3); // the kerb
  px(g, "#4a4a54", 0, 121, LIMBO_W, 23);
  for (let x = 6; x < LIMBO_W; x += 34) px(g, "#d8d8a0", x, 134, 18, 2);
  px(g, "#3a3a44", 0, 121, LIMBO_W, 1);
}

function shelter(g: G, tod: TimeOfDay) {
  const glass = tod === "night" ? "rgba(120,160,220,0.14)" : "rgba(180,220,255,0.2)";
  // Back panel and glass.
  px(g, glass, 74, 38, 134, 56);
  px(g, "rgba(255,255,255,0.12)", 86, 40, 3, 52);
  px(g, "rgba(255,255,255,0.1)", 150, 40, 5, 52);
  // Posts.
  px(g, "#3a4a52", 72, 34, 4, 62);
  px(g, "#3a4a52", 206, 34, 4, 62);
  px(g, "#56666e", 72, 34, 1, 62);
  px(g, "#56666e", 206, 34, 1, 62);
  // Roof.
  px(g, "#2c3a40", 66, 28, 150, 6);
  px(g, "#4a5c64", 66, 28, 150, 2);
  px(g, "#1c262a", 66, 34, 150, 2);
  // The notice board and the timetable on the glass.
  px(g, "#e8e0c8", 176, 48, 20, 26);
  px(g, "#3a4a52", 176, 48, 20, 3);
  for (let i = 0; i < 5; i++) px(g, "#8a8470", 179, 54 + i * 4, 14, 1);
}

function sign(g: G, t: number) {
  // The bus stop pole, with its sign: a round blue disc and a small board with the name.
  px(g, "#3a3a44", 228, 54, 3, 64);
  g.fillStyle = "#2a6ac0";
  g.beginPath();
  g.arc(229.5, 52, 8, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#fff";
  g.lineWidth = 1;
  g.beginPath();
  g.arc(229.5, 52, 6.5, 0, Math.PI * 2);
  g.stroke();
  px(g, "#fff", 225, 50, 9, 4);
  px(g, "#2a6ac0", 226, 51, 7, 2);
  px(g, "#fff", 226, 51, 2, 2);
  px(g, "#e8e0c8", 218, 62, 24, 8);
  px(g, "#3a3a44", 220, 64, 20, 1);
  px(g, "#3a3a44", 220, 67, 14, 1);
  void t;
}

function bench(g: G, tod: TimeOfDay) {
  const wood = tod === "night" ? "#4a3626" : "#8a6038";
  const hi = tod === "night" ? "#5e4630" : "#a87a48";
  // Back rest, behind the people.
  px(g, "#2c241c", 90, 72, 70, 2);
  for (const y of [74, 78]) {
    px(g, wood, 90, y, 70, 3);
    px(g, hi, 90, y, 70, 1);
  }
  px(g, "#2c241c", 90, 72, 3, 16);
  px(g, "#2c241c", 157, 72, 3, 16);
}

function benchFront(g: G, tod: TimeOfDay) {
  const wood = tod === "night" ? "#4a3626" : "#8a6038";
  const hi = tod === "night" ? "#5e4630" : "#a87a48";
  px(g, "rgba(0,0,0,0.3)", 88, 100, 76, 3);
  px(g, wood, 88, 86, 74, 4);
  px(g, hi, 88, 86, 74, 1);
  px(g, "#241a14", 88, 90, 74, 1);
  for (const x of [92, 154]) px(g, "#241a14", x, 90, 3, 11);
}

function figure(g: G, look: keyof typeof LOOKS, x: number, feet: number, face: number, t: number, extra?: () => void) {
  g.save();
  g.translate(Math.round(x), feet);
  g.scale(2.3, 2.3);
  // Seated: no walking step, a slight breathing.
  drawPerson(g, LOOKS[look], 0, 0, face, 0, Math.round(Math.sin(t * 1.6) * 0.4));
  extra?.();
  g.restore();
}

function ladyDetails(g: G) {
  // A small bun, a shawl and a handbag on her knee, and a walking stick against the bench.
  px(g, "#d8d8de", -2, -15, 5, 3);
  px(g, "#c4c4cc", -1, -16, 3, 1);
  px(g, "#9a5aa0", -5, -9, 10, 2);
  px(g, "#5a3a22", 6, -5, 4, 3);
  px(g, "#7a5a32", 6, -6, 4, 1);
}

/** The whole scene. `busX` is the bus's left edge; `door` 0..1 how far the door is open; `hero` is where the hero sits (null once he has boarded). */
export interface LimboFrame {
  t: number;
  tod: TimeOfDay;
  busX: number | null;
  door: number;
  hero: { x: number; feet: number; seated: boolean } | null;
  fade: number;
}

export function drawLimbo(g: G, f: LimboFrame) {
  g.imageSmoothingEnabled = false;
  sky(g, f.tod, f.t);
  backdrop(g, f.tod);
  ground(g);
  lampGlow(g, f.tod, f.t);
  sign(g, f.t);
  shelter(g, f.tod);
  bench(g, f.tod);
  figure(g, "oldlady", SEAT.lady.x, SEAT.lady.feet, -1, f.t, () => ladyDetails(g));
  if (f.hero?.seated) figure(g, "hero", SEAT.hero.x, SEAT.hero.feet, 1, f.t);
  benchFront(g, f.tod);
  if (f.hero && !f.hero.seated) {
    g.save();
    g.translate(Math.round(f.hero.x), Math.round(f.hero.feet));
    g.scale(2.3, 2.3);
    drawPerson(g, LOOKS.hero, 0, 0, 1, Math.floor(f.t * 6) % 2, 0);
    g.restore();
  }
  if (f.busX !== null) drawBus(g, f.busX, f.door, f.tod);
  // A little mist drifting along the road: this is not quite anywhere.
  g.globalAlpha = 0.12;
  for (let i = 0; i < 4; i++) px(g, "#e8ecff", ((f.t * 5 + i * 70) % (LIMBO_W + 80)) - 60, 112 + i * 6, 70, 5);
  g.globalAlpha = 1;
  if (f.fade > 0) {
    g.globalAlpha = f.fade;
    px(g, "#000", 0, 0, LIMBO_W, LIMBO_H);
    g.globalAlpha = 1;
  }
}

function drawBus(g: G, x: number, door: number, tod: TimeOfDay) {
  const y = 100; // top of the bus
  const lit = tod === "night" || tod === "dusk";
  px(g, "rgba(0,0,0,0.35)", x + 2, y + 45, 150, 3);
  px(g, "#d8d4c0", x, y, 150, 44);
  px(g, "#f0ecd8", x, y, 150, 3);
  px(g, "#2a6a8a", x, y + 28, 150, 6);
  px(g, "#1e4a62", x, y + 34, 150, 2);
  px(g, "#b8b4a0", x, y + 38, 150, 6);
  // The destination board.
  px(g, "#101418", x + 8, y + 3, 48, 8);
  px(g, "#ffb030", x + 11, y + 6, 12, 1);
  px(g, "#ffb030", x + 11, y + 8, 22, 1);
  // Windows, lit from inside at dusk and night.
  for (let i = 0; i < 6; i++) {
    const wx = x + 58 + i * 15;
    px(g, "#2a3a44", wx, y + 6, 12, 18);
    px(g, lit ? "#f4d890" : "#a8d4ec", wx + 1, y + 7, 10, 16);
    px(g, "rgba(255,255,255,0.3)", wx + 1, y + 7, 3, 16);
  }
  // The door (it opens as it stops): glass folds back and a dark doorway shows.
  const dx = x + 38;
  px(g, "#2a3a44", dx, y + 6, 18, 36);
  px(g, "#101418", dx + 1, y + 7, 16, 35);
  if (door < 1) {
    const w = Math.round(8 * (1 - door));
    px(g, lit ? "#f4d890" : "#a8d4ec", dx + 1, y + 7, w, 34);
    px(g, lit ? "#f4d890" : "#a8d4ec", dx + 17 - w, y + 7, w, 34);
  } else px(g, "#2a2018", dx + 1, y + 38, 16, 4);
  // Wheels.
  for (const wx of [x + 22, x + 120]) {
    px(g, "#14141a", wx, y + 34, 18, 12);
    px(g, "#4a4a54", wx + 5, y + 38, 8, 6);
  }
  // Lights.
  px(g, lit ? "#fff0a0" : "#e8e0c0", x, y + 30, 3, 4);
  px(g, "#c03030", x + 147, y + 30, 3, 4);
}
