/**
 * The inside of Phasma's house, drawn isometrically like the bus stop of Limbo: a cut-away room, two old log walls,
 * a rotten floor, a kitchen, a bookshelf, a bed and a table. 288 x 162. World units are tiles: x runs down to the
 * right on the screen, y down to the left, z is up in pixels (the same projection as `limbo-art.ts`).
 */
import { LOOKS, drawPersonRaw } from "./art";
import { drawPhasma, type SpotId } from "./phasma";

type G = CanvasRenderingContext2D;
export const ISO_W = 288;
export const ISO_H = 162;
const OX = 136;
const OY = 34;
const ROOM_X = 8;
const ROOM_Y = 5;
const WALL_H = 50;

export const P = (x: number, y: number, z = 0): [number, number] => [Math.round(OX + (x - y) * 13), Math.round(OY + (x + y) * 6.5 - z)];
/** The ground point under a spot on the picture (for taps). */
export const unproject = (sx: number, sy: number): [number, number] => {
  const a = (sx - OX) / 13;
  const b = (sy - OY) / 6.5;
  return [(a + b) / 2, (b - a) / 2];
};

/** Furniture the player and Phasma walk round: x0, y0, x1, y1 in tiles. */
export const BLOCKS: [number, number, number, number][] = [
  [0, 0.4, 1.0, 3.4], // the kitchen counter and the stove
  [2.2, 0.05, 3.8, 0.75], // the bookshelf
  [6.3, 0.3, 7.9, 2.3], // the bed
  [3.6, 2.4, 5.2, 3.4], // the table
  [2.7, 2.7, 3.25, 3.25], // a stool
  [5.9, 2.9, 6.45, 3.45], // a stool
];
/** The way out: a door in the left wall. Walking to `stand` leaves the house. */
export const DOOR = { y0: 3.75, y1: 4.55, stand: { x: 0.4, y: 4.15 } };
/** Is a tap on the picture (in picture pixels) on the door? */
export const onDoor = (sx: number, sy: number) => {
  const [ax, ay] = P(0, DOOR.y1, 38);
  const [bx, by] = P(0, DOOR.y0, 0);
  return sx >= Math.min(ax, bx) - 2 && sx <= Math.max(ax, bx) + 2 && sy >= ay - 2 && sy <= by + 4;
};
export const WALK = { x0: 0.3, x1: 7.7, y0: 0.3, y1: 4.7 };
export const HERO_START = { x: 1.9, y: 4.2 };

/** Where the hero stands to search each hiding place, and where the arrow hangs (in tiles, with a height). */
export const ISO_SPOTS: Record<SpotId, { sx: number; sy: number; ax: number; ay: number; az: number }> = {
  drawer: { sx: 1.6, sy: 1.6, ax: 0.55, ay: 1.5, az: 22 },
  shelf: { sx: 3.0, sy: 1.5, ax: 3.0, ay: 0.8, az: 14 },
  bed: { sx: 7.0, sy: 2.9, ax: 7.1, ay: 2.4, az: 12 },
};

const hs = (a: number, b: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const vn = (x: number, y: number, s: number, f: number) => {
  const X = Math.floor(x / f);
  const Y = Math.floor(y / f);
  const fx = x / f - X;
  const fy = y / f - Y;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hs(X, Y + s);
  const b = hs(X + 1, Y + s);
  const c = hs(X, Y + 1 + s);
  const d = hs(X + 1, Y + 1 + s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const poly = (g: G, c: string, pts: [number, number][]) => {
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(...pts[0]);
  for (const p of pts.slice(1)) g.lineTo(...p);
  g.closePath();
  g.fill();
};
const box = (g: G, x: number, y: number, z: number, w: number, d: number, h: number, top: string, left: string, right: string) => {
  poly(g, left, [P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)]);
  poly(g, right, [P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)]);
  poly(g, top, [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)]);
};

