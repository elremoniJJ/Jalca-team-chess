import { LOOKS, drawPerson, type Ctx } from "./art";

export const AW = 320;
export const AH = 180;
/** Where the people stand (feet), in picture pixels, and how big they are drawn. */
export const SNASSY_AT = { x: 232, y: 150, s: 2.4 };
export const HERO_AT = { x: 78, y: 156, s: 2.4 };

function rnd(i: number) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** The clearing of the Armillaria at dusk: a great glowing honey fungus, Snassy the Warlock beside it, and the hero. */
export function drawArmillaria(g: Ctx, t: number, heroFace = 1) {
  g.imageSmoothingEnabled = false;
  // Sky.
  const sky = g.createLinearGradient(0, 0, 0, 110);
  sky.addColorStop(0, "#140f26");
  sky.addColorStop(1, "#3a2a4a");
  g.fillStyle = sky;
  g.fillRect(0, 0, AW, AH);
  for (let i = 0; i < 40; i++) {
    const tw = 0.5 + 0.5 * Math.sin(t * 1.5 + i);
    g.fillStyle = `rgba(255,240,200,${0.25 + 0.5 * tw})`;
    g.fillRect(Math.floor(rnd(i) * AW), Math.floor(rnd(i + 99) * 80), 1, 1);
  }
  // Far trees.
  for (let i = 0; i < 14; i++) {
    const x = i * 24 - 6 + rnd(i + 5) * 10;
    const h = 50 + rnd(i + 7) * 40;
    g.fillStyle = "#0e1a1a";
    g.fillRect(x, 118 - h, 7, h);
    g.beginPath();
    g.arc(x + 3, 118 - h, 15, 0, Math.PI * 2);
    g.fill();
  }
  // Ground.
  g.fillStyle = "#1c2a1c";
  g.fillRect(0, 118, AW, AH - 118);
  g.fillStyle = "#26391f";
  for (let i = 0; i < 60; i++) g.fillRect(Math.floor(rnd(i + 200) * AW), 120 + Math.floor(rnd(i + 300) * 58), 2 + Math.floor(rnd(i) * 4), 1);
  // The great fungus: a pale honey-coloured stalk and a wide scalloped cap, glowing.
  const fx = 152, fy = 150;
  const glow = 0.55 + 0.25 * Math.sin(t * 1.2);
  const halo = g.createRadialGradient(fx, fy - 60, 8, fx, fy - 60, 100);
  halo.addColorStop(0, `rgba(255,200,90,${0.45 * glow})`);
  halo.addColorStop(1, "rgba(255,200,90,0)");
  g.fillStyle = halo;
  g.fillRect(fx - 110, fy - 170, 220, 220);
  g.fillStyle = "#d9c79a";
  g.fillRect(fx - 9, fy - 66, 18, 66);
  g.fillStyle = "#bba978";
  g.fillRect(fx + 3, fy - 66, 6, 66);
  g.fillStyle = "#8a6a3a";
  g.fillRect(fx - 10, fy - 44, 20, 3); // the ring on the stalk
  g.fillStyle = "#c8903a";
  g.beginPath();
  g.ellipse(fx, fy - 70, 62, 30, 0, Math.PI, 0);
  g.fill();
  g.fillStyle = "#e0ac52";
  g.beginPath();
  g.ellipse(fx - 8, fy - 76, 44, 18, 0, Math.PI, 0);
  g.fill();
  g.fillStyle = "#7a5420";
  for (let i = 0; i < 9; i++) g.fillRect(fx - 50 + i * 12 + (i % 2) * 3, fy - 88 + Math.abs(4 - i) * 4, 3, 2);
  g.fillStyle = "#a3722c";
  g.fillRect(fx - 62, fy - 70, 124, 3); // the rim
  // Small honey mushrooms in clusters.
  for (let c = 0; c < 6; c++) {
    const bx = [30, 44, 118, 196, 270, 290][c], by = [168, 172, 170, 172, 166, 174][c];
    for (let k = 0; k < 3; k++) {
      const x = bx + k * 5 - 4, y = by - (k % 2) * 3;
      g.fillStyle = "#d9c79a";
      g.fillRect(x, y - 5, 2, 5);
      g.fillStyle = "#c8903a";
      g.fillRect(x - 2, y - 8, 6, 3);
    }
  }
  // Drifting spores.
  for (let i = 0; i < 18; i++) {
    const px = (rnd(i + 40) * AW + t * (4 + rnd(i) * 6)) % AW;
    const py = 150 - ((t * (6 + rnd(i + 3) * 8) + rnd(i + 70) * 140) % 150);
    g.fillStyle = `rgba(255,214,120,${0.25 + 0.4 * rnd(i + 11)})`;
    g.fillRect(Math.floor(px), Math.floor(py), 1, 1);
  }
  // The people.
  const person = (at: { x: number; y: number; s: number }, look: keyof typeof LOOKS, face: number) => {
    g.save();
    g.translate(at.x, at.y);
    g.scale(at.s, at.s);
    drawPerson(g, LOOKS[look], 0, 0, face, 0, Math.round(Math.sin(t * 2 + at.x) * 0.4));
    g.restore();
  };
  person(SNASSY_AT, "snassy", -1);
  person(HERO_AT, "hero", heroFace);
}
