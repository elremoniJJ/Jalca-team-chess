/**
 * Level 4.1 art: the hot-air balloon seen from the side, from above and from inside the basket (front), plus the HUD
 * and the endings. Everything is drawn in code on a 480x270 canvas. The art keeps a few particles of its own (the
 * wind dust of the front view) in a BalloonArt object; the rules are in balloon.ts.
 */
import type { TimeOfDay } from "../forum/scene";
import {
  BEACH_HALF,
  type BalloonState,
  type Building,
  type Gull,
  type Orb,
  TANK,
  TIER_LETTER,
  XEND,
  ZMAX,
  ROPES,
  BASKET_HP,
  COAST_R,
  terrainAt,
  wind,
} from "./balloon";

export const BW = 480;
export const BH = 270;
import { drawBossFigure } from "../boss-art";
import { drawCrabMan } from "./crabman";

type G = CanvasRenderingContext2D;

interface Sky {
  top: string;
  mid: string;
  low: string;
  cloud: string;
  stars: number;
  sea: string;
  seaDeep: string;
  city: string;
  cityFar: string;
  sand: string;
  light: number;
}
const SKIES: Record<TimeOfDay, Sky> = {
  midday: { top: "#3f9be0", mid: "#86cdf2", low: "#d6f0fb", cloud: "#ffffff", stars: 0, sea: "#2f8fb8", seaDeep: "#1f6a94", city: "#6d7683", cityFar: "#9aa6b6", sand: "#e8d49a", light: 1 },
  dawn: { top: "#4a5a9a", mid: "#e89a9a", low: "#ffd6a0", cloud: "#ffd9d0", stars: 0.1, sea: "#4a78a0", seaDeep: "#2f5478", city: "#5a5470", cityFar: "#8a7aa0", sand: "#d8b88a", light: 0.85 },
  dusk: { top: "#2a1a4e", mid: "#a8486a", low: "#f2a050", cloud: "#f0a890", stars: 0.4, sea: "#3a5a86", seaDeep: "#24385e", city: "#4a3e58", cityFar: "#7a5a78", sand: "#c8a070", light: 0.7 },
  night: { top: "#070b22", mid: "#14204a", low: "#2a3a6a", cloud: "#3a4a78", stars: 1, sea: "#1a3254", seaDeep: "#0e1c36", city: "#262c44", cityFar: "#343c5c", sand: "#8a8a7a", light: 0.45 },
};

const TIER_COL = ["#8fd0ff", "#7aff9a", "#ffd24a", "#ff8ad8", "#ff6a4a"];
const hash = (a: number, b = 0) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

function label(g: G, text: string, x: number, y: number, size = 8, col = "#fff", align: CanvasTextAlign = "left") {
  g.font = `bold ${size}px sans-serif`;
  g.textAlign = align;
  g.textBaseline = "middle";
  g.lineWidth = 2.5;
  g.lineJoin = "round";
  g.strokeStyle = "rgba(0,0,0,0.65)";
  g.strokeText(text, x, y);
  g.fillStyle = col;
  g.fillText(text, x, y);
}

function sky(g: G, sk: Sky, h = BH) {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, sk.top);
  gr.addColorStop(0.55, sk.mid);
  gr.addColorStop(1, sk.low);
  g.fillStyle = gr;
  g.fillRect(0, 0, BW, h);
}

function stars(g: G, sk: Sky, h: number) {
  if (sk.stars <= 0) return;
  for (let i = 0; i < 70; i++) {
    if (hash(i, 7) > sk.stars) continue;
    g.fillStyle = `rgba(255,255,255,${0.4 + hash(i, 3) * 0.6})`;
    g.fillRect(Math.floor(hash(i, 1) * BW), Math.floor(hash(i, 2) * h), 1, 1);
  }
}

function cloud(g: G, x: number, y: number, s: number, col: string, a = 0.85) {
  g.fillStyle = col;
  g.globalAlpha = a;
  g.beginPath();
  g.ellipse(x, y, 22 * s, 7 * s, 0, 0, 7);
  g.ellipse(x - 14 * s, y + 2 * s, 14 * s, 6 * s, 0, 0, 7);
  g.ellipse(x + 15 * s, y + 2 * s, 15 * s, 6 * s, 0, 0, 7);
  g.ellipse(x + 2 * s, y - 5 * s, 13 * s, 6 * s, 0, 0, 7);
  g.fill();
  g.globalAlpha = 1;
}

// ---------------------------------------------------------------- the balloon and the things in the air

/** The balloon seen from the side: basket at (x, y) with its bottom on y. */
function drawBalloonSide(g: G, x: number, y: number, t: number, burning: boolean, ropes: number, deflate = 1, sk?: Sky) {
  const eh = 40 * deflate;
  const ey = y - 14 - eh / 2;
  // Ropes.
  g.strokeStyle = "#5a3a1c";
  g.lineWidth = 1.2;
  const spread = [-9, -3, 3, 9];
  for (let i = 0; i < ROPES; i++) {
    if (i >= ropes && ropes < ROPES) {
      // A cut rope: a short stub at each end.
      g.beginPath();
      g.moveTo(x + spread[i], y - 5);
      g.lineTo(x + spread[i] * 0.9, y - 8);
      g.moveTo(x + spread[i] * 2.2, y - 14);
      g.lineTo(x + spread[i] * 2, y - 11);
      g.stroke();
      continue;
    }
    g.beginPath();
    g.moveTo(x + spread[i], y - 5);
    g.lineTo(x + spread[i] * 2.2, y - 14);
    g.stroke();
  }
  // Flame.
  if (burning) {
    const f = 6 + Math.sin(t * 40) * 2;
    g.fillStyle = "#ffcf40";
    g.beginPath();
    g.ellipse(x, y - 11, 3, f, 0, 0, 7);
    g.fill();
    g.fillStyle = "#ff7a20";
    g.beginPath();
    g.ellipse(x, y - 10, 1.6, f * 0.6, 0, 0, 7);
    g.fill();
  }
  // Basket.
  g.fillStyle = "#a8742c";
  g.fillRect(x - 8, y - 6, 16, 6);
  g.fillStyle = "#7a5018";
  for (let i = 0; i < 4; i++) g.fillRect(x - 7 + i * 4, y - 6, 1, 6);
  g.fillStyle = "#c8943c";
  g.fillRect(x - 9, y - 7, 18, 2);
  // The little pilot.
  g.fillStyle = "#e8c8a0";
  g.fillRect(x - 1, y - 10, 3, 3);
  // Envelope.
  const cols = ["#d83a3a", "#f2e6c8", "#d83a3a", "#f2e6c8", "#3a6ad8", "#f2e6c8"];
  g.save();
  g.beginPath();
  g.ellipse(x, ey, 26, eh / 2, 0, 0, 7);
  g.clip();
  for (let i = 0; i < 6; i++) {
    g.fillStyle = cols[i];
    g.fillRect(x - 26 + i * (52 / 6), ey - eh / 2, 52 / 6 + 0.5, eh);
  }
  const sh = g.createRadialGradient(x - 8, ey - 8, 2, x, ey, 30);
  sh.addColorStop(0, "rgba(255,255,255,0.25)");
  sh.addColorStop(1, `rgba(0,0,30,${sk && sk.light < 0.8 ? 0.45 : 0.28})`);
  g.fillStyle = sh;
  g.fillRect(x - 27, ey - eh / 2, 54, eh);
  g.restore();
  g.strokeStyle = "rgba(0,0,0,0.5)";
  g.lineWidth = 1;
  g.beginPath();
  g.ellipse(x, ey, 26, eh / 2, 0, 0, 7);
  g.stroke();
}