function room(g: G) {
  g.fillStyle = "#0b0907";
  g.fillRect(0, 0, ISO_W, ISO_H);
  poly(g, "#45321f", [P(0, 0), P(ROOM_X, 0), P(ROOM_X, 0, WALL_H), P(0, 0, WALL_H)]);
  poly(g, "#3b2a1c", [P(0, 0), P(0, ROOM_Y), P(0, ROOM_Y, WALL_H), P(0, 0, WALL_H)]);
  g.lineWidth = 1;
  for (let i = 0; i < 7; i++) {
    g.strokeStyle = "rgba(0,0,0,.35)";
    const z = i * 7 + 2;
    g.beginPath();
    g.moveTo(...P(0, 0, z));
    g.lineTo(...P(ROOM_X, 0, z));
    g.stroke();
    g.beginPath();
    g.moveTo(...P(0, 0, z));
    g.lineTo(...P(0, ROOM_Y, z));
    g.stroke();
  }
  poly(g, "#2d2116", [P(0, 0), P(ROOM_X, 0), P(ROOM_X, ROOM_Y), P(0, ROOM_Y)]);
  for (let i = 0; i < ROOM_Y * 2; i++) {
    g.strokeStyle = i % 2 ? "rgba(0,0,0,.35)" : "rgba(255,255,255,.04)";
    g.beginPath();
    g.moveTo(...P(0, i / 2));
    g.lineTo(...P(ROOM_X, i / 2));
    g.stroke();
  }
  poly(g, "#1a120b", [P(0, ROOM_Y), P(ROOM_X, ROOM_Y), P(ROOM_X, ROOM_Y, -7), P(0, ROOM_Y, -7)]);
  poly(g, "#140e09", [P(ROOM_X, 0), P(ROOM_X, ROOM_Y), P(ROOM_X, ROOM_Y, -7), P(ROOM_X, 0, -7)]);
  // The window on the right wall, cracked, with a torn curtain.
  poly(g, "#10161e", [P(4.9, 0, 20), P(6.3, 0, 20), P(6.3, 0, 38), P(4.9, 0, 38)]);
  poly(g, "#5a4430", [P(4.9, 0, 29), P(6.3, 0, 29), P(6.3, 0, 30), P(4.9, 0, 30)]);
  poly(g, "#4a2a2a", [P(4.8, 0, 40), P(5.3, 0, 40), P(5.2, 0, 22), P(4.8, 0, 26)]);
  // The door out, in the left wall near the front: a dark gap with a pale frame and the night outside.
  poly(g, "#6a5238", [P(0, DOOR.y0 - 0.08), P(0, DOOR.y1 + 0.08), P(0, DOOR.y1 + 0.08, 38), P(0, DOOR.y0 - 0.08, 38)]);
  poly(g, "#0e1420", [P(0, DOOR.y0), P(0, DOOR.y1), P(0, DOOR.y1, 35), P(0, DOOR.y0, 35)]);
  poly(g, "#5a4430", [P(0.02, DOOR.y1 - 0.08, 15), P(0.02, DOOR.y1 - 0.02, 15), P(0.02, DOOR.y1 - 0.02, 17), P(0.02, DOOR.y1 - 0.08, 17)]);
  // The kitchen along the left wall: a counter, a chipped old stove, rusty pots.
  box(g, 0.05, 0.4, 0, 0.9, 3.0, 14, "#6a5238", "#4a3624", "#3a2a1c");
  box(g, 0.1, 0.7, 14, 0.6, 0.7, 2, "#2a2a2e", "#222226", "#1c1c20");
  box(g, 0.1, 2.0, 0, 0.8, 1.0, 20, "#4a4a52", "#3a3a40", "#2e2e34");
  poly(g, "#5a4430", [P(0.02, 0.6, 32), P(0.02, 2.4, 32), P(0.02, 2.4, 34), P(0.02, 0.6, 34)]);
  for (let k = 0; k < 3; k++) box(g, 0.05, 0.8 + k * 0.6, 34, 0.3, 0.3, 5, "#8a5a3a", "#7a4a2a", "#5a3a22");
  // The bookshelf on the right wall, sagging, with a few books gone.
  box(g, 2.2, 0.05, 0, 1.6, 0.7, 40, "#4e3822", "#3e2c1a", "#2e2014");
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < 8; k++) {
      if (hs(i, k) < 0.22) continue;
      const [bx, by] = P(2.3 + k * 0.18, 0.78, 6 + i * 9);
      g.fillStyle = ["#5a2a2a", "#2a4258", "#52522a", "#3e2a50"][(i + k) % 4];
      g.fillRect(bx, by - 6 + (hs(k, i) < 0.3 ? 1 : 0), 3, 7 - (hs(k, i) < 0.3 ? 1 : 0));
    }
  // The bed in the far corner, with a torn sheet.
  box(g, 6.3, 0.3, 0, 1.6, 2.0, 8, "#6a6a88", "#4a4a66", "#3a3a52");
  box(g, 6.3, 0.3, 8, 1.6, 0.6, 4, "#8a8aa8", "#6a6a88", "#5a5a78");
  for (let i = 0; i < 6; i++) {
    const [tx, ty] = P(6.4 + hs(i, 3) * 1.4, 2.3, 1 + hs(i, 4) * 6);
    g.fillStyle = "#2a2a3a";
    g.fillRect(tx, ty, 2, 2 + (i % 3));
  }
  // The table and two stools, and the rug.
  box(g, 3.6, 2.4, 10, 1.6, 1.0, 2, "#6a4e30", "#5a4228", "#4a3620");
  for (const [tx, ty] of [[3.7, 2.5], [5.0, 2.5], [3.7, 3.2], [5.0, 3.2]]) box(g, tx, ty, 0, 0.2, 0.2, 10, "#5a4228", "#4a3620", "#3a2a18");
  box(g, 2.7, 2.7, 0, 0.55, 0.55, 7, "#5a4430", "#4a3620", "#3a2a18");
  box(g, 5.9, 2.9, 0, 0.55, 0.55, 7, "#5a4430", "#4a3620", "#3a2a18");
  poly(g, "#4a2a2a", [P(1.6, 3.3), P(3.3, 3.3), P(3.3, 4.6), P(1.6, 4.6)]);
}

