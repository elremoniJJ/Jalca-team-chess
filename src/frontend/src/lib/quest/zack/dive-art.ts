/**
 * ZackDS's hook: the river seen from under the water, in first person. A small software renderer: the river bed and the
 * surface are ray-cast per little cell; rocks and the crocodile are flat-shaded polygons, sorted far to near. Murky,
 * dark, lit only by a few drifting spells.
 */
import { LOOKS, drawPerson } from "../forum/art";
import { BANK, CLIMB_SPOT, CROC_HEAD, DEPTH, HEAD_OUT, HOOK, WAKE_SECS, XMAX, XMIN, ZACK_SPOT, ZMAX, ZMIN, type Dive } from "./dive";

export type DiveTime = "dawn" | "midday" | "dusk" | "night";
interface SkyPal { top: V3; hor: V3; tree: V3; tint: V3; sun: V3; sunDir: V3 }
const norm3 = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
const SKY: Record<DiveTime, SkyPal> = {
  dawn: { top: [90, 110, 190], hor: [250, 170, 130], tree: [40, 50, 50], tint: [1, 0.88, 0.82], sun: [255, 225, 170], sunDir: norm3([0.9, 0.12, 0.4]) },
  midday: { top: [64, 130, 226], hor: [186, 222, 246], tree: [32, 74, 40], tint: [1, 1, 1], sun: [255, 250, 220], sunDir: norm3([0.3, 0.8, 0.5]) },
  dusk: { top: [52, 52, 108], hor: [236, 128, 86], tree: [26, 28, 36], tint: [0.9, 0.7, 0.66], sun: [255, 170, 100], sunDir: norm3([-0.9, 0.1, 0.4]) },
  night: { top: [6, 8, 28], hor: [26, 36, 72], tree: [8, 12, 16], tint: [0.32, 0.38, 0.6], sun: [225, 230, 245], sunDir: norm3([0.4, 0.55, -0.7]) },
};

type G = CanvasRenderingContext2D;
type V3 = [number, number, number];
export const DW = 240;
export const DH = 135;
const CELL = 2;
const FOV_F = (DW / 2) / Math.tan((78 / 2) * (Math.PI / 180));

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const hash2 = (a: number, b: number) => {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

interface Orb {
  x: number;
  y: number;
  z: number;
  col: V3;
  ph: number;
  r: number;
}
interface Face {
  p: V3[];
  c: V3;
  n: V3;
  /** Brighter than the light says (eyes, the hook). */
  glow?: number;
}

const ORB_COLS: V3[] = [[255, 190, 70], [120, 230, 255], [255, 110, 200], [150, 255, 140], [190, 150, 255]];

/** The water's colour at a depth (y is zero at the surface and negative below). */
function water(y: number): V3 {
  const k = clamp(-y / DEPTH);
  return [mix(34, 6, Math.sqrt(k)), mix(122, 30, Math.sqrt(k)), mix(124, 34, Math.sqrt(k))];
}

function box(f: Face[], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: V3, glow?: number) {
  const v = (x: number, y: number, z: number): V3 => [x, y, z];
  const q = (a: V3, b: V3, cc: V3, d: V3, n: V3) => f.push({ p: [a, b, cc, d], c, n, glow });
  q(v(x0, y0, z0), v(x1, y0, z0), v(x1, y1, z0), v(x0, y1, z0), [0, 0, -1]);
  q(v(x0, y0, z1), v(x1, y0, z1), v(x1, y1, z1), v(x0, y1, z1), [0, 0, 1]);
  q(v(x0, y0, z0), v(x0, y0, z1), v(x0, y1, z1), v(x0, y1, z0), [-1, 0, 0]);
  q(v(x1, y0, z0), v(x1, y0, z1), v(x1, y1, z1), v(x1, y1, z0), [1, 0, 0]);
  q(v(x0, y1, z0), v(x1, y1, z0), v(x1, y1, z1), v(x0, y1, z1), [0, 1, 0]);
  q(v(x0, y0, z0), v(x1, y0, z0), v(x1, y0, z1), v(x0, y0, z1), [0, -1, 0]);
}
function pyramid(f: Face[], cx: number, cz: number, y0: number, w: number, h: number, c: V3) {
  const a: V3 = [cx - w, y0, cz - w], b: V3 = [cx + w, y0, cz - w], d: V3 = [cx + w, y0, cz + w], e: V3 = [cx - w, y0, cz + w], t: V3 = [cx, y0 + h, cz];
  f.push({ p: [a, b, t], c, n: [0, 0.5, -1] }, { p: [b, d, t], c, n: [1, 0.5, 0] }, { p: [d, e, t], c, n: [0, 0.5, 1] }, { p: [e, a, t], c, n: [-1, 0.5, 0] });
}
function rock(f: Face[], cx: number, cz: number, r: number, seed: number) {
  const h = r * (0.55 + hash2(seed, 3) * 0.6);
  const bed = -DEPTH;
  const n = 5;
  const ring: V3[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + hash2(seed, i) * 0.8;
    const rr = r * (0.75 + hash2(seed, i + 9) * 0.5);
    ring.push([cx + Math.cos(a) * rr, bed + 0.05, cz + Math.sin(a) * rr]);
  }
  const top: V3 = [cx + (hash2(seed, 5) - 0.5) * r * 0.4, bed + h, cz + (hash2(seed, 6) - 0.5) * r * 0.4];
  const g = 70 + Math.floor(hash2(seed, 7) * 50);
  const c: V3 = [g + 8, g + 6, g - 4 + Math.floor(hash2(seed, 8) * 10)];
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n];
    const mx = (a[0] + b[0]) / 2 - cx, mz = (a[2] + b[2]) / 2 - cz;
    f.push({ p: [a, b, top], c, n: [mx, 0.8, mz] });
  }
}

