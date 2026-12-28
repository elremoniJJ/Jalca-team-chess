/** The two big pictures of ZackDS's quest: the crocodile eats the pair, and the crocodile gives the hook back. 480 x 270. */
import { LOOKS, drawPerson } from "../forum/art";

type G = CanvasRenderingContext2D;
export const ZW = 480;
export const ZH = 270;
export const CHOP_SECS = 6.5;
export const RETURN_SECS = 8;
const WATER_Y = 168;

const R = (g: G, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const ease = (k: number) => k * k * (3 - 2 * k);

function scenery(g: G, t: number, dusk = true) {
  const sky = g.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, dusk ? "#26324a" : "#4a7aa6");
  sky.addColorStop(1, dusk ? "#a88a64" : "#bcd6dc");
  g.fillStyle = sky;
  g.fillRect(0, 0, ZW, WATER_Y);
  g.fillStyle = "#3a3d32";
  for (let x = 0; x < ZW; x += 6) g.fillRect(x, 120 + Math.round(Math.sin(x / 29) * 7), 6, 50);
  // Dead trees on the far bank.
  g.fillStyle = "#1e1c18";
  for (const x of [40, 120, 410]) {
    g.fillRect(x, 96, 3, 40);
    g.fillRect(x - 8, 104, 8, 2);
    g.fillRect(x + 3, 110, 9, 2);
  }
  // Water.
  const w = g.createLinearGradient(0, WATER_Y, 0, ZH);
  w.addColorStop(0, "#3d6f78");
  w.addColorStop(1, "#12303a");
  g.fillStyle = w;
  g.fillRect(0, WATER_Y, ZW, ZH - WATER_Y);
  g.fillStyle = "rgba(190,220,225,.35)";
  for (let i = 0; i < 26; i++) {
    const ph = (t * 0.5 + i * 0.37) % 1;
    g.fillRect((i * 67) % 300, WATER_Y + 6 + ((i * 29) % 80) + Math.round(ph * 3), 10 + (i % 4) * 4, 1);
  }
  // The bank on the right.
  R(g, 262, WATER_Y - 6, ZW - 262, ZH - WATER_Y + 6, "#4a5a2e");
  R(g, 262, WATER_Y - 6, ZW - 262, 5, "#5a6c36");
  for (let i = 0; i < 40; i++) R(g, 266 + ((i * 53) % 210), WATER_Y + ((i * 17) % 90), 3, 1, "#3a4a24");
  R(g, 250, WATER_Y - 2, 14, 12, "#6a665a");
  R(g, 254, WATER_Y - 5, 8, 4, "#7a766a");
}

/** The crocodile's head, side view, snout to the left. (x, y) is the hinge. `open` in radians. */
function crocHead(g: G, x: number, y: number, open: number, scale: number, awake = true) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  const poly = (pts: [number, number][], c: string) => {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath();
    g.fill();
  };
  // Lower jaw first (behind), hinged at the origin.
  g.save();
  g.rotate(-open);
  poly([[0, 0], [-170, -2], [-176, 8], [-150, 18], [0, 24]], "#2f5a26");
  poly([[0, 14], [-168, 6], [-160, 14], [0, 24]], "#9a9a62");
  g.fillStyle = "#f4f0dc";
  for (let i = 0; i < 9; i++) {
    g.beginPath();
    g.moveTo(-14 - i * 17, -1);
    g.lineTo(-20 - i * 17, -11);
    g.lineTo(-26 - i * 17, -1);
    g.closePath();
    g.fill();
  }
  g.restore();
  // Upper jaw, hinged at the origin and swung the other way.
  g.save();
  g.rotate(open * 0.45);
  poly([[0, 0], [-172, -4], [-182, -14], [-176, -26], [-120, -34], [-30, -38], [10, -44], [18, -10]], "#3a6e2e");
  poly([[-30, -38], [10, -44], [18, -22], [-40, -24]], "#2f5a26");
  g.fillStyle = "#f4f0dc";
  for (let i = 0; i < 9; i++) {
    g.beginPath();
    g.moveTo(-12 - i * 17, -3);
    g.lineTo(-18 - i * 17, 8);
    g.lineTo(-24 - i * 17, -3);
    g.closePath();
    g.fill();
  }
  // Nostril, ridges, brow and the eye.
  R(g, -166, -22, 5, 4, "#111");
  g.fillStyle = "#24481e";
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo(-20 + i * 9, -40 - i);
    g.lineTo(-14 + i * 9, -52 - i);
    g.lineTo(-8 + i * 9, -40 - i);
    g.closePath();
    g.fill();
  }
  poly([[-70, -38], [-40, -48], [-30, -38]], "#24481e");
  R(g, -62, -42, 20, 10, awake ? "#e8c62a" : "#2a3a22");
  R(g, -54, -41, 4, 9, "#111");
  g.restore();
  g.restore();
}

