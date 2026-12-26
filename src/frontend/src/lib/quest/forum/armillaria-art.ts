/**
 * The Armillaria: a small clearing at dusk, walkable like the Bear Hills. A giant honey fungus stands in the middle with a
 * sheet of cured fungus pinned to its stalk (the board), Snassy the Warlock waits beside it, and a zipline post at the
 * edge of the clearing leads home. There are no buttons on the map: the player walks around and taps what he finds.
 */
import { LOOKS, drawPerson, hash, vnoise, type Look } from "./art";
import { pine } from "./bears";

export const AW = 480;
export const AH = 270;
const HERO_SPEED = 88;

export const FUNGUS = { x: 250, y: 172 };
export const SNASSY = { x: 352, y: 190 };
export const ZIP = { x: 438, y: 126 };
/** Where the hero stands to read the sheet, to talk to Snassy and to take the zipline. */
const READ_AT: [number, number] = [250, 188];
const TALK_AT: [number, number] = [330, 194];
const ZIP_AT: [number, number] = [426, 130];

export interface ArmHud {
  banner: string;
}

/** What the tap meant, once the hero has walked there. */
export type ArmAction = "" | "read" | "talk" | "zip";

// ---------------------------------------------------------------- the giant fungus

function px(g: CanvasRenderingContext2D, x: number, y: number, r: number, gg: number, b: number, a = 255) {
  g.fillStyle = a === 255 ? `rgb(${r | 0},${gg | 0},${b | 0})` : `rgba(${r | 0},${gg | 0},${b | 0},${a / 255})`;
  g.fillRect(x, y, 1, 1);
}

export const FW = 156;
export const FH = 132;

