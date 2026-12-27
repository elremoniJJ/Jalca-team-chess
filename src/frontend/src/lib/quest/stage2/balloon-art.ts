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
  ZONE_A,
  ZONE_B,
  ROPES,
  BASKET_HP,
  terrainAt,
  wind,
} from "./balloon";

export const BW = 480;
export const BH = 270;
export type View = "side" | "top" | "front";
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
  private seed = 1;

  constructor(tod: TimeOfDay) {
    this.sky = SKIES[tod];
    this.night = tod === "night";
    for (let i = 0; i < 60; i++) this.dust.push({ x: hash(i, 1), y: hash(i, 2), z: hash(i, 3), px: 0, py: 0 });
  }

  update(dt: number, s: BalloonState) {
    this.tt += dt;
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

  draw(g: G, s: BalloonState, view: View, shake = true) {
    g.save();
    g.imageSmoothingEnabled = false;
    const hit = s.flashes.find((f) => f.kind === "bite" || f.kind === "crash" || f.kind === "snip" || f.kind === "smash");
    if (shake && hit && s.t - hit.t < 0.35) g.translate((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5);
    if (view === "side") this.side(g, s);
    else if (view === "top") this.top(g, s);
    else this.front(g, s);
    g.restore();
    if (hit && s.t - hit.t < 0.4) {
      g.fillStyle = `rgba(255,40,30,${0.35 * (1 - (s.t - hit.t) / 0.4)})`;
      g.fillRect(0, 0, BW, BH);
    }
    this.hud(g, s, view);
  }

  // ------------------------------------------------------------ side view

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
    // The landing area, on the beach.
    {
      const a = px(ZONE_A);
      const b = px(ZONE_B);
      if (b > -10 && a < BW + 10) {
        g.fillStyle = "#f4f0e4";
        g.fillRect(a, GY - 1, b - a, 3);
        for (let x = a; x < b; x += 14) {
          g.fillStyle = "#e0402a";
          g.fillRect(x, GY - 1, 7, 3);
        }
        for (const fx of [a, b]) {
          g.fillStyle = "#6a4a20";
          g.fillRect(fx - 1, GY - 22, 2, 22);
          g.fillStyle = "#e0402a";
          g.fillRect(fx + 1, GY - 22, 11, 7);
          g.fillStyle = "#fff";
          g.fillRect(fx + 1, GY - 18, 11, 2);
        }
        label(g, "LANDING AREA", (a + b) / 2, GY - 30, 8, "#fff", "center");
      }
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

  // ------------------------------------------------------------ top view

  private top(g: G, s: BalloonState) {
    const sk = this.sky;
    const KY = 1.6; // px per unit forward
    const KX = 1.5; // px per unit sideways
    const by = 205;
    const sx = (wy: number) => 240 + (wy - s.y) * KX;
    const sy = (wx: number) => by - (wx - s.x) * KY;
    const xl = sx(-BEACH_HALF);
    const xr = sx(BEACH_HALF);
    // Ground, seen from above.
    g.fillStyle = sk.sea;
    g.fillRect(0, 0, BW, BH);
    g.fillStyle = sk.seaDeep;
    for (let i = 0; i < 70; i++) {
      const yy = ((i * 47 + s.x * KY * 0.9) % (BH + 20)) - 10;
      g.fillRect(xr + 14 + hash(i, 1) * (BW - xr), yy, 12, 1);
    }
    g.fillStyle = "#464b57";
    g.fillRect(0, 0, Math.max(0, xl), BH);
    g.fillStyle = sk.sand;
    g.fillRect(xl, 0, xr - xl, BH);
    g.fillStyle = "rgba(160,130,70,0.4)";
    for (let i = 0; i < 30; i++) g.fillRect(xl + hash(i, 2) * (xr - xl), ((i * 41 + s.x * KY) % (BH + 20)) - 10, 5, 1);
    // Roofs.
    for (const b of s.buildings) {
      const x = sx(b.y);
      const y = sy(b.x);
      if (x < -30 || x > xl + 20 || y < -30 || y > BH + 30) continue;
      g.fillStyle = "rgba(0,0,0,0.25)";
      g.fillRect(x - (b.d * KX) / 2 + 2, y - (b.w * KY) / 2 + 2, b.d * KX, b.w * KY);
      g.fillStyle = buildingTone(b, sk, hash(b.x, b.y) * 0.3);
      g.fillRect(x - (b.d * KX) / 2, y - (b.w * KY) / 2, b.d * KX, b.w * KY);
      g.fillStyle = "rgba(255,255,255,0.08)";
      g.fillRect(x - (b.d * KX) / 2 + 2, y - (b.w * KY) / 2 + 2, b.d * KX - 4, b.w * KY - 4);
    }
    // Sharks: faint shadows in the water.
    for (const sh of s.sharks) {
      const x = sx(sh.y);
      const y = sy(sh.x);
      if (x < xr || x > BW + 20 || y < -20 || y > BH + 20) continue;
      if (sh.state === "warn") {
        g.strokeStyle = "rgba(255,255,255,0.35)";
        g.beginPath();
        g.ellipse(x, y, 3 + sh.t * 9, 3 + sh.t * 9, 0, 0, 7);
        g.stroke();
      }
      g.fillStyle = sh.state === "jump" ? "rgba(10,20,30,0.55)" : "rgba(10,30,50,0.2)";
      g.beginPath();
      g.ellipse(x, y, 7, 2.6, 1.57, 0, 7);
      g.fill();
    }
    // The landing area.
    {
      const y1 = sy(ZONE_B);
      const y2 = sy(ZONE_A);
      if (y2 > -10 && y1 < BH + 10) {
        g.fillStyle = "#f4f0e4";
        g.fillRect(xl + 1, y1, xr - xl - 2, y2 - y1);
        g.fillStyle = "#e0402a";
        for (let yy = y1; yy < y2; yy += 14) g.fillRect(xl + 1, yy, xr - xl - 2, 7);
        g.strokeStyle = "#e0402a";
        g.lineWidth = 2;
        g.strokeRect(xl + 1, y1, xr - xl - 2, y2 - y1);
        label(g, "LAND", (xl + xr) / 2, (y1 + y2) / 2, 9, "#fff", "center");
      }
    }
    // The wind at this height: streaks that flow, gold = forward, blue = backward.
    const flow = (this.tt * 26) % 40;
    for (let gy = -1; gy < 8; gy++) {
      for (let gx = 0; gx < 10; gx++) {
        const cx = gx * 50 + (gy % 2) * 24 + 12;
        const cy = gy * 40 + flow;
        const wy = s.y + (cx - 240) / KX;
        const wx = s.x + (by - cy) / KY;
        const w = wind(wx, wy, s.z, s.t);
        const len = clamp(Math.hypot(w.u, w.v) * 0.8, 3, 26);
        const ang = Math.atan2(-w.u * KY, w.v * KX); // screen direction of the wind
        const dx = Math.cos(ang) * len;
        const dyy = Math.sin(ang) * len;
        g.strokeStyle = w.u >= 0 ? "rgba(255,214,90,0.8)" : "rgba(110,170,255,0.8)";
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(cx - dx / 2, cy - dyy / 2);
        g.lineTo(cx + dx / 2, cy + dyy / 2);
        g.stroke();
        g.beginPath();
        g.moveTo(cx + dx / 2, cy + dyy / 2);
        g.lineTo(cx + dx / 2 - Math.cos(ang - 0.6) * 4, cy + dyy / 2 - Math.sin(ang - 0.6) * 4);
        g.moveTo(cx + dx / 2, cy + dyy / 2);
        g.lineTo(cx + dx / 2 - Math.cos(ang + 0.6) * 4, cy + dyy / 2 - Math.sin(ang + 0.6) * 4);
        g.stroke();
      }
    }
    // Spells: small dots.
    for (const o of s.orbs) {
      if (o.state === "got" || o.state === "gone") continue;
      const x = sx(o.y);
      const y = sy(o.x);
      if (x < -10 || x > BW + 10 || y < -10 || y > BH + 10) continue;
      drawOrbDot(g, x, y, 3.4, o, this.tt, false);
    }
    // Gulls from above: a white bird with its wings spread, a dark shadow on the ground and the crab as a red dot.
    for (const gl of s.gulls) {
      const x = sx(gl.y);
      const y = sy(gl.x);
      if (x < -10 || x > BW + 10 || y < -10 || y > BH + 10) continue;
      const flap = Math.sin(this.tt * 14 + gl.id) * 1.5;
      g.fillStyle = "rgba(0,0,0,0.22)";
      g.beginPath();
      g.ellipse(x + 3, y + 4, 7, 2.4, 0, 0, 7);
      g.fill();
      g.strokeStyle = gl.state === "dead" ? "#b8b8b0" : "#f4f4f0";
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(x - 8, y + 2 + flap);
      g.lineTo(x, y - 1);
      g.lineTo(x + 8, y + 2 + flap);
      g.stroke();
      g.fillStyle = "#f4f4f0";
      g.beginPath();
      g.ellipse(x, y, 2.4, 4, 0, 0, 7);
      g.fill();
      g.fillStyle = "#f0a020";
      g.fillRect(x - 1, y - 6, 2, 2);
      g.fillStyle = "#e0482a";
      g.fillRect(x - 1.5, y + 2, 3, 3);
    }
    // The balloon from above: a circle.
    const R = 12 * KX;
    g.fillStyle = "rgba(0,0,0,0.25)";
    g.beginPath();
    g.ellipse(240 + 3 + s.z * 0.05, by + 3 + s.z * 0.05, R, R * 0.95, 0, 0, 7);
    g.fill();
    const cols = ["#d83a3a", "#f2e6c8", "#d83a3a", "#f2e6c8", "#3a6ad8", "#f2e6c8", "#d83a3a", "#f2e6c8"];
    for (let i = 0; i < 8; i++) {
      g.fillStyle = cols[i];
      g.beginPath();
      g.moveTo(240, by);
      g.arc(240, by, R, (i * Math.PI) / 4, ((i + 1) * Math.PI) / 4);
      g.closePath();
      g.fill();
    }
    g.strokeStyle = "rgba(0,0,0,0.55)";
    g.lineWidth = 1;
    g.beginPath();
    g.arc(240, by, R, 0, 7);
    g.stroke();
    g.fillStyle = "#3a2a18";
    g.beginPath();
    g.arc(240, by, 3, 0, 7);
    g.fill();
    // Arrow at the top: forward.
    label(g, "FORWARD", 240, 52, 7, "rgba(255,255,255,0.85)", "center");
    label(g, "CITY", 22, 150, 8, "#d8dce8");
    label(g, "SEA", BW - 22, 150, 8, "#d8f0ff", "right");
    g.fillStyle = sk.light < 0.8 ? "rgba(6,10,40,0.18)" : "rgba(0,0,0,0)";
    g.fillRect(0, 0, BW, BH);
  }

  // ------------------------------------------------------------ front view (inside the basket)

  private front(g: G, s: BalloonState) {
    const sk = this.sky;
    const F = 250;
    const H0 = 118;
    const ez = s.z + 6;
    const proj = (wx: number, wy: number, wz: number) => {
      const d = wx - s.x;
      return { x: 240 + ((wy - s.y) * F) / d, y: H0 - ((wz - ez) * F) / d, d };
    };
    sky(g, sk, H0 + 2);
    stars(g, sk, H0);
    for (let i = 0; i < 7; i++) cloud(g, ((i * 140 + s.y * 0.8 + this.tt * 2) % 640 + 640) % 640 - 80, 30 + hash(i, 4) * 70, 1 + hash(i, 5), sk.cloud, 0.6);
    g.fillStyle = sk.cityFar;
    g.globalAlpha = 0.45;
    g.fillRect(0, H0 - 7, BW, 9);
    g.globalAlpha = 1;
    // The ground, scanline by scanline.
    const eye = Math.max(2, ez);
    for (let row = H0 + 1; row < BH; row += 2) {
      const d = (eye * F) / (row - H0);
      const wx = s.x + d;
      const fog = clamp(d / 420, 0, 0.85);
      const colAt = (wy: number) => {
        const t = terrainAt(wy);
        if (t === "beach") {
          if (wx >= ZONE_A && wx <= ZONE_B) return Math.floor(wx / 14) % 2 ? "#e0402a" : "#f4f0e4";
          return sk.sand;
        }
        if (t === "sea") return (Math.floor(wx / 9) + Math.floor(wy / 9)) % 2 ? sk.sea : sk.seaDeep;
        return (Math.floor(wx / 26) + Math.floor(wy / 26)) % 2 ? "#3c414c" : "#2f343e";
      };
      const edges = [-BEACH_HALF, BEACH_HALF].map((wy) => 240 + ((wy - s.y) * F) / d);
      g.fillStyle = colAt(-100);
      g.fillRect(0, row, Math.max(0, Math.min(BW, edges[0])), 2);
      g.fillStyle = colAt(0);
      g.fillRect(Math.max(0, edges[0]), row, Math.max(0, Math.min(BW, edges[1]) - Math.max(0, edges[0])), 2);
      g.fillStyle = colAt(100);
      g.fillRect(Math.max(0, Math.min(BW, edges[1])), row, BW, 2);
      g.fillStyle = sk.low;
      g.globalAlpha = fog;
      g.fillRect(0, row, BW, 2);
      g.globalAlpha = 1;
    }
    // Buildings, far to near.
    const bl = s.buildings.filter((b) => b.x - s.x > 5 && b.x - s.x < 400 && Math.abs(b.y - s.y) < 260).sort((a, b) => b.x - a.x);
    for (const b of bl) {
      const d = b.x - b.w / 2 - s.x;
      if (d < 4) continue;
      const base = proj(b.x - b.w / 2, b.y, 0);
      const top = proj(b.x - b.w / 2, b.y, b.h);
      const w = (b.d * F) / d;
      if (base.x + w / 2 < -5 || base.x - w / 2 > BW + 5) continue;
      g.fillStyle = buildingTone(b, sk, 0);
      g.fillRect(base.x - w / 2, top.y, w, base.y - top.y);
      g.fillStyle = "rgba(0,0,0,0.22)";
      g.fillRect(base.x + w / 2 - w * 0.2, top.y, w * 0.2, base.y - top.y);
      if (w > 10) {
        const lit = sk.light < 0.8;
        for (let wy = top.y + 3; wy < base.y - 3; wy += 6)
          for (let wx2 = base.x - w / 2 + 2; wx2 < base.x + w / 2 - 3; wx2 += 5) {
            g.fillStyle = lit && hash(wx2, wy) > 0.4 ? "#ffe08a" : "rgba(30,50,80,0.5)";
            g.fillRect(wx2, wy, 2, 3);
          }
      }
      g.fillStyle = sk.low;
      g.globalAlpha = clamp(d / 420, 0, 0.85);
      g.fillRect(base.x - w / 2, top.y, w, base.y - top.y);
      g.globalAlpha = 1;
    }
    // Landing area flags on the horizon.
    for (const fx of [ZONE_A, ZONE_B]) {
      for (const fy of [-BEACH_HALF, BEACH_HALF]) {
        const p0 = proj(fx, fy, 0);
        const p1 = proj(fx, fy, 22);
        if (p0.d < 5 || p0.d > 600) continue;
        g.strokeStyle = "#6a4a20";
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(p0.x, p0.y);
        g.lineTo(p1.x, p1.y);
        g.stroke();
        g.fillStyle = "#e0402a";
        g.fillRect(p1.x, p1.y, (11 * F) / p0.d, (7 * F) / p0.d);
      }
    }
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
    // Spells.
    const things: { d: number; draw: () => void }[] = [];
    for (const o of s.orbs) {
      if (o.state === "got" || o.state === "gone") continue;
      const p = proj(o.x, o.y, o.z);
      if (p.d < 3 || p.d > 260) continue;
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
    // The hand.
    g.fillStyle = "#e0b890";
    g.beginPath();
    g.ellipse(352, 218, 24, 14, -0.15, 0, 7);
    g.fill();
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.ellipse(338 + i * 11, 209, 5, 10, 0.1 * (i - 1.5), 0, 7);
      g.fill();
    }
    g.beginPath();
    g.ellipse(374, 214, 9, 5, 0.7, 0, 7);
    g.fill();
    g.strokeStyle = "rgba(90,50,20,0.5)";
    g.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.moveTo(342 + i * 11, 206);
      g.lineTo(342 + i * 11, 216);
      g.stroke();
    }
    g.fillStyle = "#5a6a8a";
    g.fillRect(380, 222, 40, 4);
    g.fillStyle = sk.light < 0.8 ? "rgba(6,10,40,0.2)" : "rgba(0,0,0,0)";
    g.fillRect(0, 0, BW, 216);
  }

  // ------------------------------------------------------------ the HUD

  private hud(g: G, s: BalloonState, view: View) {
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
    g.fillStyle = "#e0402a";
    g.fillRect(x0 + (ZONE_A / XEND) * w, 13, ((ZONE_B - ZONE_A) / XEND) * w, 10);
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(x0 + clamp(s.x / XEND, 0, 1) * w, 18, 4, 0, 7);
    g.fill();
    label(g, view === "side" ? "SIDE VIEW" : view === "top" ? "TOP VIEW" : "FRONT VIEW", x0 + w / 2, 27, 7, "#cfe4ff", "center");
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

  /** Draws the ending over the side view of the last frame. */
  drawEnd(g: G, s: BalloonState) {
    const t = s.endT;
    const kind = s.end ?? "missed";
    g.save();
    g.imageSmoothingEnabled = false;
    // The scene is the side view, with the balloon taken out and drawn here.
    this.side(g, s, false);
    const bx = 150;
    const GY = 252;
    const sk = this.sky;
    if (kind === "landed") {
      drawBalloonSide(g, bx, GY, this.tt, false, s.ropes, Math.max(0.35, 1 - t * 0.25), sk);
      for (let i = 0; i < 40; i++) {
        const u = t * 60 + i * 31;
        g.fillStyle = ["#ff5a5a", "#ffd24a", "#7aff9a", "#8fd0ff", "#ff8ad8"][i % 5];
        g.fillRect(((i * 53 + 20) % 460) + 10, ((u * (0.6 + hash(i, 1) * 0.6)) % 300) - 20, 3, 5);
      }
      label(g, "THE BALLOON LANDS", 240, 120, 18, "#fff7c0", "center");
    } else if (kind === "missed") {
      drawBalloonSide(g, bx, GY, this.tt, false, s.ropes, Math.max(0.35, 1 - t * 0.25), sk);
      // The crab-man walks in from the right.
      const cxm = BW + 50 - Math.min(1, t / 3) * 150;
      g.save();
      g.translate(cxm, GY - 4);
      g.fillStyle = "#c83a20";
      g.beginPath();
      g.ellipse(0, -26, 26, 18, 0, 0, 7);
      g.fill();
      g.fillRect(-12, -10, 5, 12);
      g.fillRect(8, -10, 5, 12);
      g.fillStyle = "#a82c18";
      for (const k of [-1, 1]) {
        g.beginPath();
        g.ellipse(k * 32, -44 + Math.sin(t * 6 + k) * 4, 11, 8, 0, 0, 7);
        g.fill();
        g.fillRect(k * 26 - 2, -40, 4, 18);
      }
      g.fillStyle = "#fff";
      g.fillRect(-12, -46, 6, 8);
      g.fillRect(6, -46, 6, 8);
      g.fillStyle = "#111";
      g.fillRect(-10, -43, 3, 4);
      g.fillRect(8, -43, 3, 4);
      g.restore();
      label(g, "THE CRAB-MAN WAITS", 240, 110, 16, "#ffd0c0", "center");
    } else if (kind === "sea") {
      const sink = Math.min(1, t / 3);
      drawBalloonSide(g, bx, GY - 4 + sink * 26, this.tt, false, s.ropes, 1 - sink * 0.5, sk);
      g.fillStyle = sk.sea;
      g.globalAlpha = 0.8;
      g.fillRect(0, GY - 2 + sink * 4, BW, BH);
      g.globalAlpha = 1;
      for (let i = 0; i < 3; i++) {
        const x = bx + Math.cos(t * 1.4 + i * 2.1) * 70;
        g.fillStyle = "#38424e";
        g.beginPath();
        g.moveTo(x - 5, GY + 3);
        g.lineTo(x, GY - 10);
        g.lineTo(x + 6, GY + 3);
        g.fill();
      }
      label(g, "DOWN INTO THE SEA", 240, 110, 16, "#d8f0ff", "center");
    } else {
      // The city: the balloon drapes over a roof, smoke rising.
      g.fillStyle = "#3c414c";
      g.fillRect(bx - 28, GY - 60, 56, 60);
      drawBalloonSide(g, bx, GY - 60, this.tt, false, s.ropes, Math.max(0.3, 1 - t * 0.4), sk);
      for (let i = 0; i < 14; i++) {
        const u = (t * 0.6 + i * 0.13) % 1.6;
        g.fillStyle = `rgba(60,60,64,${0.5 * (1 - u / 1.6)})`;
        g.beginPath();
        g.arc(bx - 20 + hash(i, 2) * 40 + Math.sin(u * 4 + i) * 6, GY - 70 - u * 60, 5 + u * 8, 0, 7);
        g.fill();
      }
      label(g, "CRASHED INTO THE CITY", 240, 110, 16, "#ffd0c0", "center");
    }
    g.restore();
    g.fillStyle = "rgba(0,0,0,0.0)";
    g.fillRect(0, 0, 1, 1);
  }
}