function splash(g: G, x: number, y: number, k: number) {
  g.fillStyle = "rgba(230,245,250,.85)";
  for (let i = 0; i < 18; i++) {
    const a = -Math.PI * (0.15 + (i / 18) * 0.7);
    const sp = 40 + (i % 5) * 18;
    const px = x + Math.cos(a) * sp * k * 1.6 * (i % 2 ? 1 : -1);
    const py = y + Math.sin(a) * sp * k * 1.9 + 120 * k * k * 0.5 * 2;
    g.fillRect(Math.round(px), Math.round(py), 3, 3);
  }
}

/** The crocodile chops both ZackDS and the hero. Dark, quick, and not shown in detail. */
export function drawCrocChop(g: G, sec: number): void {
  g.imageSmoothingEnabled = false;
  scenery(g, sec);
  const hero = LOOKS.hero, zack = LOOKS.zackds;
  const gone = sec > 3.3;
  const bob = Math.round(Math.sin(sec * 3) * 1);
  const px = (look: typeof hero, x: number, face: number, b: number) => {
    g.save();
    g.translate(x, WATER_Y + 22);
    g.scale(3.2, 3.2);
    drawPerson(g, look, 0, 0, face, 0, b);
    g.restore();
  };
  if (!gone) {
    px(zack, 330, -1, bob);
    px(hero, 372, -1, 0);
  }
  // The head comes up, opens wide, lunges and snaps.
  const rise = ease(seg(sec, 1.2, 2.2));
  const open = (seg(sec, 1.8, 2.5) * 0.55) * (sec < 3.0 ? 1 : 1 - seg(sec, 3.0, 3.3));
  const lunge = ease(seg(sec, 2.3, 3.0)) * 130 - ease(seg(sec, 3.4, 5.4)) * 150;
  const hy = WATER_Y + 80 - rise * 70 + ease(seg(sec, 3.6, 5.6)) * 80;
  if (sec > 1.2) {
    crocHead(g, 250 + lunge, hy, open, 1.15);
    // Body in the water behind.
    g.fillStyle = "#274a20";
    g.fillRect(250 + lunge, hy - 10, 200, 26);
    g.fillStyle = "#1c3a18";
    for (let i = 0; i < 9; i++) g.fillRect(262 + lunge + i * 20, hy - 18, 8, 9);
  }
  if (sec > 1.2 && sec < 2.4) splash(g, 250, WATER_Y, seg(sec, 1.2, 2.4));
  if (sec > 3.0 && sec < 3.6) splash(g, 380, WATER_Y + 10, seg(sec, 3.0, 3.6) * 0.8);
  // Afterwards: ZackDS's straw hat floats on the water, and the water settles.
  if (sec > 3.6) {
    const hx = 330 + Math.sin(sec) * 3;
    R(g, hx, WATER_Y + 6, 22, 2, "#d9bb6a");
    R(g, hx + 6, WATER_Y + 2, 10, 4, "#c8a85a");
    g.fillStyle = "rgba(190,220,225,.5)";
    g.fillRect(hx - 6, WATER_Y + 10, 34, 1);
  }
  if (sec > 3.0 && sec < 3.5) {
    g.fillStyle = `rgba(150,0,0,${0.35 * (1 - seg(sec, 3.0, 3.5))})`;
    g.fillRect(0, 0, ZW, ZH);
  }
  const fade = seg(sec, CHOP_SECS - 0.8, CHOP_SECS);
  if (fade > 0) {
    g.fillStyle = `rgba(0,0,0,${fade})`;
    g.fillRect(0, 0, ZW, ZH);
  }
}