export class DiveArt {
  private rocks: Face[][] = [];
  private rockPos: { x: number; z: number }[] = [];
  private orbs: Orb[] = [];
  private bubbles: { x: number; y: number; v: number; s: number }[] = [];
  private tt = 0;
  /** The time of day shown above the water. */
  tod: DiveTime = "midday";
  private zackCv: HTMLCanvasElement | null = null;
  private img: ImageData | null = null;
  private px: Uint8ClampedArray | null = null;

  constructor() {
    for (let i = 0; i < 420; i++) {
      const x = XMIN + 1 + hash2(i, 1) * (XMAX - XMIN - 2);
      const z = ZMIN + 1 + hash2(i, 2) * (ZMAX - ZMIN - 2);
      // Keep the crocodile's own patch clear.
      if (Math.hypot(x - CROC_HEAD.x + 8, z - CROC_HEAD.z) < 9) continue;
      const f: Face[] = [];
      rock(f, x, z, 0.35 + hash2(i, 3) * 1.1, i + 40);
      this.rocks.push(f);
      this.rockPos.push({ x, z });
    }
    for (let i = 0; i < 22; i++) {
      this.orbs.push({
        x: XMIN + 2 + hash2(i, 11) * (XMAX - XMIN - 4), y: -DEPTH + 1 + hash2(i, 12) * 5, z: ZMIN + 2 + hash2(i, 13) * (ZMAX - ZMIN - 4),
        col: ORB_COLS[i % ORB_COLS.length], ph: hash2(i, 14) * 6.28, r: 5 + hash2(i, 15) * 3,
      });
    }
    // Two of them drift near the sleeping crocodile, so it can just be made out.
    this.orbs.push({ x: CROC_HEAD.x - 5, y: -DEPTH + 3, z: CROC_HEAD.z - 5, col: ORB_COLS[1], ph: 1, r: 7 });
    this.orbs.push({ x: CROC_HEAD.x + 1, y: -DEPTH + 4, z: CROC_HEAD.z + 4, col: ORB_COLS[3], ph: 2, r: 6 });
    for (let i = 0; i < 30; i++) this.bubbles.push({ x: hash2(i, 21) * DW, y: hash2(i, 22) * DH, v: 12 + hash2(i, 23) * 20, s: 1 + Math.floor(hash2(i, 24) * 2) });
  }

