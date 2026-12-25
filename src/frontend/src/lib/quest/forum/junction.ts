/**
 * The junction north of the ghost town: the road climbs from the town, bends to the right and splits in two. One way
 * goes straight up into the Bear Hills; the other goes east-north-east towards the Armillaria, where two gatekeepers
 * (XanderBrendon and Smugandcomfy) stand across the track until the hero says WebTree sent her or him.
 */
import { LOOKS, drawPerson, hash, type Look } from "./art";
import { pine, vnoise } from "./bears";
import type { TimeOfDay } from "./scene";

export const JW = 480;
export const JH = 270;
const HERO_SPEED = 88;

/** The road: from the south edge up and round to the fork, then the two branches. */
const TRUNK: [number, number][] = [[150, 270], [150, 214], [168, 178], [206, 154], [240, 142]];
const HILLS_BRANCH: [number, number][] = [[240, 142], [242, 100], [240, 50], [240, 0]];
const ARM_BRANCH: [number, number][] = [[240, 142], [300, 126], [370, 98], [430, 76], [480, 62]];

/** The gate: the hero cannot walk past this x until the gatekeepers let her or him through. */
export const GATE_X = 336;
const HILLS_GAP = { x0: 216, x1: 266 };
const ARM_GAP = { y0: 30, y1: 98 };

export interface JunctionHud {
  banner: string;
  gateOpen: boolean;
  /** Close enough to a gatekeeper to talk. */
  nearGate: boolean;
}

export class JunctionScene {
  tod: TimeOfDay;
  hx = 150;
  hy = 262;
  face: 1 | -1 = 1;
  private tx: number | null = null;
  private ty = 0;
  moving = false;
  clock = 0;
  gateOpen = false;
  paused = false;
  /** Where the hero has left the map: "town", "hills" or "armillaria". */
  exit: "" | "town" | "hills" | "armillaria" = "";
  talkRequest = false;
  banner = "";
  private bannerT = 0;
  private talkCool = 0;
  private wantTalk = false;
  private bg: HTMLCanvasElement | null = null;

  constructor(tod: TimeOfDay, gateOpen: boolean, from: "town" | "hills" | "armillaria" = "town") {
    this.tod = tod;
    this.gateOpen = gateOpen;
    if (from === "hills") {
      this.hx = 240;
      this.hy = 22;
    } else if (from === "armillaria") {
      this.hx = JW - 20;
      this.hy = 66;
      this.face = -1;
    }
  }

  /** Where the two gatekeepers stand: across the track, or beside it once they have let the hero through. */
  gatekeepers(): { x: number; y: number; look: Look; name: string; face: 1 | -1 }[] {
    if (this.gateOpen) {
      return [
        { x: 366, y: 132, look: LOOKS.xander, name: "XanderBrendon", face: -1 },
        { x: 380, y: 64, look: LOOKS.smug, name: "Smugandcomfy", face: -1 },
      ];
    }
    return [
      { x: 366, y: 106, look: LOOKS.xander, name: "XanderBrendon", face: -1 },
      { x: 376, y: 88, look: LOOKS.smug, name: "Smugandcomfy", face: -1 },
    ];
  }

  setBanner(text: string) {
    this.banner = text;
    this.bannerT = 3.2;
  }

  hud(): JunctionHud {
    return { banner: this.bannerT > 0 ? this.banner : "", gateOpen: this.gateOpen, nearGate: !this.gateOpen && this.hx > GATE_X - 70 && this.hy < 150 };
  }

  tap(x: number, y: number) {
    if (this.paused || this.exit) return;
    for (const k of this.gateOpen ? [] : this.gatekeepers()) {
      if (Math.abs(x - k.x) < 16 && y > k.y - 40 && y < k.y + 8) {
        // Walk up to the gate: the talk starts when the hero is close.
        this.tx = Math.min(GATE_X - 8, k.x - 30);
        this.ty = k.y;
        this.wantTalk = true;
        return;
      }
    }
    this.wantTalk = false;
    this.tx = Math.max(6, Math.min(JW - 2, x));
    this.ty = Math.max(0, Math.min(JH - 2, y));
    // A tap near the far end of a road means "walk out of the map".
    if (this.gateOpen && x > JW - 40 && y >= ARM_GAP.y0 && y <= ARM_GAP.y1) this.tx = JW - 2;
    if (y < 24 && x >= HILLS_GAP.x0 && x <= HILLS_GAP.x1) this.ty = 0;
    // A tap near the bottom edge means "go home".
    if (y > JH - 34 && Math.abs(x - 150) < 60) this.ty = JH - 2;
  }