/** The crocodile pulls the hook out of its lip and gives it back to ZackDS, who is delighted. */
export function drawHookReturn(g: G, sec: number): void {
  g.imageSmoothingEnabled = false;
  scenery(g, sec, false);
  const zack = LOOKS.zackds, hero = LOOKS.hero;
  const hop = sec > 4.6 ? Math.abs(Math.sin((sec - 4.6) * 6)) * 6 : 0;
  const person = (look: typeof hero, x: number, face: number, lift: number, arms = false) => {
    g.save();
    g.translate(x, WATER_Y + 22 - lift);
    g.scale(3.2, 3.2);
    drawPerson(g, look, 0, 0, face, 0, 0);
    g.restore();
    if (arms) {
      R(g, x - 22, WATER_Y - 40 - lift, 4, 20, "#d9b08a");
      R(g, x + 18, WATER_Y - 40 - lift, 4, 20, "#d9b08a");
    }
  };
  // The crocodile rests its head on the bank, the mouth a little open; it turns and rubs its lip on the stone.
  const rise = ease(seg(sec, 0, 1.4));
  const open = 0.18 + Math.sin(sec * 1.5) * 0.04 + seg(sec, 2.2, 2.8) * 0.25 * (sec < 3.2 ? 1 : 1 - seg(sec, 3.2, 3.6));
  const rub = sec > 2 && sec < 3 ? Math.sin((sec - 2) * 18) * 3 : 0;
  const hy = WATER_Y + 40 - rise * 36;
  g.fillStyle = "#274a20";
  g.fillRect(230, hy - 8, 260, 26);
  g.fillStyle = "#1c3a18";
  for (let i = 0; i < 12; i++) g.fillRect(240 + i * 20, hy - 16, 8, 9);
  const sink = ease(seg(sec, 6.2, 7.6));
  crocHead(g, 250 + rub + sink * 10, hy + sink * 40, open, 1.1);
  // The hook: in the lip, then flying to ZackDS in an arc, then in his hand.
  const hx0 = 250 + rub - 190 + 6, hy0 = hy - 8;
  if (sec < 3.0) {
    R(g, hx0, hy0, 4, 12, "#dfe8ee");
    R(g, hx0 - 4, hy0 + 8, 6, 3, "#dfe8ee");
    if (Math.sin(sec * 8) > 0.6) R(g, hx0 - 2, hy0 - 3, 7, 1, "#fff");
  } else {
    const k = seg(sec, 3.0, 4.4);
    const x = hx0 + (350 - hx0) * k;
    const y = hy0 + (WATER_Y - 20 - hy0) * k - Math.sin(k * Math.PI) * 70;
    if (k < 1) {
      R(g, x, y, 4, 12, "#dfe8ee");
      R(g, x - 4, y + 8, 6, 3, "#dfe8ee");
      g.fillStyle = "rgba(255,255,255,.7)";
      g.fillRect(x + 6, y - 2, 2, 2);
    } else {
      R(g, 346, WATER_Y - 58 - hop, 4, 12, "#dfe8ee");
      R(g, 342, WATER_Y - 50 - hop, 6, 3, "#dfe8ee");
    }
  }
  person(zack, 350, -1, hop, sec > 4.4);
  person(hero, 392, -1, 0);
  if (sec > 4.4) {
    g.fillStyle = "#f6d24a";
    for (let i = 0; i < 8; i++) {
      const a = sec * 3 + i * 0.8;
      g.fillRect(350 + Math.cos(a) * (26 + i * 2), WATER_Y - 60 + Math.sin(a * 1.3) * 20 - hop, 2, 2);
    }
  }
  const fade = seg(sec, RETURN_SECS - 0.6, RETURN_SECS);
  if (fade > 0) {
    g.fillStyle = `rgba(0,0,0,${fade})`;
    g.fillRect(0, 0, ZW, ZH);
  }
}