  /** The croc's pieces in its own frame (forward, up, left), then put into the world. */
  private croc(d: Dive): Face[] {
    const out: Face[] = [];
    const L: Face[] = [];
    const awake = d.woke > 0;
    const wt = d.woke;
    const chase = wt > WAKE_SECS;
    // Confused (2 s), turning to look at the swimmer (2 s), angry (2 s), then the chase.
    const angry = awake && wt >= 4;
    const open = !awake ? 0 : chase ? 0.75 + Math.sin(this.tt * 9) * 0.12 : wt < 2 ? 0.07 + 0.05 * Math.sin(wt * 5) : wt < 4 ? 0.12 : 0.7 + 0.1 * Math.sin(wt * 14);
    const skin: V3 = [52, 98, 40], skinD: V3 = [34, 70, 28], belly: V3 = [150, 150, 96], tooth: V3 = [236, 232, 214];
    // Head: upper jaw, snout, brow, eyes, nostrils.
    box(L, -0.6, 1.8, 0.6, 1.3, -1.0, 1.0, skin);
    box(L, 1.8, 3.1, 0.62, 1.12, -0.62, 0.62, skin);
    box(L, 0.2, 1.0, 1.3, 1.6, -0.9, -0.4, skinD);
    box(L, 0.2, 1.0, 1.3, 1.6, 0.4, 0.9, skinD);
    const eye: V3 = angry ? [235, 40, 30] : awake ? [250, 200, 40] : [18, 30, 14];
    box(L, 0.4, 0.8, 1.35, 1.55, -0.88, -0.55, eye, awake ? 0.8 : 0);
    box(L, 0.4, 0.8, 1.35, 1.55, 0.55, 0.88, eye, awake ? 0.8 : 0);
    box(L, 2.85, 3.05, 1.1, 1.2, -0.3, -0.1, [10, 16, 10]);
    box(L, 2.85, 3.05, 1.1, 1.2, 0.1, 0.3, [10, 16, 10]);
    // Teeth along both lips (they show when the mouth opens).
    for (let i = 0; i < 7; i++) {
      const x = 0.1 + i * 0.45;
      const hw = x < 1.8 ? 0.98 : 0.6;
      box(L, x, x + 0.16, 0.5, 0.78, -hw - 0.02, -hw + 0.1, tooth);
      box(L, x, x + 0.16, 0.5, 0.78, hw - 0.1, hw + 0.02, tooth);
    }
    // Lower jaw, hinged at the back, swings down.
    const lower: Face[] = [];
    box(lower, -0.4, 3.0, 0.1, 0.6, -0.9, 0.9, belly);
    box(lower, 0.2, 2.6, 0.6, 0.8, -0.8, -0.65, tooth);
    box(lower, 0.2, 2.6, 0.6, 0.8, 0.65, 0.8, tooth);
    const ca = Math.cos(-open), sa = Math.sin(-open);
    for (const f of lower) {
      const rot = (v: V3): V3 => {
        const x = v[0] + 0.4, y = v[1] - 0.6;
        return [x * ca - y * sa - 0.4, x * sa + y * ca + 0.6, v[2]];
      };
      L.push({ p: f.p.map(rot), c: f.c, n: [f.n[0] * ca - f.n[1] * sa, f.n[0] * sa + f.n[1] * ca, f.n[2]] });
    }
    // Body, tail, legs, back ridges (the sand covers the lower half while it sleeps).
    box(L, -6.6, -0.6, 0.05, 1.9, -1.8, 1.8, skin);
    box(L, -12.2, -6.6, 0.05, 2.1, -2.0, 2.0, skin);
    box(L, -15, -12.2, 0.05, 1.3, -1.2, 1.2, skinD);
    box(L, -18, -15, 0.05, 0.9, -0.7, 0.7, skinD);
    box(L, -20.5, -18, 0.05, 0.5, -0.35, 0.35, skinD);
    for (const lx of [-2.6, -9]) {
      box(L, lx - 0.5, lx + 0.5, 0.0, 0.9, 1.5, 2.4, skinD);
      box(L, lx - 0.5, lx + 0.5, 0.0, 0.9, -2.4, -1.5, skinD);
    }
    for (let i = 0; i < 12; i++) {
      const lx = -1.0 - i * 1.0;
      const top = lx > -6.6 ? 1.9 : lx > -12.2 ? 2.1 : 1.3;
      const rc: V3 = i % 2 ? [62, 124, 44] : [46, 100, 34];
      pyramid(L, lx, -0.8, top, 0.4, 0.85, rc);
      pyramid(L, lx, 0.8, top, 0.4, 0.85, rc);
      if (i > 5) pyramid(L, lx - 0.4, 0, top, 0.3, 0.6, rc);
    }
    if (!awake) {
      const sand: V3 = [96, 88, 62];
      box(L, -12.5, -0.4, 0.0, 1.0, 1.7, 2.8, sand);
      box(L, -12.5, -0.4, 0.0, 1.0, -2.8, -1.7, sand);
      box(L, -17, -12.5, 0.0, 0.6, -1.2, 1.2, sand);
    }
    // The hook: silver, in the left lip, with a broken line trailing back.
    const silver: V3 = [215, 225, 235];
    if (!awake) {
    box(L, 2.82, 2.94, 0.5, 1.05, 0.62, 0.7, silver, 1);
    box(L, 2.74, 2.94, 0.5, 0.58, 0.62, 0.7, silver, 1);
    box(L, 2.74, 2.82, 0.5, 0.78, 0.62, 0.7, silver, 1);
    box(L, 2.86, 2.9, 1.05, 2.0, 0.64, 0.68, [235, 235, 220]);
    }
    // World placement.
    const sleeping = !awake || !chase;
    let a = Math.PI, p = 0;
    let ox = CROC_HEAD.x, oy = -DEPTH, oz = CROC_HEAD.z;
    if (awake) {
      oy += clamp(wt / 1.5) * 0.5 + (angry ? 0.35 : 0);
      if (!chase) {
        const sh = angry ? 0.14 : 0.04;
        ox += (Math.random() - 0.5) * sh;
        oz += (Math.random() - 0.5) * sh;
        // Head movements before the chase.
        const toA = Math.atan2(d.z - oz, d.x - ox);
        let diff = toA - Math.PI;
        diff = ((((diff + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
        if (wt < 2) {
          a = Math.PI + Math.sin(wt * 3.2) * 0.4;
          p = 0.12 * Math.sin(wt * 2.1);
        } else if (wt < 4) {
          const k = clamp((wt - 2) / 2);
          a = Math.PI + diff * (k * k * (3 - 2 * k));
          p = 0.1;
        } else {
          a = Math.PI + diff;
          p = clamp(Math.atan2(d.y - (oy - 0.6), Math.hypot(d.x - ox, d.z - oz)), -0.4, 0.4);
        }
      }
    }
    if (chase) {
      ox = d.cx;
      oy = d.cy - 0.6;
      oz = d.cz;
      const dx = d.x - d.cx, dy = d.y - d.cy, dz = d.z - d.cz;
      a = Math.atan2(dz, dx);
      p = Math.atan2(dy, Math.hypot(dx, dz));
    }
    void sleeping;
    const cA = Math.cos(a), sA = Math.sin(a), cP = Math.cos(p), sP = Math.sin(p);
    const F: V3 = [cA * cP, sP, sA * cP];
    const U: V3 = [-cA * sP, cP, -sA * sP];
    const S: V3 = [-sA, 0, cA];
    const wp = (v: V3): V3 => [ox + F[0] * v[0] + U[0] * v[1] + S[0] * v[2], oy + F[1] * v[0] + U[1] * v[1] + S[1] * v[2], oz + F[2] * v[0] + U[2] * v[1] + S[2] * v[2]];
    const wn = (v: V3): V3 => [F[0] * v[0] + U[0] * v[1] + S[0] * v[2], F[1] * v[0] + U[1] * v[1] + S[1] * v[2], F[2] * v[0] + U[2] * v[1] + S[2] * v[2]];
    for (const f of L) out.push({ p: f.p.map(wp), c: f.c, n: wn(f.n), glow: f.glow });
    return out;
  }

  /** Where the hook is now (it follows the crocodile's head). */
  hookAt(d: Dive): V3 {
    if (d.woke > WAKE_SECS) return [d.cx, d.cy, d.cz];
    return [HOOK.x, HOOK.y, HOOK.z];
  }

  private lightAt(x: number, y: number, z: number, cam: V3, out: V3) {
    out[0] = out[1] = out[2] = 0;
    for (const o of this.orbs) {
      if (Math.abs(o.x - cam[0]) > 34 || Math.abs(o.z - cam[2]) > 34) continue;
      const dx = o.x - x, dy = o.y - y, dz = o.z - z;
      const q = 1 / (1 + (dx * dx + dy * dy + dz * dz) / (o.r * 0.7));
      const I = q * q * 1.6;
      out[0] += (o.col[0] / 255) * I;
      out[1] += (o.col[1] / 255) * I;
      out[2] += (o.col[2] / 255) * I;
    }
  }

  update(dt: number) {
    this.tt += dt;
    for (const o of this.orbs) {
      o.x += Math.sin(this.tt * 0.3 + o.ph) * 0.35 * dt;
      o.z += Math.cos(this.tt * 0.27 + o.ph * 1.7) * 0.35 * dt;
      o.y = Math.max(-DEPTH + 0.7, Math.min(-DEPTH + 7, o.y + Math.sin(this.tt * 0.5 + o.ph) * 0.2 * dt));
    }
    for (const b of this.bubbles) {
      b.y -= b.v * dt;
      b.x += Math.sin(this.tt * 3 + b.y * 0.1) * 6 * dt;
      if (b.y < -4) {
        b.y = DH + 4;
        b.x = (b.x * 7.3 + 31) % DW;
      }
    }
  }

  /** The swimmer's hand on the hook: the fist closes on the line and pulls, trembling with the effort. */
  private drawHand(g: G, d: Dive, proj: (p: V3) => [number, number, number] | null) {
    const lip = proj([HOOK.x, HOOK.y, HOOK.z]);
    // Once the hook is free it is in the swimmer's fist: the hand draws it out of the lip and holds it low in front.
    const heldAt: [number, number, number] = [DW * 0.7, DH * 0.5, 1];
    const out = d.tugged ? Math.min(1, d.woke / 0.5) : 0;
    const e = out * out * (3 - 2 * out);
    const from = lip ?? heldAt;
    const hq: [number, number, number] = [from[0] + (heldAt[0] - from[0]) * e, from[1] + (heldAt[1] - from[1]) * e, lip ? lip[2] : 6];
    const look = LOOKS.hero;
    const pull = d.tugged ? 1 : d.grip;
    const strain = d.tugged ? (1 - e) : d.pulling ? 1 : 0;
    const tremble = (Math.sin(this.tt * 55) * 0.9 + Math.sin(this.tt * 33) * 0.6) * strain * pull;
    const sc = Math.max(0.8, Math.min(2.2, 9 / hq[2])) * (1 + pull * 0.12);
    // The hand is drawn slightly towards the swimmer as the tug builds, jerking on a quick tug.
    const hx = hq[0] + tremble * 1.2 + d.jerk * 2;
    const hy = hq[1] + 3 * sc * pull + d.jerk * 4 * sc;
    g.save();
    g.globalAlpha = Math.min(1, pull * 1.6);
    // Sleeve and forearm from the lower right corner.
    const sx0 = DW + 10, sy0 = DH + 12;
    const dxs = hx - sx0, dys = hy - sy0;
    const L = Math.hypot(dxs, dys);
    const nx = (-dys / L) * 5.5 * sc, ny = (dxs / L) * 5.5 * sc;
    g.fillStyle = look.body;
    g.beginPath();
    g.moveTo(sx0 + nx * 1.7, sy0 + ny * 1.7);
    g.lineTo(sx0 - nx * 1.7, sy0 - ny * 1.7);
    g.lineTo(hx - nx * 0.8, hy - ny * 0.8);
    g.lineTo(hx + nx * 0.8, hy + ny * 0.8);
    g.closePath();
    g.fill();
    // The fist: a block with knuckles, closed round the line.
    const fw = Math.round(7 * sc), fh = Math.round(6 * sc);
    const fx = Math.round(hx - fw / 2), fy = Math.round(hy - fh / 2);
    g.fillStyle = look.skin;
    g.fillRect(fx, fy, fw, fh);
    g.fillStyle = "rgba(60,30,20,.55)";
    for (let i = 1; i < 4; i++) g.fillRect(fx + Math.round((fw / 4) * i), fy, 1, Math.round(fh * 0.55));
    g.fillStyle = "rgba(255,255,255,.25)";
    g.fillRect(fx, fy, fw, 1);
    // The line pulled taut between the fist and the lip, and the hook with it.
    g.strokeStyle = `rgba(235,240,235,${0.5 + 0.4 * pull})`;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(fx + fw / 2, fy + fh / 2);
    g.lineTo(hq[0], hq[1]);
    g.stroke();
    if (d.tugged) {
      // The hook itself, silver, hanging from the fist with the snapped line.
      const hx2 = fx + fw / 2, hy2 = fy + fh;
      g.strokeStyle = "rgba(235,240,225,.9)";
      g.beginPath();
      g.moveTo(hx2, hy2 - 1);
      g.lineTo(hx2, hy2 + 4 * sc);
      g.stroke();
      g.strokeStyle = "rgb(215,225,235)";
      g.lineWidth = Math.max(1, Math.round(sc));
      g.beginPath();
      g.moveTo(hx2, hy2 + 4 * sc);
      g.lineTo(hx2, hy2 + 9 * sc);
      g.arc(hx2 - 2.5 * sc, hy2 + 9 * sc, 2.5 * sc, 0, Math.PI);
      g.lineTo(hx2 - 5 * sc, hy2 + 7 * sc);
      g.stroke();
      g.fillStyle = "rgba(255,255,255,.8)";
      g.fillRect(Math.round(hx2 - 1), Math.round(hy2 + 6 * sc), 1, 1);
    }
    g.restore();
  }

  /** ZackDS on the west bank with his fishing pole, as a standing picture in the scene. */
  private drawZack(g: G, proj: (p: V3) => [number, number, number] | null) {
    if (!this.zackCv) {
      const c = document.createElement("canvas");
      c.width = 44;
      c.height = 40;
      const cg = c.getContext("2d");
      if (cg) drawPerson(cg, LOOKS.zackds, 18, 36, 1, 0, 0);
      this.zackCv = c;
    }
    const q = proj([ZACK_SPOT.x + 0.2, BANK, ZACK_SPOT.z]);
    if (!q) return;
    const s = (FOV_F * 1.9) / q[2] / 28;
    if (s < 0.1) return;
    const w = 44 * s, h = 40 * s;
    const was = g.imageSmoothingEnabled;
    g.imageSmoothingEnabled = false;
    g.drawImage(this.zackCv, q[0] - 18 * s, q[1] - 36 * s, w, h);
    g.imageSmoothingEnabled = was;
  }

  /** A ladder up the west bank near ZackDS, with a bobbing sign: the way out of the river. */
  private drawLadder(g: G, proj: (p: V3) => [number, number, number] | null, T: number) {
    const lx = CLIMB_SPOT.x + 0.08, lz = CLIMB_SPOT.z;
    const rails = [lz - 0.35, lz + 0.35];
    g.lineWidth = 1.5;
    g.strokeStyle = "#c9a15a";
    for (const rz of rails) {
      const a = proj([lx, -0.4, rz]), b = proj([lx, BANK + 0.4, rz]);
      if (!a || !b) return;
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    }
    g.lineWidth = 1;
    for (let y = -0.2; y < BANK + 0.3; y += 0.45) {
      const a = proj([lx, y, rails[0]]), b = proj([lx, y, rails[1]]);
      if (a && b) { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    }
    const m = proj([lx, BANK + 1.5 + Math.sin(T * 4) * 0.12, lz]);
    if (!m) return;
    const sz = Math.max(7, Math.min(26, (FOV_F * 0.9) / m[2]));
    g.fillStyle = "#1a1408";
    g.fillRect(m[0] - sz / 2 - 1, m[1] - sz / 2 - 1, sz + 2, sz + 2);
    g.fillStyle = "#f6d24a";
    g.fillRect(m[0] - sz / 2, m[1] - sz / 2, sz, sz);
    g.fillStyle = "#3a2a08";
    const h = sz * 0.3;
    g.beginPath();
    g.moveTo(m[0], m[1] - h);
    g.lineTo(m[0] + h, m[1] + h * 0.2);
    g.lineTo(m[0] + h * 0.35, m[1] + h * 0.2);
    g.lineTo(m[0] + h * 0.35, m[1] + h);
    g.lineTo(m[0] - h * 0.35, m[1] + h);
    g.lineTo(m[0] - h * 0.35, m[1] + h * 0.2);
    g.lineTo(m[0] - h, m[1] + h * 0.2);
    g.closePath();
    g.fill();
  }

  draw(g: G, d: Dive) {
    const T = this.tt;
    if (!this.img) {
      this.img = g.createImageData(DW, DH);
      this.px = this.img.data;
    }
    const px = this.px as Uint8ClampedArray;
    const cam: V3 = [d.x, d.y, d.z];
    const cy = Math.cos(d.yaw), sy = Math.sin(d.yaw), cp = Math.cos(d.pitch), sp = Math.sin(d.pitch);
    const fwd: V3 = [sy * cp, sp, cy * cp];
    const right: V3 = [cy, 0, -sy];
    const up: V3 = [-sy * sp, cp, -cy * sp];
    const above = d.y > HEAD_OUT;
    const pal = SKY[this.tod];
    const fogC = above ? ([pal.hor[0] * pal.tint[0], pal.hor[1] * pal.tint[1], pal.hor[2] * pal.tint[2]] as V3) : water(d.y);
    const bed = -DEPTH;
    const tmp: V3 = [0, 0, 0];
    const wallCol = (u: number, y: number, out: V3) => {
      const n = hash2(Math.floor(u * 2.2), Math.floor(y * 2.6));
      if (y > BANK - 0.55) {
        out[0] = 58 + 34 * n; out[1] = 112 + 44 * n; out[2] = 40 + 10 * n;
      } else if (y > -0.2 && y < 0.2) {
        out[0] = 52; out[1] = 42; out[2] = 32;
      } else {
        const band = hash2(Math.floor(y * 0.9), 3);
        const k = 0.78 + 0.45 * n;
        out[0] = (112 + band * 36) * k; out[1] = (82 + band * 26) * k; out[2] = (54 + band * 14) * k;
        if (hash2(Math.floor(u * 1.3), Math.floor(y * 1.5)) > 0.9) { out[0] = 112 * k; out[1] = 112 * k; out[2] = 106 * k; }
      }
    };
    const wc: V3 = [0, 0, 0];
    // --- The water, the river bed, the surface, the banks and the sky, per cell.
    for (let sy2 = 0; sy2 < DH; sy2 += CELL) {
      for (let sx2 = 0; sx2 < DW; sx2 += CELL) {
        const a = (sx2 + CELL / 2 - DW / 2) / FOV_F;
        const b = (sy2 + CELL / 2 - DH / 2) / FOV_F;
        let dx = fwd[0] + right[0] * a - up[0] * b;
        let dy = fwd[1] + right[1] * a - up[1] * b;
        let dz = fwd[2] + right[2] * a - up[2] * b;
        const len = Math.hypot(dx, dy, dz);
        dx /= len; dy /= len; dz /= len;
        let r = fogC[0], gg = fogC[1], bb = fogC[2];
        const INF = 1e9;
        let tFloor = INF, tSurf = INF;
        if (!above) {
          if (dy < -0.002) tFloor = (cam[1] - bed) / -dy;
          else if (dy > 0.002) tSurf = -cam[1] / dy;
        } else if (dy < -0.002) tSurf = cam[1] / -dy;
        // The banks: four walls round the swimming area.
        let tWall = INF, axisX = false;
        if (dx > 1e-4) { const t = (XMAX - cam[0]) / dx; if (t < tWall) { tWall = t; axisX = true; } }
        else if (dx < -1e-4) { const t = (XMIN - cam[0]) / dx; if (t < tWall) { tWall = t; axisX = true; } }
        if (dz > 1e-4) { const t = (ZMAX - cam[2]) / dz; if (t < tWall) { tWall = t; axisX = false; } }
        else if (dz < -1e-4) { const t = (ZMIN - cam[2]) / dz; if (t < tWall) { tWall = t; axisX = false; } }
        const wy = cam[1] + dy * tWall;
        const tNear = Math.min(tFloor, tSurf);
        if (tWall < tNear && wy >= bed && wy <= BANK) {
          const u = axisX ? cam[2] + dz * tWall : cam[0] + dx * tWall;
          wallCol(u, wy, wc);
          if (above) {
            const sh = (axisX ? 0.92 : 0.78) * (wy < 0 ? 0.6 : 1);
            const f = 1 - Math.exp(-tWall / 60);
            r = mix(wc[0] * sh * pal.tint[0], fogC[0], f); gg = mix(wc[1] * sh * pal.tint[1], fogC[1], f); bb = mix(wc[2] * sh * pal.tint[2], fogC[2], f);
          } else {
            const dep = clamp(-wy / DEPTH);
            const sh = (axisX ? 0.8 : 0.66) * (1 - dep * 0.35);
            this.lightAt(cam[0] + dx * tWall, wy, cam[2] + dz * tWall, cam, tmp);
            const f = 1 - Math.exp(-tWall / 26);
            r = mix(wc[0] * (sh + tmp[0] * 0.7), fogC[0], f); gg = mix(wc[1] * (sh + tmp[1] * 0.7), fogC[1], f); bb = mix(wc[2] * (sh + tmp[2] * 0.7), fogC[2], f);
          }
        } else if (tFloor < INF) {
          const t = tFloor;
          const f = 1 - Math.exp(-t / 13);
          if (f < 0.985) {
            const hx = cam[0] + dx * t, hz = cam[2] + dz * t;
            const cx = Math.floor(hx * 1.6), cz = Math.floor(hz * 1.6);
            const n = hash2(cx, cz);
            const big = hash2(Math.floor(hx / 3), Math.floor(hz / 3));
            let br = 0.62, bg = 0.57, bbl = 0.42;
            if (big > 0.7 && n > 0.35) { br = 0.42; bg = 0.44; bbl = 0.45; }
            const rip = 0.9 + 0.1 * Math.sin(hx * 2.2 + Math.sin(hz * 1.3) * 2);
            const sh = (0.75 + n * 0.5) * rip;
            this.lightAt(hx, bed, hz, cam, tmp);
            const amb = 0.42 + 0.12 * (1 - clamp(-cam[1] / DEPTH));
            const lr = (amb + tmp[0]) * sh, lg = (amb + tmp[1]) * sh, lb = (amb + tmp[2]) * sh;
            const sr = 255 * br * lr, sg = 255 * bg * lg, sb = 255 * bbl * lb;
            r = mix(sr, fogC[0], f); gg = mix(sg, fogC[1], f); bb = mix(sb, fogC[2], f);
          }
        } else if (tSurf < INF) {
          const t = tSurf;
          const hx = cam[0] + dx * t, hz = cam[2] + dz * t;
          const w = 0.5 + 0.25 * Math.sin(hx * 0.9 + T * 0.9) + 0.25 * Math.sin(hz * 1.2 - T * 0.7 + hx * 0.3);
          if (!above) {
            const f = 1 - Math.exp(-t / 14);
            const sr = 120 + 110 * w, sg = 205 + 40 * w, sb = 200 + 40 * w;
            r = mix(sr, fogC[0], f * 0.8); gg = mix(sg, fogC[1], f * 0.8); bb = mix(sb, fogC[2], f * 0.8);
          } else {
            // The river seen from above: murky green, with the sky on it.
            const refl = clamp(0.1 + 0.5 * (1 - -dy), 0, 0.7);
            const sp = Math.max(0, Math.sin(hx * 3.1 + T * 2.2) * Math.sin(hz * 2.7 - T * 1.7)) ** 6;
            const wr = 26 + 20 * w, wg = 96 + 36 * w, wb = 96 + 30 * w;
            const sr = (mix(wr, pal.hor[0], refl) + sp * 90) * pal.tint[0];
            const sg = (mix(wg, pal.hor[1], refl) + sp * 90) * pal.tint[1];
            const sb = (mix(wb, pal.hor[2], refl) + sp * 90) * pal.tint[2];
            const f = 1 - Math.exp(-t / 70);
            r = mix(sr, fogC[0], f); gg = mix(sg, fogC[1], f); bb = mix(sb, fogC[2], f);
          }
        } else if (above) {
          // The sky, a line of trees beyond the banks, and the sun or moon.
          const az = Math.atan2(dx, dz);
          const th = 0.05 + 0.09 * hash2(Math.floor(az * 26), 7) + 0.04 * Math.sin(az * 5);
          if (dy < th) {
            const k = 0.8 + 0.4 * hash2(Math.floor(az * 70), Math.floor(dy * 60));
            r = pal.tree[0] * k; gg = pal.tree[1] * k; bb = pal.tree[2] * k;
          } else {
            const k = clamp(dy * 2.4);
            r = mix(pal.hor[0], pal.top[0], k); gg = mix(pal.hor[1], pal.top[1], k); bb = mix(pal.hor[2], pal.top[2], k);
            const sd = dx * pal.sunDir[0] + dy * pal.sunDir[1] + dz * pal.sunDir[2];
            if (sd > 0.9975) { r = pal.sun[0]; gg = pal.sun[1]; bb = pal.sun[2]; }
            else if (sd > 0.985) { const q = (sd - 0.985) / 0.0125; r = mix(r, pal.sun[0], q * 0.5); gg = mix(gg, pal.sun[1], q * 0.5); bb = mix(bb, pal.sun[2], q * 0.5); }
            if (this.tod === "night" && hash2(Math.floor(az * 90), Math.floor(dy * 90)) > 0.994) { r = 235; gg = 235; bb = 255; }
          }
        }
        const R = clamp(r, 0, 255), Gc = clamp(gg, 0, 255), B = clamp(bb, 0, 255);
        for (let yy = 0; yy < CELL; yy++) {
          for (let xx = 0; xx < CELL; xx++) {
            const i = ((sy2 + yy) * DW + (sx2 + xx)) * 4;
            px[i] = R; px[i + 1] = Gc; px[i + 2] = B; px[i + 3] = 255;
          }
        }
      }
    }
    g.putImageData(this.img as ImageData, 0, 0);

    const proj = (p: V3): [number, number, number] | null => {
      const rx = p[0] - cam[0], ry = p[1] - cam[1], rz = p[2] - cam[2];
      const zc = rx * fwd[0] + ry * fwd[1] + rz * fwd[2];
      if (zc < 0.25) return null;
      const xc = rx * right[0] + ry * right[1] + rz * right[2];
      const yc = rx * up[0] + ry * up[1] + rz * up[2];
      return [DW / 2 + (FOV_F * xc) / zc, DH / 2 - (FOV_F * yc) / zc, zc];
    };
    // --- Glows of the drifting spells.
    g.save();
    g.globalCompositeOperation = "lighter";
    if (!above) for (const o of this.orbs) {
      const q = proj([o.x, o.y, o.z]);
      if (!q || q[2] > 26) continue;
      const rad = Math.max(2, (FOV_F * 0.55) / q[2]);
      const al = (1 - q[2] / 26) * (0.6 + 0.4 * Math.sin(T * 3 + o.ph));
      const gr = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], rad * 2.2);
      gr.addColorStop(0, `rgba(${o.col[0]},${o.col[1]},${o.col[2]},${0.9 * al})`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr;
      g.fillRect(q[0] - rad * 2.2, q[1] - rad * 2.2, rad * 4.4, rad * 4.4);
    }
    g.restore();

    // --- Rocks and the crocodile, far to near.
    const faces: Face[] = [];
    if (!above) for (let i = 0; i < this.rocks.length; i++) {
      const rp = this.rockPos[i];
      if (Math.abs(rp.x - cam[0]) > 24 || Math.abs(rp.z - cam[2]) > 24) continue;
      for (const f of this.rocks[i]) faces.push(f);
    }
    if (!above) for (const f of this.croc(d)) faces.push(f);
    type Item = { pts: [number, number][]; z: number; col: string };
    const items: Item[] = [];
    const ltmp: V3 = [0, 0, 0];
    for (const f of faces) {
      const pts: [number, number][] = [];
      let zs = 0, cx = 0, cy2 = 0, cz = 0, behind = false;
      for (const v of f.p) {
        const q = proj(v);
        if (!q) { behind = true; break; }
        pts.push([q[0], q[1]]);
        zs += q[2];
        cx += v[0]; cy2 += v[1]; cz += v[2];
      }
      if (behind) continue;
      const k = f.p.length;
      zs /= k; cx /= k; cy2 /= k; cz /= k;
      if (zs > 30) continue;
      // Skip faces that turn away from the eye (all our solids are closed).
      const nl = Math.hypot(f.n[0], f.n[1], f.n[2]) || 1;
      const nx = f.n[0] / nl, ny = f.n[1] / nl, nz = f.n[2] / nl;
      const vx = cam[0] - cx, vy = cam[1] - cy2, vz = cam[2] - cz;
      if (nx * vx + ny * vy + nz * vz < -0.2 && !f.glow) continue;
      this.lightAt(cx, cy2, cz, cam, ltmp);
      const dep = clamp(-cy2 / DEPTH);
      const amb = (0.42 + 0.3 * Math.max(0, ny)) * (1 - dep * 0.3);
      const gl = f.glow ?? 0;
      const lr = amb + ltmp[0] + gl, lg = amb + ltmp[1] + gl, lb = amb + ltmp[2] + gl;
      const fogK = 1 - Math.exp(-zs / 12);
      const rr = mix(f.c[0] * lr, fogC[0], fogK), gg2 = mix(f.c[1] * lg, fogC[1], fogK), bb2 = mix(f.c[2] * lb, fogC[2], fogK);
      items.push({ pts, z: zs, col: `rgb(${clamp(rr, 0, 255) | 0},${clamp(gg2, 0, 255) | 0},${clamp(bb2, 0, 255) | 0})` });
    }
    items.sort((a, b) => b.z - a.z);
    for (const it of items) {
      g.fillStyle = it.col;
      g.beginPath();
      g.moveTo(it.pts[0][0], it.pts[0][1]);
      for (let i = 1; i < it.pts.length; i++) g.lineTo(it.pts[i][0], it.pts[i][1]);
      g.closePath();
      g.fill();
    }

    // --- A glint on the hook when it is near enough to catch the light.
    const hk = this.hookAt(d);
    const hq = proj(hk);
    if (!above && !d.tugged && hq && hq[2] < 9) {
      const al = (1 - hq[2] / 9) * (0.55 + 0.45 * Math.sin(T * 6));
      g.save();
      g.globalCompositeOperation = "lighter";
      g.strokeStyle = `rgba(255,255,255,${al})`;
      g.lineWidth = 1;
      const s = 3 + 5 / hq[2];
      g.beginPath();
      g.moveTo(hq[0] - s, hq[1]); g.lineTo(hq[0] + s, hq[1]);
      g.moveTo(hq[0], hq[1] - s); g.lineTo(hq[0], hq[1] + s);
      g.stroke();
      g.restore();
    }

    // --- Bubbles, the dark edges of a murky dive, a red flush when the breath runs low.
    if (d.tugged || (!above && d.grip > 0.03)) this.drawHand(g, d, proj);
    if (above) {
      this.drawZack(g, proj);
      this.drawLadder(g, proj, T);
    }
    g.fillStyle = "rgba(220,245,250,.5)";
    if (!above) for (const b of this.bubbles) g.fillRect(Math.round(b.x), Math.round(b.y), b.s, b.s);
    const vg = g.createRadialGradient(DW / 2, DH / 2, DH * 0.3, DW / 2, DH / 2, DW * 0.62);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, above ? "rgba(0,12,20,.22)" : "rgba(0,8,10,.6)");
    g.fillStyle = vg;
    g.fillRect(0, 0, DW, DH);
    if (!above && d.breath < 10) {
      g.fillStyle = `rgba(200,20,20,${(1 - d.breath / 10) * (0.25 + 0.12 * Math.sin(T * 8))})`;
      g.fillRect(0, 0, DW, DH);
    }
    if (d.end === "bitten") {
      g.fillStyle = "rgba(170,0,0,.7)";
      g.fillRect(0, 0, DW, DH);
    }
  }
}