/** The honey fungus, painted pixel by pixel with noise so that nothing is a smooth curve or a flat colour. */
function paintFungus(): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = FW;
  cv.height = FH;
  const g = cv.getContext("2d");
  if (!g) return cv;
  const cx = FW / 2;
  const baseY = FH - 4;
  // Stalk: a fibrous column, thicker at the foot, with dark scales near the bottom.
  for (let y = 48; y <= baseY; y++) {
    const foot = y > baseY - 22 ? (y - (baseY - 22)) * 0.32 : 0;
    const hw = 10.5 + foot + (vnoise(y / 7, 3, 5) - 0.5) * 2.2;
    for (let x = Math.floor(cx - hw - 1); x <= Math.ceil(cx + hw + 1); x++) {
      const d = x - cx;
      if (Math.abs(d) > hw) continue;
      const fib = vnoise(x / 1.3, y / 11, 8) * 0.6 + hash(x, y, 9) * 0.2;
      const shade = 1.12 - (d + hw) / (hw * 2) * 0.55;
      const low = y > baseY - 30 ? (y - (baseY - 30)) / 30 : 0;
      let r = (204 - low * 56) * shade * (0.86 + fib * 0.3);
      let gg = (180 - low * 62) * shade * (0.86 + fib * 0.3);
      let b = (128 - low * 50) * shade * (0.86 + fib * 0.3);
      if (low > 0.1 && hash(x, y >> 1, 11) > 0.84) {
        r *= 0.55;
        gg *= 0.5;
        b *= 0.45;
      }
      px(g, x, y, r, gg, b);
    }
  }
  // The ring (annulus) round the stalk: a ragged yellowish skirt.
  for (let y = 70; y <= 83; y++) {
    const t = (y - 70) / 13;
    const hw = 12.5 + t * 4.5 + (vnoise(y, 2, 13) - 0.5) * 3;
    const hang = 70 + 10 + vnoise(0, 0, 0) * 0;
    for (let x = Math.floor(cx - hw); x <= Math.ceil(cx + hw); x++) {
      const d = Math.abs(x - cx);
      if (d > hw) continue;
      const edge = 83 - (vnoise(x / 2.2, 5, 14) * 4 + (hash(x, 3, 15) > 0.7 ? 2 : 0));
      if (y > edge) continue;
      const shade = 1.05 - ((x - cx + hw) / (hw * 2)) * 0.42;
      const stripe = 0.9 + vnoise(x / 1.1, y / 5, 16) * 0.22;
      px(g, x, y, 226 * shade * stripe, 204 * shade * stripe, 128 * shade * stripe);
    }
    void hang;
  }
  // The cap: a dome with a ragged rim, covered in dark brown scales, paler at the edge.
  const ccx = cx;
  const ccy = 52;
  const rx = 72;
  const ry = 38;
  for (let y = 8; y <= 66; y++) {
    for (let x = 0; x < FW; x++) {
      const dx = (x - ccx) / rx;
      const dy = (y - ccy) / ry;
      const top = dy < 0 ? dx * dx + dy * dy : dx * dx + (dy * 3) * (dy * 3);
      const rag = (vnoise(x / 3, y / 3, 21) - 0.5) * 0.09 + (hash(x, y, 22) - 0.5) * 0.03;
      if (top > 1 + rag) continue;
      const under = dy > 0.02;
      if (under) {
        // The gills under the rim: pale cream lines that fan out from the stalk.
        const ang = Math.atan2(y - 40, x - ccx);
        const line = Math.abs(Math.sin(ang * 26)) > 0.55 ? 1 : 0.72;
        const dark = 0.55 + 0.35 * (1 - Math.abs(dx));
        px(g, x, y, 226 * line * dark, 196 * line * dark, 140 * line * dark);
        continue;
      }
      const lit = 1.18 - (x - ccx) / rx * 0.28 - (y - 8) / 60 * 0.25;
      const edge = Math.min(1, Math.max(0, (Math.sqrt(top) - 0.55) / 0.45));
      const base = 0.88 + vnoise(x / 6, y / 4, 23) * 0.3;
      let r = (150 + edge * 56) * lit * base;
      let gg = (94 + edge * 52) * lit * base;
      let b = (40 + edge * 30) * lit * base;
      // Scales: little dark tufts, thick at the middle of the cap and thinning to the rim.
      const sc = hash(x >> 1, y >> 1, 24);
      if (sc > 0.7 + edge * 0.22) {
        r *= 0.52;
        gg *= 0.48;
        b *= 0.45;
      } else if (sc < 0.04) {
        r *= 1.25;
        gg *= 1.2;
        b *= 1.1;
      }
      px(g, x, y, Math.min(255, r), Math.min(255, gg), Math.min(255, b));
    }
  }
  // A soft shadow where the cap meets the stalk and the foot meets the ground.
  g.fillStyle = "rgba(20,10,4,0.28)";
  g.fillRect(cx - 12, 58, 24, 3);
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.beginPath();
  g.ellipse(cx, baseY + 1, 20, 3, 0, 0, Math.PI * 2);
  g.fill();
  return cv;
}

/** A cluster of small honey mushrooms, each a little different. */
function paintCluster(seed: number): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = 30;
  cv.height = 20;
  const g = cv.getContext("2d");
  if (!g) return cv;
  const n = 3 + Math.floor(hash(seed, 1, 2) * 3);
  for (let k = 0; k < n; k++) {
    const x = 5 + k * 5 + Math.floor(hash(seed, k, 3) * 4);
    const h = 4 + Math.floor(hash(seed, k, 4) * 6);
    const w = 3 + Math.floor(hash(seed, k, 5) * 3);
    const y = 17 - Math.floor(hash(seed, k, 6) * 3);
    for (let j = 0; j < h; j++) px(g, x, y - j, 206 - j * 3, 186 - j * 3, 138 - j * 2);
    for (let j = -w; j <= w; j++) {
      const hh = Math.round(Math.sqrt(Math.max(0, 1 - (j / (w + 0.6)) ** 2)) * (w * 0.8 + 0.6));
      for (let i = 0; i <= hh; i++) {
        const sh = 0.8 + hash(x + j, y - h - i, seed) * 0.4;
        px(g, x + j, y - h - i + 1, 190 * sh, 124 * sh, 52 * sh);
      }
    }
  }
  return cv;
}

// ---------------------------------------------------------------- the scene