/** Years of neglect: grain and stains on every surface, mould, chips on the stove. */
function age(g: G) {
  const img = g.getImageData(0, 0, ISO_W, ISO_H);
  const d = img.data;
  for (let y = 0; y < ISO_H; y++)
    for (let x = 0; x < ISO_W; x++) {
      const k = (y * ISO_W + x) * 4;
      if (d[k] + d[k + 1] + d[k + 2] < 40) continue;
      const grain = 0.8 + 0.3 * vn(x, y, 1, 2) + 0.18 * hs(x, y);
      const stain = 0.72 + 0.5 * vn(x, y, 7, 14);
      const mold = vn(x, y, 3, 9) > 0.74;
      const f = grain * stain;
      d[k] = Math.min(255, d[k] * f * (mold ? 0.8 : 1));
      d[k + 1] = Math.min(255, d[k + 1] * f * (mold ? 1.12 : 1));
      d[k + 2] = Math.min(255, d[k + 2] * f * (mold ? 0.85 : 1));
    }
  g.putImageData(img, 0, 0);
}

function details(g: G) {
  g.lineWidth = 1;
  for (let i = 0; i < 14; i++) {
    const wall = i % 2;
    let t = hs(i, 11) * (wall ? ROOM_Y - 0.5 : ROOM_X - 0.5) + 0.3;
    let z = 38 - hs(i, 12) * 6;
    g.strokeStyle = "rgba(10,6,3,.75)";
    g.beginPath();
    const pt = (tt: number, zz: number) => (wall ? P(0, tt, zz) : P(tt, 0, zz));
    g.moveTo(...pt(t, z));
    for (let s = 0; s < 6; s++) {
      t += (hs(i, s) - 0.5) * 0.25;
      z -= 3 + hs(i, s + 20) * 4;
      g.lineTo(...pt(t, z));
    }
    g.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const wall = i % 2;
    const t = hs(i, 40) * (wall ? 4.6 : 7.6) + 0.2;
    const a = wall ? P(0, t, 40) : P(t, 0, 40);
    g.fillStyle = "rgba(0,0,0,.28)";
    g.fillRect(a[0], a[1], 1, 10 + hs(i, 41) * 26);
  }
  for (let i = 0; i < 20; i++) {
    const a = P(hs(i, 50) * 7.6, hs(i, 51) * 4.6);
    g.fillStyle = "rgba(6,3,1,.8)";
    g.fillRect(a[0], a[1], 2 + (i % 3), 1);
  }
  // Chips in the stove, rust on the pots.
  for (let i = 0; i < 14; i++) {
    const a = P(0.3 + hs(i, 70) * 0.5, 2.0 + hs(i, 71) * 0.9, 2 + hs(i, 72) * 16);
    g.fillStyle = "#1a1a1e";
    g.fillRect(a[0], a[1], 1 + (i % 2), 1);
  }
  const hole = P(6.2, 4.1);
  g.fillStyle = "#050302";
  g.beginPath();
  g.ellipse(hole[0], hole[1], 9, 4, 0, 0, 7);
  g.fill();
  g.strokeStyle = "#1c120a";
  g.stroke();
  g.strokeStyle = "rgba(220,220,230,.35)";
  const c = P(0, 0, 48);
  for (let i = 1; i <= 5; i++) {
    g.beginPath();
    g.moveTo(c[0] + i * 5, c[1] + i);
    g.lineTo(c[0], c[1] + i * 5);
    g.stroke();
  }
  const fb = P(3.0, 1.4);
  g.fillStyle = "#6a2a2a";
  g.fillRect(fb[0], fb[1], 6, 3);
  g.fillStyle = "#cfc6a0";
  g.fillRect(fb[0] + 1, fb[1], 4, 1);
}