function drawOrbDot(g: G, x: number, y: number, r: number, o: Orb, t: number, showLetter = true) {
  const col = TIER_COL[o.tier];
  const p = 1 + Math.sin(t * 5 + o.id) * 0.12;
  const gr = g.createRadialGradient(x, y, 1, x, y, r * 2.2 * p);
  gr.addColorStop(0, `${col}cc`);
  gr.addColorStop(1, `${col}00`);
  g.fillStyle = gr;
  g.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8);
  g.fillStyle = col;
  g.strokeStyle = "#fff";
  g.lineWidth = 1;
  g.beginPath();
  g.arc(x, y, r * p, 0, 7);
  g.fill();
  g.stroke();
  if (showLetter && r >= 4.5) label(g, TIER_LETTER[o.tier], x, y + 0.5, Math.max(6, r * (o.tier === 4 ? 1.0 : 1.3)), "#141414", "center");
}

/** A seagull with a crab hanging from its feet. `s` = size scale, `side` = seen from the side. */
function drawGull(g: G, x: number, y: number, s: number, t: number, state: Gull["state"], flip = false) {
  const flap = Math.sin(t * 14 + x) * 0.8;
  g.save();
  g.translate(x, y);
  g.scale(flip ? -s : s, s);
  if (state === "dead") g.rotate(1.2);
  // Body and wings.
  g.fillStyle = "#f4f4f0";
  g.beginPath();
  g.ellipse(0, 0, 8, 3.2, 0, 0, 7);
  g.fill();
  g.strokeStyle = "#e2e2dc";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(-1, 0);
  g.lineTo(-6, -6 - flap * 5);
  g.moveTo(1, 0);
  g.lineTo(6, -6 - flap * 5);
  g.stroke();
  g.fillStyle = "#888";
  g.fillRect(-8, -6 - flap * 5 - 1, 3, 2);
  g.fillRect(5, -6 - flap * 5 - 1, 3, 2);
  // Head and beak.
  g.fillStyle = "#f4f4f0";
  g.beginPath();
  g.arc(-8, -1, 2.6, 0, 7);
  g.fill();
  g.fillStyle = "#f0a020";
  g.fillRect(-12, -1, 4, 1.6);
  // The crab.
  g.strokeStyle = "#a02a18";
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(0, 3);
  g.lineTo(0, 6);
  g.stroke();
  g.fillStyle = "#e0482a";
  g.beginPath();
  g.ellipse(0, 8, 4.2, 2.6, 0, 0, 7);
  g.fill();
  g.fillRect(-7, 4, 2.4, 3.2);
  g.fillRect(4.6, 4, 2.4, 3.2);
  g.fillStyle = "#fff";
  g.fillRect(-1.6, 5.6, 1, 1);
  g.fillRect(0.8, 5.6, 1, 1);
  g.restore();
}

// ---------------------------------------------------------------- terrain pieces shared by the views