  update(dt: number) {
    this.clock += dt;
    if (this.bannerT > 0) this.bannerT -= dt;
    if (this.talkCool > 0) this.talkCool -= dt;
    if (this.paused || this.exit) return;
    this.moving = false;
    if (this.tx !== null) {
      const dx = this.tx - this.hx;
      const dy = this.ty - this.hy;
      const d = Math.hypot(dx, dy);
      const step = HERO_SPEED * dt;
      if (d <= step) {
        this.hx = this.tx;
        this.hy = this.ty;
        this.tx = null;
        if (this.wantTalk) {
          this.wantTalk = false;
          this.talkRequest = true;
        }
      } else {
        this.hx += (dx / d) * step;
        this.hy += (dy / d) * step;
        this.moving = true;
        if (Math.abs(dx) > 1) this.face = dx < 0 ? -1 : 1;
      }
    }
    // Trees close in everywhere except the three ways out.
    const inHillsGap = this.hx >= HILLS_GAP.x0 && this.hx <= HILLS_GAP.x1;
    const inArmGap = this.hy >= ARM_GAP.y0 && this.hy <= ARM_GAP.y1;
    this.hx = Math.max(6, Math.min(JW - 2, this.hx));
    if (!inHillsGap && this.hy < 16) this.hy = 16;
    if (!inArmGap && this.hx > JW - 12) this.hx = JW - 12;
    // The gate.
    if (!this.gateOpen && this.hx > GATE_X - 6) {
      this.hx = GATE_X - 6;
      this.tx = null;
      if (this.talkCool <= 0) {
        this.talkRequest = true;
        this.talkCool = 2.5;
      }
    }
    if (this.hy >= JH - 2) this.exit = "town";
    else if (this.hy <= 3 && inHillsGap) this.exit = "hills";
    else if (this.hx >= JW - 6 && inArmGap && this.gateOpen) this.exit = "armillaria";
  }