export class ArmillariaScene {
  hx = 64;
  hy = 214;
  face: 1 | -1 = 1;
  moving = false;
  clock = 0;
  paused = false;
  banner = "";
  private bannerT = 0;
  /** Set when the hero has walked to what was tapped. */
  request: ArmAction = "";
  exit: "" | "zipline" = "";
  private want: ArmAction = "";
  private tx: number | null = null;
  private ty = 0;
  private route: [number, number][] = [];
  private bg: HTMLCanvasElement | null = null;
  private fungus: HTMLCanvasElement | null = null;
  private clusters: HTMLCanvasElement[] = [];
  private sprites: HTMLCanvasElement[] | null = null;
  private lay: { x: number; y: number; s: number }[] | null = null;
  private tmp: HTMLCanvasElement | null = null;
  private tmp2: HTMLCanvasElement | null = null;

  setBanner(text: string) {
    this.banner = text;
    this.bannerT = 3.5;
  }
  hud(): ArmHud {
    return { banner: this.bannerT > 0 ? this.banner : "" };
  }

  /** Where the hero may walk: the clearing, an ellipse, with the trees round it. */
  private inClearing(x: number, y: number) {
    return ((x - 250) / 232) ** 2 + ((y - 196) / 104) ** 2 <= 1 && y >= 112 && y <= AH - 4;
  }

  private trees() {
    if (this.lay) return this.lay;
    const t: { x: number; y: number; s: number }[] = [];
    for (let i = 0; i < 150; i++) {
      const x = hash(i, 51, 1) * AW;
      const y = 16 + hash(i, 52, 2) * (AH - 10);
      if (((x - 250) / 248) ** 2 + ((y - 200) / 112) ** 2 < 1) continue;
      t.push({ x, y, s: 0.85 + hash(i, 53, 3) * 0.5 });
    }
    // A few trees standing behind the fungus, so the clearing is ringed.
    for (let i = 0; i < 9; i++) t.push({ x: 40 + i * 52 + hash(i, 54, 4) * 20, y: 66 + hash(i, 55, 5) * 30, s: 1 + hash(i, 56, 6) * 0.5 });
    t.sort((a, b) => a.y - b.y);
    this.lay = t;
    return t;
  }

  private blocked(x: number, y: number): boolean {
    if (!this.inClearing(x, y)) return true;
    if (Math.abs(x - FUNGUS.x) < 15 && y > FUNGUS.y - 7 && y < FUNGUS.y + 5) return true;
    if (Math.hypot(x - SNASSY.x, (y - SNASSY.y) * 1.6) < 9) return true;
    if (Math.abs(x - ZIP.x) < 6 && Math.abs(y - ZIP.y) < 4) return true;
    return false;
  }

  tap(x: number, y: number) {
    if (this.paused || this.exit) return;
    this.want = "";
    this.request = "";
    if (Math.abs(x - FUNGUS.x) < 22 && y > 92 && y < FUNGUS.y + 8) {
      this.want = "read";
      this.goTo(READ_AT[0], READ_AT[1]);
    } else if (Math.abs(x - SNASSY.x) < 16 && y > SNASSY.y - 44 && y < SNASSY.y + 8) {
      this.want = "talk";
      this.goTo(TALK_AT[0], TALK_AT[1]);
    } else if (Math.abs(x - ZIP.x) < 16 && y > ZIP.y - 82 && y < ZIP.y + 8) {
      this.want = "zip";
      this.goTo(ZIP_AT[0], ZIP_AT[1]);
    } else this.goTo(x, y);
  }

  private goTo(x: number, y: number) {
    this.tx = Math.max(6, Math.min(AW - 6, x));
    this.ty = Math.max(0, Math.min(AH - 4, y));
    this.setRoute();
  }