function buildingTone(b: Building, sk: Sky, far = 0): string {
  const k = 0.82 + hash(b.x, b.y) * 0.3;
  const base = sk.city;
  const m = /#(..)(..)(..)/.exec(base);
  if (!m) return base;
  const c = [1, 2, 3].map((i) => clamp(Math.round(parseInt(m[i], 16) * k * (1 + far * 0.25)), 0, 255));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// ---------------------------------------------------------------- the art object

export class BalloonArt {
  sky: Sky;
  night: boolean;
  private dust: { x: number; y: number; z: number; px: number; py: number }[] = [];
  private tt = 0;
  private reachAnim: { t: number; tx: number; ty: number; ok: boolean; tier: number } | null = null;
  private seed = 1;

  constructor(tod: TimeOfDay) {
    this.sky = SKIES[tod];
    this.night = tod === "night";
    for (let i = 0; i < 60; i++) this.dust.push({ x: hash(i, 1), y: hash(i, 2), z: hash(i, 3), px: 0, py: 0 });
  }

  update(dt: number, s: BalloonState) {
    this.tt += dt;
    if (this.reachAnim) {
      this.reachAnim.t += dt;
      if (this.reachAnim.t > 0.75) this.reachAnim = null;
    }
    // The dust of the front view drifts with the wind where it is.
    const R = 90;
    for (const d of this.dust) {
      if (d.x < 2) {
        // First use: scatter around the balloon.
        d.x = s.x + 10 + hash(d.x * 91, 5) * 170;
        d.y = s.y + (hash(d.y * 71, 6) - 0.5) * 2 * R;
        d.z = clamp(s.z + (hash(d.z * 51, 7) - 0.5) * 70, 2, ZMAX + 10);
      }
      const w = wind(d.x, d.y, d.z, s.t);
      d.x += w.u * dt;
      d.y += w.v * dt;
      if (d.x < s.x + 6 || d.x > s.x + 190 || Math.abs(d.y - s.y) > R || Math.abs(d.z - s.z) > 40) {
        this.seed++;
        d.x = s.x + 40 + hash(this.seed, 1) * 150;
        d.y = s.y + (hash(this.seed, 2) - 0.5) * 2 * R;
        d.z = clamp(s.z + (hash(this.seed, 3) - 0.5) * 70, 2, ZMAX + 10);
      }
    }
  }

  draw(g: G, s: BalloonState, shake = true) {
    g.save();
    g.imageSmoothingEnabled = false;
    const hit = s.flashes.find((f) => f.kind === "bite" || f.kind === "crash" || f.kind === "snip" || f.kind === "smash");
    if (shake && hit && s.t - hit.t < 0.35) g.translate((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5);
    this.front(g, s);
    g.restore();
    if (hit && s.t - hit.t < 0.4) {
      g.fillStyle = `rgba(255,40,30,${0.35 * (1 - (s.t - hit.t) / 0.4)})`;
      g.fillRect(0, 0, BW, BH);
    }
    this.hud(g, s);
  }

  // ------------------------------------------------------------ side view (only used for the endings)

  private side(g: G, s: BalloonState, withBalloon = true) {
    const sk = this.sky;
    const SX = 2.2;
    const SZ = 1.6;
    const GY = 252;
    const bx = 150;
    const px = (wx: number) => bx + (wx - s.x) * SX;
    const pz = (z: number) => GY - z * SZ;
    sky(g, sk, GY);
    stars(g, sk, 160);
    // Far clouds and hills scroll slowly.
    for (let i = 0; i < 9; i++) cloud(g, ((i * 117 - s.x * 0.18) % 620 + 620) % 620 - 70, 24 + hash(i, 4) * 120, 0.9 + hash(i, 5) * 0.9, sk.cloud, 0.55);
    g.fillStyle = sk.cityFar;
    g.globalAlpha = 0.5;
    for (let i = -1; i < 12; i++) {
      const x0 = ((i * 80 - s.x * 0.35) % 960 + 960) % 960 - 80;
      g.beginPath();
      g.moveTo(x0, GY);
      g.quadraticCurveTo(x0 + 40, GY - 38 - hash(i, 9) * 20, x0 + 90, GY);
      g.fill();
    }
    g.globalAlpha = 1;
    const ter = terrainAt(s.y);
    // Things behind the balloon: buildings, sharks.
    if (ter === "city" || s.y < -BEACH_HALF + 30) {
      for (const b of s.buildings) {
        const dy = Math.abs(b.y - s.y);
        if (dy > 50 + b.d / 2) continue;
        const near = dy < b.d / 2 + 8;
        const sx = px(b.x);
        if (sx < -30 || sx > BW + 30) continue;
        if (!near && ter !== "city") continue;
        g.globalAlpha = near ? 1 : 0.28;
        g.fillStyle = buildingTone(b, sk, near ? 0 : 1);
        const w = b.w * SX;
        const h = b.h * SZ;
        g.fillRect(sx - w / 2, GY - h, w, h);
        g.fillStyle = "rgba(0,0,0,0.25)";
        g.fillRect(sx + w / 2 - 3, GY - h, 3, h);
        if (near) {
          const lit = sk.light < 0.8;
          for (let wy = GY - h + 4; wy < GY - 4; wy += 6)
            for (let wx2 = sx - w / 2 + 3; wx2 < sx + w / 2 - 4; wx2 += 5) {
              g.fillStyle = lit && hash(wx2, wy) > 0.4 ? "#ffe08a" : "rgba(30,50,80,0.55)";
              g.fillRect(wx2, wy, 2, 3);
            }
        }
        g.globalAlpha = 1;
      }
    }
    // The ground band.
    const gt = ter === "sea" ? sk.sea : ter === "city" ? "#3c414c" : sk.sand;
    g.fillStyle = gt;
    g.fillRect(0, GY, BW, BH - GY);
    if (ter === "sea") {
      g.fillStyle = sk.seaDeep;
      for (let i = 0; i < 40; i++) g.fillRect((i * 29 - s.x * SX * 0.9) % (BW + 30) + 0, GY + 3 + (i % 5) * 3, 10, 1);
      for (const sh of s.sharks) {
        const dy = Math.abs(sh.y - s.y);
        if (dy > 40) continue;
        const x = px(sh.x);
        if (x < -20 || x > BW + 20) continue;
        const clear = dy < 16;
        if (sh.state === "idle" || sh.state === "cool") {
          g.globalAlpha = clear ? 0.9 : 0.4;
          g.fillStyle = "#38424e";
          g.beginPath();
          g.moveTo(x - 4, GY + 1);
          g.lineTo(x, GY - 7);
          g.lineTo(x + 5, GY + 1);
          g.fill();
          g.globalAlpha = 1;
        } else if (sh.state === "warn") {
          g.strokeStyle = "rgba(255,255,255,0.8)";
          g.lineWidth = 1;
          const r = 4 + sh.t * 14;
          g.beginPath();
          g.ellipse(x, GY + 2, r, r * 0.3, 0, 0, 7);
          g.stroke();
          g.fillStyle = "#38424e";
          g.beginPath();
          g.moveTo(x - 4, GY + 1);
          g.lineTo(x, GY - 8);
          g.lineTo(x + 5, GY + 1);
          g.fill();
        } else if (sh.state === "jump") {
          const u = Math.min(1, sh.t / 0.8);
          const y = pz(Math.sin(u * Math.PI) * 26);
          g.save();
          g.translate(x, y);
          g.rotate(-1.1 + u * 2.2);
          g.fillStyle = "#6a7684";
          g.beginPath();
          g.ellipse(0, 0, 13, 4.5, 0, 0, 7);
          g.fill();
          g.fillStyle = "#e8eef4";
          g.beginPath();
          g.ellipse(2, 2, 10, 2.2, 0, 0, 7);
          g.fill();
          g.fillStyle = "#6a7684";
          g.beginPath();
          g.moveTo(-12, 0);
          g.lineTo(-19, -6);
          g.lineTo(-19, 6);
          g.fill();
          g.fillStyle = "#fff";
          g.fillRect(8, -1, 4, 1.6);
          g.restore();
        }
      }
    } else if (ter === "beach") {
      g.fillStyle = "rgba(160,130,70,0.5)";
      for (let i = 0; i < 30; i++) g.fillRect((i * 37 - s.x * SX) % (BW + 40) + 0, GY + 4 + (i % 4) * 4, 6, 1);
      for (let i = 0; i < 8; i++) {
        const wx = i * 130 + 40;
        const x = px(wx);
        if (x < -20 || x > BW + 20) continue;
        g.strokeStyle = "#6a4a20";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x, GY);
        g.quadraticCurveTo(x + 3, GY - 14, x + 1, GY - 26);
        g.stroke();
        g.strokeStyle = "#2f8a3a";
        for (let k = -2; k <= 2; k++) {
          g.beginPath();
          g.moveTo(x + 1, GY - 26);
          g.quadraticCurveTo(x + 1 + k * 7, GY - 32, x + 1 + k * 10, GY - 22);
          g.stroke();
        }
      }
    } else {
      g.fillStyle = "#2a2e38";
      for (let i = 0; i < 20; i++) g.fillRect((i * 53 - s.x * SX) % (BW + 40), GY + 6, 18, 2);
    }
    // Jalca Unchained's balloon, lying on the beach where it came down.
    if (s.rival.phase === "landed") {
      const x = px(s.rival.x);
      if (x > -40 && x < BW + 40) this.drawRival(g, s, x, GY, 250 / 1.1, 250);
    }
    // Spells.
    for (const o of s.orbs) {
      if (o.state === "got" || o.state === "gone") continue;
      const x = px(o.x);
      if (x < -20 || x > BW + 20) continue;
      drawOrbDot(g, x, pz(o.z), 7, o, this.tt);
    }
    // Gulls.
    for (const gl of s.gulls) {
      const x = px(gl.x);
      if (x < -30 || x > BW + 30) continue;
      const dy = Math.abs(gl.y - s.y);
      drawGull(g, x, pz(gl.z), (1.5 - Math.min(0.4, dy / 120)) * (gl.state === "dead" ? 0.9 : 1), this.tt, gl.state);
    }
    // The balloon.
    if (withBalloon) drawBalloonSide(g, bx, pz(s.z), this.tt, s.burning, s.ropes, 1, sk);
    // Flashes: sparkle when a spell is caught.
    for (const f of s.flashes) {
      if (f.kind !== "caught") continue;
      const u = (s.t - f.t) / 0.8;
      g.strokeStyle = `rgba(255,240,120,${1 - u})`;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(bx, pz(s.z + 7), 10 + u * 26, 0, 7);
      g.stroke();
    }
    g.fillStyle = sk.light < 0.8 ? "rgba(6,10,40,0.22)" : "rgba(0,0,0,0)";
    g.fillRect(0, 0, BW, BH);
  }

  // ------------------------------------------------------------ front view (inside the basket)

  /** Where things are relative to the basket: the beach is an arc, so the view turns with it. */
  private frame(s: BalloonState) {
    const F = 250;
    const H0 = 118;
    const ez = s.z + 6;
    const R = COAST_R;
    const ab = s.x / R;
    const rb = R + s.y;
    const cb = Math.cos(ab);
    const sb = Math.sin(ab);
    const pbx = rb * cb;
    const pby = rb * sb;
    // Unrolled positions (x along the beach, y from it) to: dx ahead of the basket, dy to its right.
    const rel = (os: number, oy: number) => {
      const ao = os / R;
      const ro = R + oy;
      const rx = ro * Math.cos(ao) - pbx;
      const ry = ro * Math.sin(ao) - pby;
      return { dx: -rx * sb + ry * cb, dy: rx * cb + ry * sb };
    };
    const proj = (os: number, oy: number, oz: number) => {
      const r = rel(os, oy);
      return { x: 240 + (r.dy * F) / r.dx, y: H0 - ((oz - ez) * F) / r.dx, d: r.dx };
    };
    return { F, H0, ez, R, ab, rb, rel, proj };
  }

  /** The spell under a tap on the picture (canvas coordinates), if any. */
  pick(s: BalloonState, px: number, py: number): Orb | null {
    const { F, proj } = this.frame(s);
    let best: Orb | null = null;
    let bd = 1e9;
    for (const o of s.orbs) {
      if (o.state !== "air" && o.state !== "bounced") continue;
      const p = proj(o.x, o.y, o.z);
      if (p.d < 2 || p.d > 300) continue;
      const r = clamp((7 * F) / p.d, 1.5, 40) + 14;
      const dd = Math.hypot(p.x - px, p.y - py);
      if (dd <= r && dd < bd) {
        bd = dd;
        best = o;
      }
    }
    return best;
  }

  /** The hand reaches for a point on the picture. */
  startReach(tx: number, ty: number, ok: boolean, tier: number) {
    this.reachAnim = { t: 0, tx, ty, ok, tier };
  }

  /** How far below the basket the nearest thing to hit is (a roof, or the ground). */
  private clearance(s: BalloonState): number {
    let top = 0;
    if (s.y < -BEACH_HALF + 14)
      for (const b of s.buildings) if (Math.abs(b.x - s.x) < b.w / 2 + 5 && Math.abs(b.y - s.y) < b.d / 2 + 5) top = Math.max(top, b.h);
    return s.z - top;
  }

  private front(g: G, s: BalloonState) {
    const sk = this.sky;
    const { F, H0, ez, R, ab, rb, rel, proj } = this.frame(s);
    sky(g, sk, H0 + 2);
    stars(g, sk, H0);
    for (let i = 0; i < 7; i++) cloud(g, ((i * 140 - ab * F * 0.9 + s.y * 0.8 + this.tt * 2) % 640 + 640) % 640 - 80, 30 + hash(i, 4) * 70, 1 + hash(i, 5), sk.cloud, 0.6);
    g.fillStyle = sk.cityFar;
    g.globalAlpha = 0.45;
    g.fillRect(0, H0 - 7, BW, 9);
    g.globalAlpha = 1;
    // The ground, scanline by scanline. A ground point ahead at distance d (along the view) lies on the beach arc where
    // the circle of radius R meets that distance.
    const eye = Math.max(2, ez);
    for (let row = H0 + 1; row < BH; row += 2) {
      const d = Math.min(1500, (eye * F) / (row - H0));
      const lat = (k: number) => Math.sqrt(Math.max(0, (R + k) * (R + k) - d * d)) - rb;
      const lc = lat(0);
      const wx = s.x + R * Math.atan2(d, rb + lc);
      const fog = clamp(d / 700, 0, 0.88);
      const colAt = (t: "city" | "beach" | "sea") => {
        if (t === "beach") {
          return sk.sand;
        }
        if (t === "sea") return Math.floor(wx / 9) % 2 ? sk.sea : sk.seaDeep;
        return Math.floor(wx / 26) % 2 ? "#3c414c" : "#2f343e";
      };
      const e0 = clamp(240 + (lat(-BEACH_HALF) * F) / d, 0, BW);
      const e1 = clamp(240 + (lat(BEACH_HALF) * F) / d, 0, BW);
      g.fillStyle = colAt("city");
      g.fillRect(0, row, e0, 2);
      g.fillStyle = colAt("beach");
      g.fillRect(e0, row, e1 - e0, 2);
      g.fillStyle = colAt("sea");
      g.fillRect(e1, row, BW - e1, 2);
      g.fillStyle = sk.low;
      g.globalAlpha = fog;
      g.fillRect(0, row, BW, 2);
      g.globalAlpha = 1;
    }
    // Buildings, far to near.
    const near = s.buildings.filter((b) => b.x - s.x > -30 && b.x - s.x < 700 && b.y - s.y > -330 && b.y - s.y < 260);
    const bl = near
      .map((b) => ({ b, r: rel(b.x, b.y) }))
      .filter((o) => o.r.dx > 6)
      .sort((a, c) => c.r.dx - a.r.dx);
    const drawB = ({ b, r }: { b: Building; r: { dx: number; dy: number } }) => {
      const d = r.dx - b.w / 2;
      if (d < 4) return;
      const bx = 240 + (r.dy * F) / d;
      const w = (b.d * F) / d;
      if (bx + w / 2 < -5 || bx - w / 2 > BW + 5) return;
      const baseY = H0 + (ez * F) / d;
      const topY = H0 - ((b.h - ez) * F) / d;
      g.fillStyle = buildingTone(b, sk, 0);
      g.fillRect(bx - w / 2, topY, w, baseY - topY);
      g.fillStyle = "rgba(0,0,0,0.22)";
      g.fillRect(bx + w / 2 - w * 0.2, topY, w * 0.2, baseY - topY);
      if (w > 10) {
        const lit = sk.light < 0.8;
        for (let wy = topY + 3; wy < baseY - 3; wy += 6)
          for (let wx2 = bx - w / 2 + 2; wx2 < bx + w / 2 - 3; wx2 += 5) {
            g.fillStyle = lit && hash(wx2, wy) > 0.4 ? "#ffe08a" : "rgba(30,50,80,0.5)";
            g.fillRect(wx2, wy, 2, 3);
          }
      }
      g.fillStyle = sk.low;
      g.globalAlpha = clamp(d / 700, 0, 0.88);
      g.fillRect(bx - w / 2, topY, w, baseY - topY);
      g.globalAlpha = 1;
    };
    // Jalca Unchained's balloon is among the buildings, so a skyscraper in front of it hides it.
    const items: { d: number; draw: () => void }[] = bl.map((o) => ({ d: o.r.dx, draw: () => drawB(o) }));
    const rv = s.rival;
    if (rv.alpha > 0.02) {
      const rr = rel(rv.x, rv.y);
      if (rr.dx > 15) {
        const p = proj(rv.x, rv.y, rv.z);
        items.push({ d: rr.dx, draw: () => this.drawRival(g, s, p.x, p.y, p.d, F) });
      }
    }
    items.sort((a, c) => c.d - a.d);
    for (const it of items) it.draw();
    // Sharks that are about to jump or are jumping.
    for (const sh of s.sharks) {
      if (sh.state === "idle" || sh.state === "cool") continue;
      const arc = sh.state === "jump" ? Math.sin(Math.min(1, sh.t / 0.8) * Math.PI) * 26 : 0;
      const p = proj(sh.x, sh.y, arc);
      if (p.d < 4 || p.d > 300) continue;
      const k = F / p.d;
      g.fillStyle = "#6a7684";
      g.beginPath();
      g.ellipse(p.x, p.y, 13 * k * 0.5, 4.5 * k, 0, 0, 7);
      g.fill();
      g.fillStyle = "#38424e";
      g.beginPath();
      g.moveTo(p.x - 3 * k, p.y - 3 * k);
      g.lineTo(p.x, p.y - 9 * k);
      g.lineTo(p.x + 4 * k, p.y - 3 * k);
      g.fill();
      if (sh.state === "warn") {
        g.strokeStyle = "rgba(255,255,255,0.7)";
        g.lineWidth = 1;
        g.beginPath();
        g.ellipse(p.x, p.y + 2 * k, (5 + sh.t * 12) * k, (2 + sh.t * 4) * k, 0, 0, 7);
        g.stroke();
      }
    }
    // Wind dust: little streaks that show where the air goes.
    for (const d of this.dust) {
      const p = proj(d.x, d.y, d.z);
      if (p.d < 6 || p.x < 0 || p.x > BW || p.y < 0 || p.y > BH) continue;
      const w = wind(d.x, d.y, d.z, s.t);
      const q = proj(d.x - w.u * 0.22, d.y - w.v * 0.22, d.z);
      g.strokeStyle = `rgba(255,255,255,${clamp(1 - p.d / 220, 0.15, 0.7)})`;
      g.lineWidth = clamp((F / p.d) * 0.5, 0.7, 2);
      g.beginPath();
      g.moveTo(q.x, q.y);
      g.lineTo(p.x, p.y);
      g.stroke();
    }
    // Spells and gulls.
    const things: { d: number; draw: () => void }[] = [];
    for (const o of s.orbs) {
      if (o.state === "got" || o.state === "gone") continue;
      const p = proj(o.x, o.y, o.z);
      if (p.d < 3 || p.d > 300) continue;
      things.push({ d: p.d, draw: () => drawOrbDot(g, p.x, p.y, clamp((7 * F) / p.d, 1.5, 40), o, this.tt) });
    }
    for (const gl of s.gulls) {
      const p = proj(gl.x, gl.y, gl.z);
      if (p.d < 3 || p.d > 300) continue;
      things.push({ d: p.d, draw: () => drawGull(g, p.x, p.y, clamp((F / p.d) * 0.9, 0.35, 12), this.tt, gl.state, true) });
    }
    things.sort((a, b) => b.d - a.d);
    for (const t of things) t.draw();

    // Inside the balloon, above: the underside of the envelope and the burner.
    const cols = ["#d83a3a", "#f2e6c8", "#d83a3a", "#f2e6c8", "#3a6ad8", "#f2e6c8"];
    g.save();
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(BW, 0);
    g.lineTo(BW, 36);
    g.quadraticCurveTo(240, 86, 0, 36);
    g.closePath();
    g.clip();
    for (let i = 0; i < 6; i++) {
      g.fillStyle = cols[i];
      g.fillRect((i * BW) / 6, 0, BW / 6 + 1, 90);
    }
    const sh = g.createLinearGradient(0, 0, 0, 80);
    sh.addColorStop(0, "rgba(0,0,0,0.55)");
    sh.addColorStop(1, `rgba(255,${s.burning ? 190 : 120},60,${s.burning ? 0.45 : 0.12})`);
    g.fillStyle = sh;
    g.fillRect(0, 0, BW, 90);
    g.restore();
    g.strokeStyle = "rgba(0,0,0,0.5)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, 36);
    g.quadraticCurveTo(240, 86, BW, 36);
    g.stroke();
    // Burner and flame.
    g.fillStyle = "#3a3a42";
    g.fillRect(228, 52, 24, 7);
    if (s.burning) {
      const f = 20 + Math.sin(this.tt * 38) * 5;
      const gr = g.createLinearGradient(0, 52, 0, 52 - f);
      gr.addColorStop(0, "#fff6b0");
      gr.addColorStop(0.5, "#ffb030");
      gr.addColorStop(1, "rgba(255,80,20,0)");
      g.fillStyle = gr;
      g.beginPath();
      g.ellipse(240, 52 - f / 2, 8, f / 2 + 2, 0, 0, 7);
      g.fill();
    } else {
      g.fillStyle = "#ffb030";
      g.fillRect(239, 49, 2, 3);
    }
    // The basket: wicker rim at the bottom, ropes to the corners, one hand on the rim.
    g.strokeStyle = "#5a3a1c";
    g.lineWidth = 2;
    for (const [bx0, tx] of [[14, 40], [466, 440]] as const)
      for (let i = 0; i < ROPES / 2; i++) {
        const cut = i + (bx0 > 240 ? 2 : 0) >= s.ropes && s.ropes < ROPES;
        g.beginPath();
        g.moveTo(bx0 + (bx0 > 240 ? -i * 14 : i * 14), 222);
        g.lineTo(tx + (bx0 > 240 ? -i * 22 : i * 22), cut ? 140 : 30);
        g.stroke();
      }
    g.fillStyle = "#a8742c";
    g.fillRect(0, 222, BW, 48);
    for (let x = 0; x < BW; x += 8) {
      g.fillStyle = x % 16 ? "#8a5c20" : "#b88434";
      g.fillRect(x, 232, 4, 38);
    }
    for (let y = 236; y < BH; y += 8) {
      g.fillStyle = "rgba(60,36,10,0.45)";
      g.fillRect(0, y, BW, 2);
    }
    g.fillStyle = "#c8943c";
    g.fillRect(0, 216, BW, 9);
    g.fillStyle = "rgba(0,0,0,0.25)";
    g.fillRect(0, 225, BW, 3);
    this.hand(g);
    g.fillStyle = sk.light < 0.8 ? "rgba(6,10,40,0.2)" : "rgba(0,0,0,0)";
    g.fillRect(0, 0, BW, 216);
    // Too close to what lies below the basket: the edges of the picture glow red (you cannot see straight down).
    const clear = s.phase === "end" ? 99 : this.clearance(s);
    if (s.launched && clear < 16) {
      const a = clamp((16 - clear) / 16, 0, 1) * (0.35 + 0.15 * Math.sin(this.tt * 10));
      const gr = g.createRadialGradient(240, 135, 80, 240, 135, 280);
      gr.addColorStop(0, "rgba(255,40,30,0)");
      gr.addColorStop(1, `rgba(255,40,30,${a})`);
      g.fillStyle = gr;
      g.fillRect(0, 0, BW, BH);
      label(g, "TOO LOW", 240, 76, 10, "#ffb0a0", "center");
    }
  }

  // ------------------------------------------------------------ the hand

  private hand(g: G) {
    const a = this.reachAnim;
    const rx = 352;
    const ry = 218;
    let ext = 0;
    let fist = false;
    let hx = rx;
    let hy = ry;
    if (a) {
      const u = a.t / 0.75;
      const e = (v: number) => v * v * (3 - 2 * v);
      ext = u < 0.4 ? e(u / 0.4) : 1 - e((u - 0.4) / 0.6);
      fist = a.ok && u >= 0.4;
      hx = rx + (a.tx - rx) * ext;
      hy = ry + (a.ty - ry) * ext;
    }
    if (ext > 0.04) {
      g.strokeStyle = "#5a6a8a";
      g.lineWidth = 15;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(rx + 44, 262);
      g.lineTo(hx + 4, hy + 8);
      g.stroke();
      g.strokeStyle = "#7a8aaa";
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(rx + 40, 262);
      g.lineTo(hx + 2, hy + 6);
      g.stroke();
      g.lineCap = "butt";
    }
    g.save();
    g.translate(hx - rx, hy - ry);
    g.fillStyle = "#e0b890";
    if (fist) {
      g.beginPath();
      g.ellipse(rx, ry - 2, 15, 12, 0, 0, 7);
      g.fill();
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.ellipse(rx - 9 + i * 6, ry - 11, 4, 5, 0, 0, 7);
        g.fill();
      }
      if (a) {
        const o = { id: 1, tier: a.tier } as Orb;
        drawOrbDot(g, rx, ry - 4, 8 * (1 - ext * 0.3), o, this.tt, true);
      }
    } else {
      g.beginPath();
      g.ellipse(rx, ry, 24, 14, -0.15, 0, 7);
      g.fill();
      const open = clamp(ext * 2, 0, 1);
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.ellipse(rx - 14 + i * 11 + (i - 1.5) * 3 * open, ry - 9 - open * 5, 5, 10 + open * 2, (i - 1.5) * 0.18 * open + 0.1 * (i - 1.5), 0, 7);
        g.fill();
      }
      g.beginPath();
      g.ellipse(rx + 22, ry - 4 - open * 3, 9, 5, 0.7 - open * 0.5, 0, 7);
      g.fill();
      g.strokeStyle = "rgba(90,50,20,0.5)";
      g.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.moveTo(rx - 10 + i * 11, ry - 12);
        g.lineTo(rx - 10 + i * 11, ry - 2);
        g.stroke();
      }
    }
    g.restore();
    if (ext <= 0.04) {
      g.fillStyle = "#5a6a8a";
      g.fillRect(380, 222, 40, 4);
    }
  }

  // ------------------------------------------------------------ Jalca Unchained's balloon

  /** `x, y` is where its basket is on the picture, `d` how far away it is. */
  /** A collapsed balloon: a heap of striped cloth with folds, a tipped basket and slack ropes. */
  private heap(g: G, x: number, y: number, k: number, settle: number) {
    const hf = 1 - 0.3 * settle;
    const half = 19 * k;
    const prof = (u: number) => {
      const body = Math.pow(Math.max(0, 1 - u * u), 0.7);
      const folds = 0.78 + 0.16 * Math.sin(u * 8 + 1.3) + 0.1 * Math.sin(u * 15 + 0.4);
      return 15 * k * hf * body * folds + 1.2 * k;
    };
    // The basket, tipped on its side, with slack ropes to the heap.
    const bx = x - 24 * k;
    g.strokeStyle = "#2a1a40";
    g.lineWidth = Math.max(0.5, 0.35 * k);
    for (const o of [-3, 0, 3]) {
      g.beginPath();
      g.moveTo(bx + 4 * k, y - (2 + o * 0.4) * k);
      g.quadraticCurveTo(bx + 12 * k, y + 1 * k, x - half * 0.7 + o * k, y - prof(-0.7) * 0.8);
      g.stroke();
    }
    g.save();
    g.translate(bx, y - 3 * k);
    g.rotate(-0.35);
    g.fillStyle = "#15161c";
    g.fillRect(-5 * k - 1, -3.2 * k - 1, 10 * k + 2, 6.4 * k + 2);
    g.fillStyle = "#8a5e32";
    g.fillRect(-5 * k, -3.2 * k, 10 * k, 6.4 * k);
    g.fillStyle = "#6a4624";
    for (let i = 0; i < 3; i++) g.fillRect(-5 * k, (-2.4 + i * 1.9) * k, 10 * k, 0.6 * k);
    g.restore();
    // The cloth lying out along the ground to the right.
    g.fillStyle = "#3a1a6a";
    g.fillRect(x + half * 0.7, y - 1.8 * k, 14 * k, 1.8 * k);
    g.fillStyle = "#e8c050";
    g.fillRect(x + half * 0.7 + 5 * k, y - 1.8 * k, 4 * k, 1.8 * k);
    // The heap, column by column: stripes of purple and gold, shaded where the cloth turns away.
    const step = Math.max(1, k * 0.7);
    for (let cx = -half; cx <= half; cx += step) {
      const u = cx / half;
      const h = prof(u);
      const hn = prof(u + 0.03);
      const band = Math.floor(((u + 1) / 2) * 9 + 0.7 * Math.sin(u * 5));
      let col = band % 2 ? "#e8c050" : "#3a1a6a";
      // Draw it in slices of height so the stripes lean and bend over the folds.
      const sl = 4;
      for (let j = 0; j < sl; j++) {
        const bb = Math.floor(((u + 1) / 2) * 9 + 0.7 * Math.sin(u * 5) + (j / sl) * 0.9 * Math.sin(u * 6 + 2));
        col = bb % 2 ? "#e8c050" : "#3a1a6a";
        g.fillStyle = col;
        g.fillRect(x + cx, y - h + (h * j) / sl, step + 0.5, h / sl + 0.5);
      }
      const slope = hn - h;
      if (slope < -0.5 * k * 0.1) {
        g.fillStyle = "rgba(0,0,30,0.28)";
        g.fillRect(x + cx, y - h, step + 0.5, h);
      } else if (slope > 0.5 * k * 0.1) {
        g.fillStyle = "rgba(255,255,255,0.12)";
        g.fillRect(x + cx, y - h, step + 0.5, h);
      }
      // A dark crease where the fold changes direction.
      if (Math.abs(Math.sin(u * 8 + 1.3 + 0.0)) > 0.985 || Math.abs(Math.sin(u * 15 + 0.4)) > 0.99) {
        g.fillStyle = "rgba(10,5,30,0.55)";
        g.fillRect(x + cx, y - h, step, h);
      }
    }
    // The outline on top.
    g.strokeStyle = "rgba(15,10,40,0.7)";
    g.lineWidth = Math.max(0.5, 0.3 * k);
    g.beginPath();
    for (let cx = -half; cx <= half; cx += step) {
      const yy = y - prof(cx / half);
      if (cx === -half) g.moveTo(x + cx, yy);
      else g.lineTo(x + cx, yy);
    }
    g.stroke();
    // A puff of dust where it came down.
    if (settle < 1) {
      for (let i = 0; i < 9; i++) {
        g.fillStyle = `rgba(190,170,130,${0.5 * (1 - settle)})`;
        g.beginPath();
        g.arc(x + (hash(i, 1) - 0.5) * 40 * k * (0.4 + settle), y - (hash(i, 2) * 10 + settle * 14) * k, (4 + settle * 9) * k, 0, 7);
        g.fill();
      }
    }
  }

  private drawRival(g: G, s: BalloonState, x: number, y: number, d: number, F: number) {
    const rv = s.rival;
    const k = F / d;
    const sk = this.sky;
    const fog = clamp(d / 900, 0, 0.7);
    g.save();
    g.globalAlpha = clamp(rv.alpha * (1 - fog * 0.55), 0, 1);
    if (rv.phase === "landed") {
      this.heap(g, x, y, k, clamp(rv.t / 3, 0, 1));
      g.restore();
      return;
    }
    const lying = 0;
    const R = (12 + 7 * lying) * k;
    const eh = (28 - 18 * lying) * k;
    const ey = y - 12 * k * (1 - lying) - eh / 2 - 1 * k * lying;
    const ex = x + 14 * k * lying;
    g.strokeStyle = "#2a1a40";
    g.lineWidth = Math.max(0.6, 1.2 * k);
    for (const o of [-8, -3, 3, 8]) {
      g.beginPath();
      g.moveTo(x + o * k, y - 3 * k);
      g.lineTo(ex + o * 1.4 * k * (1 - lying * 0.6), ey + eh / 2 - 2 * k);
      g.stroke();
    }
    g.fillStyle = "#6a4a28";
    g.fillRect(x - 6 * k, y - 4 * k, 12 * k, 5 * k);
    const cols = ["#3a1a6a", "#e8c050", "#3a1a6a", "#e8c050", "#3a1a6a", "#e8c050"];
    g.save();
    g.beginPath();
    g.ellipse(ex, ey, R, eh / 2, 0, 0, 7);
    g.clip();
    for (let i = 0; i < 6; i++) {
      g.fillStyle = cols[i];
      g.fillRect(ex - R + (i * 2 * R) / 6, ey - eh / 2, (2 * R) / 6 + 0.5, eh);
    }
    g.fillStyle = "rgba(0,0,30,0.25)";
    g.fillRect(ex, ey - eh / 2, R, eh);
    g.restore();
    if (rv.phase === "descend" && Math.floor(this.tt * 6) % 2 === 0) {
      g.fillStyle = "#ffb030";
      g.fillRect(x - 1 * k, y - 8 * k, 2 * k, 4 * k);
    }
    g.restore();
    void sk;
  }

  // ------------------------------------------------------------ the HUD

  private hud(g: G, s: BalloonState) {
    // Propane.
    const pf = clamp(s.propane / TANK, 0, 1);
    g.fillStyle = "rgba(0,0,0,0.55)";
    g.fillRect(6, 6, 104, 34);
    label(g, "PROPANE", 10, 14, 8);
    g.fillStyle = "#1c1c24";
    g.fillRect(10, 21, 96, 8);
    g.fillStyle = pf > 0.3 ? "#5ad07a" : pf > 0.12 ? "#f0c040" : "#f05a3a";
    if (pf < 0.12 && Math.floor(this.tt * 4) % 2 === 0) g.fillStyle = "#ffffff";
    g.fillRect(10, 21, 96 * pf, 8);
    label(g, `HEIGHT ${Math.round(s.z)}`, 10, 35, 8, "#ffe9a8");
    // Progress along the flight.
    const x0 = 140;
    const w = 200;
    g.fillStyle = "rgba(0,0,0,0.55)";
    g.fillRect(x0 - 6, 6, w + 12, 24);
    g.fillStyle = "#3a4a60";
    g.fillRect(x0, 16, w, 4);
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(x0 + clamp(s.x / XEND, 0, 1) * w, 18, 4, 0, 7);
    g.fill();
    // Ropes, basket, spells.
    g.fillStyle = "rgba(0,0,0,0.55)";
    g.fillRect(BW - 118, 6, 112, 34);
    label(g, "ROPES", BW - 112, 14, 8);
    for (let i = 0; i < ROPES; i++) {
      g.fillStyle = i < s.ropes ? "#d8a060" : "#4a3a2a";
      g.fillRect(BW - 66 + i * 12, 10, 8, 3);
      g.fillRect(BW - 66 + i * 12 + 3, 10, 2, 9);
    }
    label(g, "BASKET", BW - 112, 28, 8);
    for (let i = 0; i < BASKET_HP; i++) {
      g.fillStyle = i < s.basket ? "#d8a060" : "#4a3a2a";
      g.fillRect(BW - 66 + i * 12, 24, 9, 6);
    }
    label(g, `SPEED ${s.vx >= 0 ? "+" : ""}${Math.round(s.vx)}`, BW - 112, 38, 7, s.vx >= 0 ? "#ffd65a" : "#8ab8ff");
    // Caught spells.
    const c = [0, 0, 0, 0, 0];
    for (const t of s.caught) c[t]++;
    let cx = 10;
    for (let t = 0; t < 5; t++) {
      if (!c[t]) continue;
      g.fillStyle = TIER_COL[t];
      g.beginPath();
      g.arc(cx + 7, 56, 7, 0, 7);
      g.fill();
      label(g, TIER_LETTER[t], cx + 7, 56.5, t === 4 ? 6 : 8, "#141414", "center");
      label(g, `x${c[t]}`, cx + 17, 56, 8);
      cx += 36;
    }
    // The note.
    if (s.noteT > 0 && s.phase === "play") {
      g.font = "bold 10px sans-serif";
      const wd = g.measureText(s.note).width + 16;
      g.fillStyle = "rgba(0,0,0,0.62)";
      g.fillRect(240 - wd / 2, BH - 22, wd, 16);
      label(g, s.note, 240, BH - 14, 10, "#fff", "center");
    }
  }

  // ------------------------------------------------------------ the endings

  /** Draws the ending from inside the basket, as in flight: the view stays first-person. */
  drawEnd(g: G, s: BalloonState) {
    const t = s.endT;
    const kind = s.end ?? "missed";
    const H0 = 118;
    g.save();
    g.imageSmoothingEnabled = false;
    // The last frame, without the HUD.
    if (kind === "sea") {
      // The basket sinks: the whole picture slides up as the water climbs over the rim.
      const sink = Math.min(1, t / 2.5);
      g.translate(0, -sink * 40);
      this.front(g, s);
      g.restore();
      g.save();
      g.imageSmoothingEnabled = false;
      const lvl = BH - sink * 175;
      g.fillStyle = "rgba(40,110,150,0.78)";
      g.fillRect(0, lvl, BW, BH - lvl);
      g.fillStyle = "rgba(200,240,255,0.55)";
      for (let x = 0; x < BW; x += 6) g.fillRect(x, lvl + Math.sin(x * 0.12 + t * 4) * 2, 6, 2);
      // Fins circle in front.
      for (let i = 0; i < 3; i++) {
        const fx = 240 + Math.cos(t * 0.9 + i * 2.1) * (110 + i * 25);
        const fy = lvl - 6 + i * 3;
        g.fillStyle = "#38424e";
        g.beginPath();
        g.moveTo(fx - 7, fy + 8);
        g.lineTo(fx, fy - 12 - i * 2);
        g.lineTo(fx + 8, fy + 8);
        g.fill();
      }
      label(g, "DOWN INTO THE SEA", 240, 40, 16, "#d8f0ff", "center");
    } else if (kind === "city") {
      this.front(g, s);
      // A wall of windows rushes up and fills the view; then smoke.
      const u = Math.min(1, t / 1.2);
      const top = 216 - u * 216;
      g.fillStyle = "#4a505c";
      g.fillRect(0, top, BW, 216 - top);
      g.fillStyle = "#e8d890";
      for (let r = 0; r < 10; r++) for (let c = 0; c < 16; c++) {
        const wy = top + r * 22 + 6;
        if (hash(r, c) < 0.45 && wy < 206) g.fillRect(c * 30 + 6, wy, 14, 10);
      }
      for (let i = 0; i < 16; i++) {
        const w = (t * 0.5 + i * 0.11) % 1.5;
        g.fillStyle = `rgba(50,50,54,${0.55 * (1 - w / 1.5)})`;
        g.beginPath();
        g.arc(60 + hash(i, 2) * 360 + Math.sin(w * 4 + i) * 10, 216 - w * 200, 14 + w * 22, 0, 7);
        g.fill();
      }
      g.fillStyle = "rgba(255,40,30,0.18)";
      g.fillRect(0, 0, BW, BH);
      label(g, "CRASHED INTO THE CITY", 240, 40, 16, "#ffd0c0", "center");
    } else {
      // Landed or missed: the beach, with someone walking up to the basket.
      this.front(g, s);
      const walk = Math.min(1, t / 3.2);
      const sc = kind === "landed" ? 1.2 + walk * 6.8 : 0.8 + walk * 3.4;
      const fy = H0 + 14 + walk * 84;
      if (kind === "landed") {
        person(g, 330, fy, sc, "unchained", t);
        for (let i = 0; i < 40; i++) {
          const u = t * 60 + i * 31;
          g.fillStyle = ["#ff5a5a", "#ffd24a", "#7aff9a", "#8fd0ff", "#ff8ad8"][i % 5];
          g.fillRect(((i * 53 + 20) % 460) + 10, ((u * (0.6 + hash(i, 1) * 0.6)) % 300) - 20, 3, 5);
        }
        label(g, "YOU TOUCH DOWN", 240, 22, 18, "#fff7c0", "center");
      } else {
        person(g, 236, fy, sc, "crab", t);
        label(g, "THE CRAB-MAN WAITS", 240, 22, 16, "#ffd0c0", "center");
      }
    }
    g.restore();
  }
}

let figCanvas: HTMLCanvasElement | null = null;

/** A figure seen from the basket, feet at (x, y); `k` is the on-screen size of one sprite pixel (the figure is painted at 4 and scaled). */
function person(g: G, x: number, y: number, k: number, who: "unchained" | "crab", t: number) {
  const FW = 240;
  const FH = 300;
  const FB = 290;
  figCanvas ??= document.createElement("canvas");
  figCanvas.width = FW;
  figCanvas.height = FH;
  const f = figCanvas.getContext("2d");
  if (!f) return;
  f.imageSmoothingEnabled = false;
  if (who === "crab") drawCrabMan(f, FW / 2, FB, 4, t);
  else drawBossFigure(f, "unchained", FW / 2, FB, 4, "taunt", t);
  const q = k / 4;
  g.save();
  g.imageSmoothingEnabled = false;
  g.drawImage(figCanvas, x - (FW / 2) * q, y - FB * q, FW * q, FH * q);
  g.restore();
}