  private background(): HTMLCanvasElement {
    if (this.bg) return this.bg;
    const cv = document.createElement("canvas");
    cv.width = JW;
    cv.height = JH;
    const g = cv.getContext("2d");
    if (!g) return cv;
    const night = this.tod === "night";
    // The road as a dense list of points, so every pixel can find its distance to it.
    const dense: [number, number][] = [];
    const sample = (pts: [number, number][]) => {
      const f = (t: number): [number, number] => {
        const i = Math.min(pts.length - 2, Math.floor(t));
        const u = t - i;
        // Catmull-Rom through the points, so the road bends in smooth curves.
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
        const c = (a: number, b: number, c2: number, d: number) => 0.5 * (2 * b + (-a + c2) * u + (2 * a - 5 * b + 4 * c2 - d) * u * u + (-a + 3 * b - 3 * c2 + d) * u * u * u);
        return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])];
      };
      for (let t = 0; t <= pts.length - 1.001; t += 0.02) dense.push(f(t));
    };
    sample(TRUNK);
    sample(HILLS_BRANCH);
    sample(ARM_BRANCH);
    const img = g.createImageData(JW, JH);
    const d = img.data;
    // Distance to the road, kept in a grid for the trees and the details below.
    const dist = new Float32Array(JW * JH);
    for (let y = 0; y < JH; y++) {
      for (let x = 0; x < JW; x++) {
        let m = 1e9;
        for (let k = 0; k < dense.length; k++) {
          const dx = dense[k][0] - x;
          const dy = dense[k][1] - y;
          const v = dx * dx + dy * dy;
          if (v < m) m = v;
        }
        dist[y * JW + x] = Math.sqrt(m);
      }
    }
    for (let y = 0; y < JH; y++) {
      for (let x = 0; x < JW; x++) {
        const i = (y * JW + x) * 4;
        // Forest floor: patchy moss, needles and dark earth, in muted colours.
        const n = vnoise(x / 14, y / 9, 14) * 0.5 + vnoise(x / 3.3, y / 2.4, 16) * 0.3 + hash(x, y, 18) * 0.2;
        const moss = vnoise(x / 38, y / 26, 19);
        const k = 0.62 + n * 0.55;
        let r = (night ? 26 : 70) * k;
        let gg = (night ? 40 : 92) * k * (0.85 + moss * 0.3);
        let b2 = (night ? 34 : 50) * k;
        // Needles and dead leaves scattered over everything.
        const lit = hash(x, y, 31);
        if (lit > 0.965) {
          r += night ? 14 : 46;
          gg += night ? 8 : 20;
          b2 += night ? 2 : 4;
        } else if (lit < 0.02) {
          r *= 0.6;
          gg *= 0.6;
          b2 *= 0.6;
        }
        // The road: its width wanders, the edge is ragged and the grass has crept in at the sides.
        const wob = vnoise(x / 22, y / 22, 40) * 12 - 6 + (hash(x, y, 41) - 0.5) * 7;
        const w = 22 + wob;
        const dd = dist[y * JW + x];
        if (dd < w) {
          const core = Math.max(0, 1 - dd / w);
          const t = vnoise(x / 5, y / 4, 42) * 0.5 + hash(x, y, 43) * 0.5;
          const dr = (night ? 70 : 176) * (0.72 + t * 0.5) * (0.8 + core * 0.25);
          const dg = (night ? 52 : 136) * (0.72 + t * 0.5) * (0.8 + core * 0.25);
          const db = (night ? 38 : 94) * (0.72 + t * 0.5) * (0.8 + core * 0.2);
          // Blend into the forest floor near the edge so it is never a hard line.
          const edge = Math.min(1, (w - dd) / 5);
          const blend = edge * edge * (3 - 2 * edge);
          r = r + (dr - r) * blend;
          gg = gg + (dg - gg) * blend;
          b2 = b2 + (db - b2) * blend;
          // Two ruts where the carts have gone, darker and with a paler crown between them.
          const off = Math.abs(dd - 8);
          if (dd > 2 && off < 1.6 && vnoise(x / 18, y / 18, 44) > 0.3) {
            r *= 0.78;
            gg *= 0.78;
            b2 *= 0.78;
          }
          // Tufts of grass growing up the middle, and the odd stone.
          if (dd < 4 && vnoise(x / 3, y / 3, 45) > 0.72) {
            r = r * 0.55 + 24;
            gg = gg * 0.8 + 34;
            b2 = b2 * 0.55 + 10;
          }
          if (hash(x, y, 46) > 0.992) {
            r = night ? 80 : 168;
            gg = night ? 76 : 160;
            b2 = night ? 70 : 148;
          }
        }
        d[i] = Math.min(255, r);
        d[i + 1] = Math.min(255, gg);
        d[i + 2] = Math.min(255, b2);
        d[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    // Puddles in the ruts, and fallen leaves across the road.
    for (let i = 0; i < 14; i++) {
      const [px, py] = dense[Math.floor(hash(i, 70, 71) * dense.length)];
      g.fillStyle = night ? "rgba(30,44,70,0.55)" : "rgba(86,104,112,0.5)";
      g.beginPath();
      g.ellipse(px + (hash(i, 72, 73) - 0.5) * 10, py + (hash(i, 74, 75) - 0.5) * 10, 4 + hash(i, 76, 77) * 5, 1.6 + hash(i, 78, 79) * 1.4, 0, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 90; i++) {
      const [px, py] = dense[Math.floor(hash(i, 80, 81) * dense.length)];
      g.fillStyle = hash(i, 82, 83) > 0.5 ? (night ? "#3a2a1a" : "#8a5a2a") : night ? "#2a3016" : "#9a8a3a";
      g.fillRect(px + (hash(i, 84, 85) - 0.5) * 34, py + (hash(i, 86, 87) - 0.5) * 34, 2, 1);
    }
    // Roots and fallen branches lying across the verge.
    g.strokeStyle = night ? "#1a140e" : "#3a2a1c";
    g.lineWidth = 1.4;
    for (let i = 0; i < 22; i++) {
      const [px, py] = dense[Math.floor(hash(i, 90, 91) * dense.length)];
      const side = hash(i, 92, 93) > 0.5 ? 1 : -1;
      const sx = px + side * (20 + hash(i, 94, 95) * 6);
      const sy = py + (hash(i, 96, 97) - 0.5) * 16;
      g.beginPath();
      g.moveTo(sx, sy);
      g.quadraticCurveTo(sx - side * 6, sy + 3, sx - side * (10 + hash(i, 98, 99) * 8), sy + 1);
      g.stroke();
    }
    // A signpost where the road splits.
    g.fillStyle = "#4a3422";
    g.fillRect(252, 126, 3, 22);
    g.fillStyle = "#7a5a38";
    g.fillRect(244, 120, 22, 7);
    g.fillRect(256, 129, 20, 6);
    g.fillStyle = "#e8d8b0";
    g.fillRect(246, 122, 5, 1);
    g.fillRect(246, 124, 8, 1);
    g.fillRect(258, 131, 6, 1);
    g.fillRect(258, 133, 9, 1);
    // Pines all around, kept off the road.
    const onRoad = (x: number, y: number) => dist[Math.max(0, Math.min(JH - 1, Math.round(y))) * JW + Math.max(0, Math.min(JW - 1, Math.round(x)))] < 33;
    const trees: [number, number, number][] = [];
    for (let i = 0; i < 260; i++) {
      const x = hash(i, 61, 1) * JW;
      const y = 14 + hash(i, 62, 2) * (JH - 10);
      if (onRoad(x, y)) continue;
      trees.push([x, y, 0.8 + hash(i, 63, 3) * 0.55]);
    }
    trees.sort((a, b) => a[1] - b[1]);
    for (const [x, y, s] of trees) pine(g, x, y, s, night);
    this.bg = cv;
    return cv;
  }

  private person(g: CanvasRenderingContext2D, look: Look, x: number, y: number, face: number, step: number) {
    g.save();
    g.imageSmoothingEnabled = false;
    g.scale(2, 2);
    drawPerson(g, look, x / 2, y / 2, face, step, 0);
    g.restore();
  }

  draw(g: CanvasRenderingContext2D) {
    g.imageSmoothingEnabled = true;
    g.drawImage(this.background(), 0, 0);
    const step = this.moving ? (Math.floor(this.clock * 8) % 2 === 0 ? 1 : 2) : 0;
    type Item = { y: number; draw: () => void };
    const list: Item[] = [];
    for (const k of this.gatekeepers()) list.push({ y: k.y, draw: () => this.person(g, k.look, k.x, k.y, k.face, 0) });
    list.push({ y: this.hy, draw: () => this.person(g, LOOKS.hero, this.hx, this.hy, this.face, step) });
    list.sort((a, b) => a.y - b.y);
    for (const it of list) it.draw();
    // Hints at the three ways: arrows at the ends of the road.
    g.fillStyle = "rgba(255,230,140,0.85)";
    const bob = Math.sin(this.clock * 3) * 2;
    const arrow = (x: number, y: number, dir: "u" | "r" | "d") => {
      g.beginPath();
      if (dir === "u") {
        g.moveTo(x, y - 7 + bob);
        g.lineTo(x - 6, y + 2 + bob);
        g.lineTo(x + 6, y + 2 + bob);
      } else if (dir === "r") {
        g.moveTo(x + 7 + bob, y);
        g.lineTo(x - 2 + bob, y - 6);
        g.lineTo(x - 2 + bob, y + 6);
      } else {
        g.moveTo(x, y + 7 + bob);
        g.lineTo(x - 6, y - 2 + bob);
        g.lineTo(x + 6, y - 2 + bob);
      }
      g.fill();
    };
    arrow(240, 14, "u");
    if (this.gateOpen) arrow(JW - 14, 64, "r");
    arrow(150, JH - 12, "d");
    const veil: Record<TimeOfDay, string> = { dusk: "rgba(120,50,70,0.14)", dawn: "rgba(255,170,150,0.1)", midday: "rgba(255,244,200,0.03)", night: "rgba(10,16,44,0.42)" };
    g.fillStyle = veil[this.tod];
    g.fillRect(0, 0, JW, JH);
    const vg = g.createRadialGradient(JW / 2, JH / 2, JH * 0.4, JW / 2, JH / 2, JW * 0.66);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(10,4,12,0.5)");
    g.fillStyle = vg;
    g.fillRect(0, 0, JW, JH);
  }
}