  update(dt: number) {
    this.clock += dt;
    if (this.bannerT > 0) this.bannerT -= dt;
    if (this.paused || this.exit) return;
    this.moving = false;
    if (this.tx === null) return;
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
      if (this.want === "zip") this.exit = "zipline";
      else if (this.want) this.request = this.want;
      this.want = "";
      return;
    }
    const mx = (dx / d) * step;
    const my = (dy / d) * step;
    if (!this.blocked(this.hx + mx, this.hy + my)) {
      this.hx += mx;
      this.hy += my;
    } else if (!this.blocked(this.hx + mx, this.hy)) this.hx += mx;
    else if (!this.blocked(this.hx, this.hy + my)) this.hy += my;
    else this.tx = null;
    this.moving = this.tx !== null;
    if (Math.abs(dx) > 1) this.face = dx < 0 ? -1 : 1;
  }

  /** A way round the fungus, Snassy and the trees on a grid of small cells (the same search the junction uses). */
  private setRoute() {
    this.route = [];
    if (this.tx === null) return;
    const C = 4;
    const gw = Math.ceil(AW / C);
    const gh = Math.ceil(AH / C);
    const free = (cx: number, cy: number) => cx >= 0 && cy >= 0 && cx < gw && cy < gh && !this.blocked(cx * C + C / 2, cy * C + C / 2);
    const nearest = (x: number, y: number): [number, number] | null => {
      const cx0 = Math.max(0, Math.min(gw - 1, Math.floor(x / C)));
      const cy0 = Math.max(0, Math.min(gh - 1, Math.floor(y / C)));
      for (let r = 0; r < 14; r++)
        for (let dy = -r; dy <= r; dy++)
          for (let dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
            if (free(cx0 + dx, cy0 + dy)) return [cx0 + dx, cy0 + dy];
          }
      return null;
    };
    const goalPx: [number, number] = [this.tx, this.ty];
    const start = nearest(this.hx, this.hy);
    const goal = nearest(this.tx, this.ty);
    if (!start || !goal) {
      this.tx = null;
      return;
    }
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
      for (let dy = -1; dy <= 1; dy++)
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
    if (!found) {
      this.tx = null;
      return;
    }
    const cells: [number, number][] = [];
    let k = key(goal);
    while (k !== key(start)) {
      cells.push([(k % gw) * C + C / 2, Math.floor(k / gw) * C + C / 2]);
      const f = from.get(k);
      if (f === undefined) break;
      k = f;
    }
    cells.reverse();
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

  // ---------------------------------------------------------------- drawing

  private background(): HTMLCanvasElement {
    if (this.bg) return this.bg;
    const cv = document.createElement("canvas");
    cv.width = AW;
    cv.height = AH;
    const g = cv.getContext("2d");
    if (!g) return cv;
    const img = g.createImageData(AW, AH);
    const d = img.data;
    for (let y = 0; y < AH; y++) {
      for (let x = 0; x < AW; x++) {
        const i = (y * AW + x) * 4;
        const n = vnoise(x / 13, y / 8, 14) * 0.5 + vnoise(x / 3.2, y / 2.4, 16) * 0.3 + hash(x, y, 18) * 0.2;
        const moss = vnoise(x / 34, y / 24, 19);
        const k = 0.6 + n * 0.55;
        // Twilight forest floor: dark violet-green, with a warm honey glow around the fungus.
        const glow = Math.max(0, 1 - Math.hypot((x - FUNGUS.x) / 150, (y - FUNGUS.y) / 60));
        let r = 24 * k + glow * 46;
        let gg = 38 * k * (0.85 + moss * 0.3) + glow * 34;
        let b = 36 * k + glow * 8;
        const lit = hash(x, y, 31);
        if (lit > 0.965) {
          r += 14;
          gg += 8;
        } else if (lit < 0.02) {
          r *= 0.6;
          gg *= 0.6;
          b *= 0.6;
        }
        d[i] = Math.min(255, r);
        d[i + 1] = Math.min(255, gg);
        d[i + 2] = Math.min(255, b);
        d[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    // Fallen leaves and twigs.
    for (let i = 0; i < 110; i++) {
      g.fillStyle = hash(i, 82, 83) > 0.5 ? "#3a2a1a" : "#2a3016";
      g.fillRect(40 + hash(i, 84, 85) * 400, 120 + hash(i, 86, 87) * 140, 2, 1);
    }
    this.clusters = [0, 1, 2, 3, 4, 5].map((s) => paintCluster(s + 3));
    const spots: [number, number, number][] = [[40, 232, 0], [96, 252, 1], [158, 236, 2], [214, 256, 3], [312, 250, 4], [392, 244, 5], [450, 214, 0], [128, 160, 3], [356, 150, 1], [176, 200, 5]];
    for (const [x, y, k] of spots) g.drawImage(this.clusters[k], x - 15, y - 17);
    this.bg = cv;
    return cv;
  }

  private treeSprites(): HTMLCanvasElement[] {
    if (this.sprites) return this.sprites;
    this.sprites = this.trees().map((t) => {
      const cv = document.createElement("canvas");
      cv.width = Math.ceil(50 * t.s) + 4;
      cv.height = Math.ceil(76 * t.s) + 8;
      const g = cv.getContext("2d");
      if (g) pine(g, cv.width / 2, cv.height - 4, t.s, true);
      return cv;
    });
    return this.sprites;
  }

  /** A person drawn at twice the size, with a dark outline so that he stands out from the dark floor. */
  private person(g: CanvasRenderingContext2D, look: Look, x: number, y: number, face: number, step: number) {
    if (!this.tmp) {
      this.tmp = document.createElement("canvas");
      this.tmp.width = 40;
      this.tmp.height = 44;
      this.tmp2 = document.createElement("canvas");
      this.tmp2.width = 40;
      this.tmp2.height = 44;
    }
    const a = this.tmp.getContext("2d");
    const b = this.tmp2?.getContext("2d");
    if (!a || !b || !this.tmp2) return;
    a.clearRect(0, 0, 40, 44);
    a.imageSmoothingEnabled = false;
    drawPerson(a, look, 20, 36, face, step, 0);
    b.clearRect(0, 0, 40, 44);
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) b.drawImage(this.tmp, ox, oy);
    b.globalCompositeOperation = "source-in";
    b.fillStyle = "#100a16";
    b.fillRect(0, 0, 40, 44);
    b.globalCompositeOperation = "source-over";
    b.drawImage(this.tmp, 0, 0);
    g.save();
    g.imageSmoothingEnabled = false;
    g.drawImage(this.tmp2, Math.round(x) - 40, Math.round(y) - 72, 80, 88);
    g.restore();
  }

  draw(g: CanvasRenderingContext2D) {
    g.imageSmoothingEnabled = false;
    g.drawImage(this.background(), 0, 0);
    if (!this.fungus) this.fungus = paintFungus();
    const step = this.moving ? (Math.floor(this.clock * 8) % 2 === 0 ? 1 : 2) : 0;
    type Item = { y: number; draw: () => void };
    const list: Item[] = [];
    const trees = this.trees();
    const sprites = this.treeSprites();
    trees.forEach((t, i) => {
      const sp = sprites[i];
      list.push({ y: t.y, draw: () => g.drawImage(sp, Math.round(t.x - sp.width / 2), Math.round(t.y - (sp.height - 4))) });
    });
    // The giant fungus, with the glow behind it and the sheet pinned to its stalk.
    list.push({
      y: FUNGUS.y,
      draw: () => {
        const pulse = 0.55 + 0.2 * Math.sin(this.clock * 1.2);
        const halo = g.createRadialGradient(FUNGUS.x, FUNGUS.y - 60, 6, FUNGUS.x, FUNGUS.y - 60, 120);
        halo.addColorStop(0, `rgba(255,196,96,${0.34 * pulse})`);
        halo.addColorStop(1, "rgba(255,196,96,0)");
        g.fillStyle = halo;
        g.fillRect(FUNGUS.x - 130, FUNGUS.y - 190, 260, 240);
        g.drawImage(this.fungus as HTMLCanvasElement, Math.round(FUNGUS.x - FW / 2), Math.round(FUNGUS.y - FH + 4));
        this.drawSheet(g);
      },
    });
    list.push({ y: SNASSY.y, draw: () => this.person(g, LOOKS.snassy, SNASSY.x, SNASSY.y, -1, 0) });
    list.push({ y: ZIP.y, draw: () => this.drawZip(g) });
    list.push({ y: this.hy, draw: () => this.person(g, LOOKS.hero, this.hx, this.hy, this.face, step) });
    list.sort((a, b) => a.y - b.y);
    for (const it of list) it.draw();
    // Drifting spores.
    for (let i = 0; i < 26; i++) {
      const sx = (hash(i, 40, 1) * AW + this.clock * (3 + hash(i, 41, 2) * 6)) % AW;
      const sy = AH - 20 - ((this.clock * (5 + hash(i, 42, 3) * 8) + hash(i, 43, 4) * 200) % (AH - 40));
      g.fillStyle = `rgba(255,214,120,${0.2 + 0.4 * hash(i, 44, 5)})`;
      g.fillRect(Math.floor(sx), Math.floor(sy), 1, 1);
    }
    const vg = g.createRadialGradient(AW / 2, AH / 2, AH * 0.4, AW / 2, AH / 2, AW * 0.66);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(10,4,16,0.55)");
    g.fillStyle = vg;
    g.fillRect(0, 0, AW, AH);
  }

  /** The sheet of cured fungus pinned to the stalk: pale leather with dark veins and ragged edges, tied with cord. */
  private drawSheet(g: CanvasRenderingContext2D) {
    const x0 = FUNGUS.x - 11, y0 = FUNGUS.y - 45, w = 22, h = 32;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const rag = (vnoise(x / 2, y / 2, 61) - 0.5) * 3;
        if (x < 1 + (rag > 0 ? rag : 0) * 0.5 || x > w - 2 - (rag < 0 ? -rag : 0) * 0.5 || y > h - 1 - Math.abs(rag) * 0.8) continue;
        const v = 0.82 + vnoise(x / 2.2, y / 2.6, 62) * 0.32;
        const vein = Math.abs(vnoise(x / 4, y / 3, 63) - 0.5) < 0.05 ? 0.78 : 1;
        g.fillStyle = `rgb(${(214 * v * vein) | 0},${(186 * v * vein) | 0},${(140 * v * vein) | 0})`;
        g.fillRect(x0 + x, y0 + y, 1, 1);
      }
    g.fillStyle = "#5a3a1e";
    g.fillRect(x0 + 2, y0 - 1, 2, 3);
    g.fillRect(x0 + w - 4, y0 - 1, 2, 3);
    // A few faint lines of old writing, and a gentle shine to say that it can be tapped.
    g.fillStyle = "rgba(70,40,18,0.55)";
    for (let i = 0; i < 5; i++) g.fillRect(x0 + 3, y0 + 5 + i * 5, 11 + ((i * 5) % 5), 1);
    const sh = 0.5 + 0.5 * Math.sin(this.clock * 2.4);
    g.fillStyle = `rgba(255,236,170,${0.1 + 0.18 * sh})`;
    g.fillRect(x0, y0, w, h);
  }

  /** The zipline post: a tall timber with a pulley, a cable running off up to the left and a leather grip hanging down. */
  private drawZip(g: CanvasRenderingContext2D) {
    const { x, y } = ZIP;
    g.fillStyle = "rgba(0,0,0,0.3)";
    g.beginPath();
    g.ellipse(x + 3, y + 1, 10, 3, 0, 0, Math.PI * 2);
    g.fill();
    for (let j = 0; j < 80; j++) {
      const sh = 0.85 + vnoise(j / 3, 1, 71) * 0.3;
      g.fillStyle = `rgb(${(96 * sh) | 0},${(66 * sh) | 0},${(38 * sh) | 0})`;
      g.fillRect(x - 3, y - j, 6, 1);
      g.fillStyle = `rgba(30,18,8,0.5)`;
      g.fillRect(x + 1, y - j, 2, 1);
    }
    g.fillStyle = "#3a2a1a";
    g.fillRect(x - 8, y - 78, 16, 3);
    g.fillStyle = "#8a8f98";
    g.fillRect(x - 3, y - 74, 6, 4);
    g.strokeStyle = "#b9bec6";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, y - 72);
    g.lineTo(x - 110, y - 118);
    g.stroke();
    const sw = Math.sin(this.clock * 1.4) * 1.5;
    g.strokeStyle = "#7a5a2a";
    g.beginPath();
    g.moveTo(x - 1, y - 70);
    g.lineTo(x - 1 + sw, y - 46);
    g.stroke();
    g.fillStyle = "#5a3a1a";
    g.fillRect(x - 5 + sw, y - 46, 8, 3);
  }
}
