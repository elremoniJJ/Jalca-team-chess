/**
 * How the hero looks with his powers: twice as big and golden while he is godlike, a brown whirlwind while he spins.
 * It hooks into `drawPerson` (art.ts), so every map shows it without changes. Also the sloth-bot's follower on the maps.
 */
import { LOOKS, type Look, drawPersonRaw, heroFx } from "./art";
import { drawPickup } from "./maze-art";
import { godActive, godLeft, setHeroMoving, spinning } from "../powers";

type G = CanvasRenderingContext2D;

const GOD_LOOK: Look = { ...LOOKS.hero, body: "#f2c13a", accent: "#fff2a8", legs: "#f4efe2", extra: "none" };

const now = () => performance.now() / 1000;

/** A dust devil with the hero spinning inside: wide at the top, a point on the ground. */
function drawSpin(g: G, x: number, y: number, size: number) {
  const t = now();
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.beginPath();
  g.ellipse(0, 0, 9, 3, 0, 0, Math.PI * 2);
  g.fill();
  const N = 10;
  const cols = ["#4a2c14", "#7a4e26", "#a87a42", "#c8a06a"];
  for (let i = 0; i < N; i++) {
    const k = i / (N - 1); // 0 at the point, 1 at the top
    const w = 2 + k * 11;
    const yy = -2 - k * 26;
    const sway = Math.sin(t * 14 + i * 0.9) * (1 + k * 3);
    g.fillStyle = cols[(i + Math.floor(t * 12)) % cols.length];
    g.fillRect(Math.round(-w + sway), Math.round(yy), Math.round(w * 2), 3);
    // A light streak that runs round the funnel.
    const sx = Math.sin(t * 16 + i * 1.7) * w * 0.8;
    g.fillStyle = "#f0dca8";
    g.fillRect(Math.round(sx), Math.round(yy), 3, 1);
  }
  // The hero, spinning at the top: a blur of arms and a fierce face.
  g.fillStyle = "#f1c9a0";
  g.fillRect(-3, -33, 6, 5);
  g.fillStyle = "#3a2a22";
  g.fillRect(-3, -34, 6, 2);
  g.fillStyle = "#ffffff";
  g.fillRect(-2, -31, 1, 1);
  g.fillRect(1, -31, 1, 1);
  g.fillStyle = "#c01818";
  g.fillRect(-1, -29, 2, 1);
  const a = t * 20;
  g.fillStyle = "#2b6cc4";
  g.fillRect(Math.round(Math.cos(a) * 10) - 1, -27, 3, 2);
  g.fillRect(Math.round(-Math.cos(a) * 10) - 1, -25, 3, 2);
  // Flying dust.
  g.fillStyle = "rgba(200,160,100,0.8)";
  for (let i = 0; i < 6; i++) {
    const p = (t * 1.7 + i / 6) % 1;
    g.fillRect(Math.round(Math.cos(i * 2.1 + t * 6) * (6 + p * 12)), Math.round(-4 - p * 8), 2, 2);
  }
  g.restore();
}

heroFx.handler = (g, x, y, face, step, bob) => {
  setHeroMoving(step !== 0);
  const god = godActive();
  const spin = spinning();
  if (!god && !spin) return false;
  if (spin) {
    drawSpin(g, Math.round(x), Math.round(y), god ? 1.6 : 1);
    return true;
  }
  const t = now();
  // The last minute of godhood: the glow flickers, a warning.
  const fading = godLeft() < 30 && Math.floor(t * 4) % 2 === 0;
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.globalAlpha = 0.22 + 0.1 * Math.sin(t * 5);
  g.fillStyle = "#ffe27a";
  g.beginPath();
  g.ellipse(0, -14, 16, 26, 0, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = 1;
  g.scale(2, 2);
  drawPersonRaw(g, fading ? LOOKS.hero : GOD_LOOK, 0, 0, face, step, bob);
  // A golden ring over his head.
  g.fillStyle = "#ffe27a";
  g.fillRect(-3, -17, 6, 1);
  g.fillStyle = "#fff6c0";
  g.fillRect(-2, -17, 2, 1);
  g.restore();
  return true;
};

/** The sloth-bot as a small follower on a map (feet at x, y). `face` is 1 or -1, `selected` shows a ring round it. */
export function drawRobot(g: G, x: number, y: number, face: number, t: number, selected = false, stunned = false) {
  g.save();
  g.translate(Math.round(x), Math.round(y));
  if (selected) {
    g.strokeStyle = `rgba(255,230,140,${0.6 + Math.sin(t * 6) * 0.3})`;
    g.lineWidth = 1;
    g.beginPath();
    g.ellipse(0, 0, 11, 4, 0, 0, Math.PI * 2);
    g.stroke();
  }
  if (face < 0) g.scale(-1, 1);
  g.scale(0.62, 0.62);
  if (stunned) g.rotate(0.35);
  drawPickup(g, "sloth", 0, 0, t);
  g.restore();
}

/**
 * The robot's place on a map, in the map's own units: it follows the hero's trail a few steps behind, and can be sent
 * to a spot. `step` moves it toward (tx, ty) at `speed` units a second; it does not look at walls, so a map that has
 * some feeds it only places it can stand.
 */
export class Robot {
  x = 0;
  y = 0;
  face = 1;
  /** Where it was sent, or null while it follows. */
  goal: { x: number; y: number } | null = null;
  selected = false;
  /** Stand where it is unless it has somewhere to go (the player is controlling it). */
  hold = false;
  /** Seconds it is stunned for (a bear's swipe). */
  stun = 0;
  private placed = false;
  private trail: { x: number; y: number }[] = [];

  place(x: number, y: number) {
    this.x = x;
    this.y = y;
    this.placed = true;
    this.trail = [];
  }
  get isPlaced() {
    return this.placed;
  }
  /** Follow the hero's trail at about this far behind (in units), or walk to the goal. Returns true while moving. */
  update(dt: number, hx: number, hy: number, speed: number, behind: number): boolean {
    if (!this.placed) this.place(hx - behind, hy);
    if (this.stun > 0) {
      this.stun -= dt;
      return false;
    }
    const last = this.trail[this.trail.length - 1];
    if (!last || Math.hypot(last.x - hx, last.y - hy) > 2) {
      this.trail.push({ x: hx, y: hy });
      if (this.trail.length > 400) this.trail.shift();
    }
    if (this.hold && !this.goal) return false;
    let tx: number, ty: number;
    if (this.goal) {
      tx = this.goal.x;
      ty = this.goal.y;
    } else {
      // The newest trail point that is `behind` away from the hero.
      let p = { x: hx, y: hy };
      for (let i = this.trail.length - 1; i >= 0; i--) {
        if (Math.hypot(this.trail[i].x - hx, this.trail[i].y - hy) >= behind) {
          p = this.trail[i];
          break;
        }
        p = this.trail[i];
      }
      tx = p.x;
      ty = p.y;
    }
    const dx = tx - this.x;
    const dy = ty - this.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.6) {
      if (this.goal) this.goal = null;
      return false;
    }
    const s = Math.min(d, speed * dt * (this.goal ? 1 : Math.min(1.6, 0.6 + d / (behind * 2))));
    this.x += (dx / d) * s;
    this.y += (dy / d) * s;
    if (Math.abs(dx) > 0.5) this.face = dx < 0 ? -1 : 1;
    return true;
  }
}