let cache: HTMLCanvasElement | null = null;
/** The room, drawn and aged once. */
function roomPicture(): HTMLCanvasElement {
  if (cache) return cache;
  const c = document.createElement("canvas");
  c.width = ISO_W;
  c.height = ISO_H;
  const g = c.getContext("2d") as G;
  g.imageSmoothingEnabled = false;
  room(g);
  age(g);
  details(g);
  cache = c;
  return c;
}

export interface IsoState {
  hero: { x: number; y: number; face: number; step: number };
  phasma: { x: number; y: number; face: number };
}

/** The whole picture: the room, the people, Phasma's candle, and the dark with the lantern's circle of light. */
export function drawIsoHouse(g: G, t: number, lit: boolean, s: IsoState, arrows: SpotId[]) {
  g.imageSmoothingEnabled = false;
  g.drawImage(roomPicture(), 0, 0);
  // The candle on the table.
  const cs = P(4.3, 2.7, 12);
  g.fillStyle = "#cfc6a0";
  g.fillRect(cs[0], cs[1] - 4, 2, 4);
  g.fillStyle = Math.floor(t * 8) % 2 ? "#ffcf6a" : "#ffb23a";
  g.fillRect(cs[0], cs[1] - 6, 2, 2);
  // The people, the one further back first.
  const people: [number, () => void][] = [
    [s.hero.y + s.hero.x, () => {
      const h = P(s.hero.x, s.hero.y);
      drawPersonRaw(g, LOOKS.hero, h[0], h[1] + 1, s.hero.face, s.hero.step, 0);
    }],
    [s.phasma.y + s.phasma.x, () => {
      const p = P(s.phasma.x, s.phasma.y);
      drawPhasma(g, p[0], p[1] - 1, s.phasma.face, t, 1, 0.9, 0);
    }],
  ];
  people.sort((a, b) => a[0] - b[0]);
  for (const [, f] of people) f();
  // The dark. Without a light only a faint glow of the candle shows.
  const snap = g.getImageData(0, 0, ISO_W, ISO_H);
  g.fillStyle = "#040201";
  g.fillRect(0, 0, ISO_W, ISO_H);
  const L = lit ? P(s.hero.x, s.hero.y, 10) : cs;
  const R = lit ? 84 : 16;
  const tmp = document.createElement("canvas");
  tmp.width = ISO_W;
  tmp.height = ISO_H;
  const tg = tmp.getContext("2d") as G;
  tg.putImageData(snap, 0, 0);
  g.save();
  g.beginPath();
  g.arc(L[0], L[1], R, 0, 7);
  g.clip();
  g.drawImage(tmp, 0, 0);
  g.restore();
  const gr = g.createRadialGradient(L[0], L[1], R * 0.35, L[0], L[1], R);
  gr.addColorStop(0, "rgba(4,2,1,0)");
  gr.addColorStop(1, "rgba(4,2,1,1)");
  g.fillStyle = gr;
  g.fillRect(L[0] - R - 1, L[1] - R - 1, R * 2 + 2, R * 2 + 2);
  const warm = g.createRadialGradient(L[0], L[1], 0, L[0], L[1], R * 0.8);
  warm.addColorStop(0, `rgba(255,190,90,${0.14 + 0.03 * Math.sin(t * 9)})`);
  warm.addColorStop(1, "rgba(255,190,90,0)");
  g.fillStyle = warm;
  g.fillRect(L[0] - R, L[1] - R, R * 2, R * 2);
  // Arrows to the hiding places, shown only in the lantern's light.
  if (lit)
    for (const id of arrows) {
      const sp = ISO_SPOTS[id];
      const [ax, ay] = P(sp.ax, sp.ay, sp.az);
      const bob = Math.round(Math.sin(t * 5 + sp.ax) * 2);
      g.fillStyle = "#f6d24a";
      for (let i = 0; i < 4; i++) {
        g.fillRect(ax - 3 + i, ay - 10 + bob + i, 1, 2);
        g.fillRect(ax + 3 - i, ay - 10 + bob + i, 1, 2);
      }
      g.fillRect(ax, ay - 16 + bob, 1, 6);
    }
}

