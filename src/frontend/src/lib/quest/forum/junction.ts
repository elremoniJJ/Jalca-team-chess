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
    const img = g.createImageData(JW, JH);
    const d = img.data;
    for (let y = 0; y < JH; y++) {
      for (let x = 0; x < JW; x++) {
        const n = vnoise(x / 14, y / 9, 14) * 0.55 + vnoise(x / 3.3, y / 2.4, 16) * 0.3 + hash(x, y, 18) * 0.15;
        const k = 0.7 + n * 0.5;
        const patch = vnoise(x / 60, y / 40, 19) > 0.5 ? 1 : 0.3;
        const i = (y * JW + x) * 4;
        d[i] = Math.min(255, (night ? 30 : 84) * k * (1 - patch * 0.22) + (night ? 4 : 24));
        d[i + 1] = Math.min(255, (night ? 50 : 116) * k * (0.85 + patch * 0.2));
        d[i + 2] = Math.min(255, (night ? 42 : 60) * k);
        d[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    // The road: a broad trodden band, edged with stones and worn paler in the middle.
    const stroke = (pts: [number, number][], w: number, col: string) => {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.lineCap = "round";
      g.lineJoin = "round";
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2;
        const my = (pts[i][1] + pts[i + 1][1]) / 2;
        g.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      const last = pts[pts.length - 1];
      g.lineTo(last[0], last[1]);
      g.stroke();
    };
    for (const pts of [TRUNK, HILLS_BRANCH, ARM_BRANCH]) {
      stroke(pts, 40, night ? "#2a2218" : "#5a4630");
      stroke(pts, 34, night ? "#3a2e22" : "#7a6244");
      stroke(pts, 18, night ? "#44362a" : "#8c7452");
    }
    // Wheel ruts and pebbles along the road.
    for (let i = 0; i < 160; i++) {
      const pts = i % 3 === 0 ? ARM_BRANCH : i % 3 === 1 ? HILLS_BRANCH : TRUNK;
      const t = hash(i, 3, 4) * (pts.length - 1);
      const a = pts[Math.floor(t)];
      const b = pts[Math.min(pts.length - 1, Math.floor(t) + 1)];
      const f = t - Math.floor(t);
      const x = a[0] + (b[0] - a[0]) * f + (hash(i, 5, 6) - 0.5) * 30;
      const y = a[1] + (b[1] - a[1]) * f + (hash(i, 7, 8) - 0.5) * 30;
      g.fillStyle = night ? "rgba(90,84,74,0.6)" : "rgba(168,154,128,0.7)";
      g.fillRect(x, y, 2, 1.5);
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
    const onRoad = (x: number, y: number) => {
      for (const pts of [TRUNK, HILLS_BRANCH, ARM_BRANCH]) {
        for (let i = 0; i < pts.length - 1; i++) {
          const [x0, y0] = pts[i];
          const [x1, y1] = pts[i + 1];
          const l2 = (x1 - x0) ** 2 + (y1 - y0) ** 2 || 1;
          const t = Math.max(0, Math.min(1, ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / l2));
          if (Math.hypot(x - (x0 + t * (x1 - x0)), y - (y0 + t * (y1 - y0))) < 34) return true;
        }
      }
      return false;
    };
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
