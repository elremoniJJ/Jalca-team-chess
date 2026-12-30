/**
 * The junction north of the ghost town: the road climbs from the town, bends to the right and splits in two. One way
 * goes straight up into the Bear Hills; the other goes east-north-east towards the Armillaria, where two gatekeepers
 * (XanderBrendon and Smugandcomfy) stand across the track until the hero says WebTree sent her or him.
 */
import { drawSorted } from "./dance";
import { LOOKS, drawPerson, hash, type Look } from "./art";
import { pine, vnoise } from "./bears";
import { Robot, drawRobot } from "./hero-power";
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
  /** Which gatekeeper was tapped last: 0 is XanderBrendon, 1 is Smugandcomfy. */
  talkWho = 0;
  banner = "";
  private bannerT = 0;
  private talkCool = 0;
  private wantTalk = false;
  /** The way round the trees to the tapped spot (the next point first). */
  private route: [number, number][] = [];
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
      { x: 350, y: 118, look: LOOKS.xander, name: "XanderBrendon", face: -1 },
      { x: 386, y: 90, look: LOOKS.smug, name: "Smugandcomfy", face: -1 },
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
    const keepers = this.gatekeepers();
    for (let ki = 0; ki < keepers.length; ki++) {
      const k = keepers[ki];
      if (Math.abs(x - k.x) < 16 && y > k.y - 40 && y < k.y + 8) {
        // Walk up to the gatekeeper: the talk starts when the hero is close.
        this.talkWho = ki;
        this.tx = this.gateOpen ? k.x - 26 : Math.min(GATE_X - 8, k.x - 30);
        this.ty = k.y;
        this.wantTalk = true;
        this.setRoute();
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
    this.setRoute();
  }

  /** The sloth-bot follows the hero. */
  robotOn = false;
  robot = new Robot();

  update(dt: number) {
    this.clock += dt;
    if (this.bannerT > 0) this.bannerT -= dt;
    if (this.talkCool > 0) this.talkCool -= dt;
    if (this.robotOn) this.robot.update(dt, this.hx, this.hy, 60, 15);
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
        const nxt = this.route.shift();
        if (nxt) {
          this.tx = nxt[0];
          this.ty = nxt[1];
          return;
        }
        this.tx = null;
        if (this.wantTalk) {
          this.wantTalk = false;
          this.talkRequest = true;
        }
      } else {
        const mx = (dx / d) * step;
        const my = (dy / d) * step;
        // Trees are solid: slide along a trunk if the way is blocked, and stop if there is no way round.
        if (!this.blocked(this.hx + mx, this.hy + my)) {
          this.hx += mx;
          this.hy += my;
        } else if (!this.blocked(this.hx + mx, this.hy)) this.hx += mx;
        else if (!this.blocked(this.hx, this.hy + my)) this.hy += my;
        else this.tx = null;
        this.moving = this.tx !== null;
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
      if (this.talkCool <= 0 && this.hy < 160) {
        this.talkRequest = true;
        this.talkCool = 2.5;
      }
    }
    if (this.hy >= JH - 2) this.exit = "town";
    else if (this.hy <= 3 && inHillsGap) this.exit = "hills";
    else if (this.hx >= JW - 6 && inArmGap && this.gateOpen) this.exit = "armillaria";
  }

  private lay: { dense: [number, number][]; dist: Float32Array; trees: { x: number; y: number; s: number }[] } | null = null;

  /** The road as a dense list of points, the distance of every pixel to it, and the trees (kept off the road). */
  private layout() {
    if (this.lay) return this.lay;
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
    const trees: { x: number; y: number; s: number }[] = [];
    for (let i = 0; i < 260; i++) {
      const x = hash(i, 61, 1) * JW;
      const y = 14 + hash(i, 62, 2) * (JH - 10);
      if (dist[Math.max(0, Math.min(JH - 1, Math.round(y))) * JW + Math.max(0, Math.min(JW - 1, Math.round(x)))] < 33) continue;
      // Keep the gate and the signpost clear, so the people and the words can be seen.
      if (Math.hypot(x - 370, y - 98) < 52 || (x > 140 && x < 250 && y > 92 && y < 150)) continue;
      trees.push({ x, y, s: 0.8 + hash(i, 63, 3) * 0.55 });
    }
    trees.sort((a, b) => a.y - b.y);
    this.lay = { dense, dist, trees };
    return this.lay;
  }

  /** Finds a way round the trees from the hero to (tx, ty) on a grid of small cells, and walks it. */
  private setRoute() {
    this.route = [];
    if (this.tx === null) return;
    const C = 4;
    const gw = Math.ceil(JW / C);
    const gh = Math.ceil(JH / C);
    const free = (cx: number, cy: number) => cx >= 0 && cy >= 0 && cx < gw && cy < gh && !this.blocked(cx * C + C / 2, cy * C + C / 2);
    const nearest = (x: number, y: number): [number, number] | null => {
      const cx0 = Math.max(0, Math.min(gw - 1, Math.floor(x / C)));
      const cy0 = Math.max(0, Math.min(gh - 1, Math.floor(y / C)));
      for (let r = 0; r < 12; r++) {
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
            if (free(cx0 + dx, cy0 + dy)) return [cx0 + dx, cy0 + dy];
          }
        }
      }
      return null;
    };
    const goalPx: [number, number] = [this.tx, this.ty];
    const start = nearest(this.hx, this.hy);
    const goal = nearest(this.tx, this.ty);
    if (!start || !goal) return;
    const key = (c: [number, number]) => c[1] * gw + c[0];
    const g = new Map<number, number>([[key(start), 0]]);
    const from = new Map<number, number>();
    const open: [number, number, number][] = [[Math.hypot(goal[0] - start[0], goal[1] - start[1]), start[0], start[1]]];
    const closed = new Set<number>();
    let found = false;
    while (open.length) {
      open.sort((a, b) => a[0] - b[0]);
      const [, cx, cy] = open.shift() as [number, number, number];
      const k = cy * gw + cx;
      if (closed.has(k)) continue;
      closed.add(k);
      if (cx === goal[0] && cy === goal[1]) {
        found = true;
        break;
      }
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = cx + dx;
          const ny = cy + dy;
          if (!free(nx, ny)) continue;
          if (dx && dy && (!free(cx + dx, cy) || !free(cx, cy + dy))) continue;
          const nk = ny * gw + nx;
          const ng = (g.get(k) ?? 0) + (dx && dy ? 1.41 : 1);
          if (ng < (g.get(nk) ?? 1e9)) {
            g.set(nk, ng);
            from.set(nk, k);
            open.push([ng + Math.hypot(goal[0] - nx, goal[1] - ny), nx, ny]);
          }
        }
      }
    }
    if (!found) return;
    const cells: [number, number][] = [];
    let k = key(goal);
    while (k !== key(start)) {
      cells.push([(k % gw) * C + C / 2, Math.floor(k / gw) * C + C / 2]);
      const f = from.get(k);
      if (f === undefined) break;
      k = f;
    }
    cells.reverse();
    // Drop the points that lie on a straight line, and finish on the exact spot that was tapped.
    const pts: [number, number][] = [];
    for (let i = 0; i < cells.length; i++) {
      const a = cells[i - 1] ?? [this.hx, this.hy];
      const b = cells[i];
      const c = cells[i + 1];
      if (c && Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) < 0.01) continue;
      pts.push(b);
    }
    if (this.blocked(goalPx[0], goalPx[1])) {
      const last = pts[pts.length - 1];
      if (last) [this.tx, this.ty] = [last[0], last[1]];
    } else pts.push(goalPx);
    const first = pts.shift();
    if (first) {
      this.tx = first[0];
      this.ty = first[1];
    }
    this.route = pts;
  }

  private sprites: HTMLCanvasElement[] | null = null;

  /** One small picture per pine (the trees stay solid objects, drawn in order of depth with the people). */
  private treeSprites(): HTMLCanvasElement[] {
    if (this.sprites) return this.sprites;
    const night = this.tod === "night";
    this.sprites = this.layout().trees.map((t) => {
      const cv = document.createElement("canvas");
      cv.width = Math.ceil(50 * t.s) + 4;
      cv.height = Math.ceil(76 * t.s) + 8;
      const g = cv.getContext("2d");
      if (g) pine(g, cv.width / 2, cv.height - 4, t.s, night);
      return cv;
    });
    return this.sprites;
  }

  /** Whether the feet would stand on a tree trunk. */
  private blocked(x: number, y: number): boolean {
    for (const t of this.layout().trees) {
      if (Math.abs(t.y - y) > 7) continue;
      if (Math.abs(t.x - x) < 7 + 3.5 * t.s && Math.abs(t.y - y) < 3 + 2.5 * t.s) return true;
    }
    return false;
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
    const { dense } = this.layout();
    const img = g.createImageData(JW, JH);
    const d = img.data;
    const dist = this.layout().dist;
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
    // A signpost where the road splits, with boards that can be read.
    const board = (x: number, y: number, w: number, text: string, dir: "up" | "right") => {
      g.fillStyle = night ? "#3a2a1a" : "#6e5030";
      g.fillRect(x, y, w, 11);
      g.fillStyle = night ? "#2a1c10" : "#4a3420";
      g.fillRect(x, y + 10, w, 1);
      g.fillStyle = night ? "#3a2a1a" : "#6e5030";
      g.beginPath();
      if (dir === "right") {
        g.moveTo(x + w, y);
        g.lineTo(x + w + 6, y + 5.5);
        g.lineTo(x + w, y + 11);
      } else {
        g.moveTo(x, y);
        g.lineTo(x + w / 2, y - 6);
        g.lineTo(x + w, y);
      }
      g.fill();
      g.fillStyle = "#f4e6bc";
      g.font = "bold 8px monospace";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(text, x + w / 2, y + 6);
    };
    g.fillStyle = night ? "#2a1c10" : "#4a3422";
    g.fillRect(205, 104, 4, 40);
    g.fillStyle = "rgba(0,0,0,0.3)";
    g.fillRect(203, 143, 10, 3);
    board(172, 108, 58, "Bear Hills", "up");
    board(150, 124, 70, "MLDSRA Mazes", "right");
    // Pines are drawn as separate sprites in draw(), so people can walk behind them.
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
    type Item = { y: number; dance?: boolean; draw: () => void };
    const list: Item[] = [];
    const trees = this.layout().trees;
    const sprites = this.treeSprites();
    trees.forEach((t, i) => {
      const sp = sprites[i];
      const left = t.x - sp.width / 2;
      const top = t.y - (sp.height - 4);
      list.push({
        y: t.y,
        draw: () => {
          // A tree standing in front of the hero turns see-through where it hides her or him.
          const hides = t.y > this.hy && Math.abs(this.hx - t.x) < sp.width / 2 && this.hy > top && this.hy - 26 < t.y;
          if (hides) g.globalAlpha = 0.45;
          g.drawImage(sp, left, top);
          g.globalAlpha = 1;
        },
      });
    });
    for (const k of this.gatekeepers()) list.push({ dance: true, y: k.y, draw: () => this.person(g, k.look, k.x, k.y, k.face, 0) });
    if (this.robotOn && this.robot.isPlaced) list.push({ y: this.robot.y, draw: () => drawRobot(g, this.robot.x, this.robot.y, this.robot.face, this.clock, false) });
    list.push({ dance: true, y: this.hy, draw: () => this.person(g, LOOKS.hero, this.hx, this.hy, this.face, step) });
    drawSorted(g, list);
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