// ---- Walking ------------------------------------------------------------------------------------------------------

const CELL = 0.25;
const GX = Math.ceil(ROOM_X / CELL);
const GY = Math.ceil(ROOM_Y / CELL);
const R_BODY = 0.22;
const free = (x: number, y: number) => {
  if (x < WALK.x0 || x > WALK.x1 || y < WALK.y0 || y > WALK.y1) return false;
  return !BLOCKS.some(([x0, y0, x1, y1]) => x > x0 - R_BODY && x < x1 + R_BODY && y > y0 - R_BODY && y < y1 + R_BODY);
};
export const isFree = free;

/** A route round the furniture from one spot to another, as points (breadth-first over a small grid). */
export function route(fx: number, fy: number, tx: number, ty: number): [number, number][] {
  const cx = (v: number) => Math.max(0, Math.min(GX - 1, Math.round(v / CELL)));
  const cy = (v: number) => Math.max(0, Math.min(GY - 1, Math.round(v / CELL)));
  const sx = cx(fx);
  const sy = cy(fy);
  const ex = cx(tx);
  const ey = cy(ty);
  const prev = new Map<number, number>();
  const key = (x: number, y: number) => y * GX + x;
  const q: [number, number][] = [[sx, sy]];
  prev.set(key(sx, sy), -1);
  while (q.length) {
    const [x, y] = q.shift() as [number, number];
    if (x === ex && y === ey) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= GX || ny >= GY || prev.has(key(nx, ny))) continue;
      if (!free(nx * CELL, ny * CELL) && !(nx === ex && ny === ey)) continue;
      prev.set(key(nx, ny), key(x, y));
      q.push([nx, ny]);
    }
  }
  if (!prev.has(key(ex, ey))) return [];
  const out: [number, number][] = [[tx, ty]];
  let k = prev.get(key(ex, ey)) ?? -1;
  while (k > 0) {
    out.push([(k % GX) * CELL, Math.floor(k / GX) * CELL]);
    k = prev.get(k) ?? -1;
  }
  return out.reverse();
}
