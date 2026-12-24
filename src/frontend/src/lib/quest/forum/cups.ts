/**
 * Tmin's cups and ball: three cups on a table, drawn as pixel art on a small canvas. Tmin shows the
 * ball under one cup, covers it, shuffles the cups, then stops and asks the player to pick one.
 * Tmin cheats: during the shuffle the ball is flicked to another cup (a quick flash a sharp eye can
 * catch), so it is never under the cup it started under, the obvious one. Then comes a win or a lose
 * animation.
 */
import { LOOKS, drawPerson } from "./art";

export const CUPS_W = 128;
export const CUPS_H = 80;
const SLOT_X = [32, 64, 96];
const CUP_BASE = 62; // y of the bottom of a cup resting on the table
const CUP_H = 17;
const LIFT = 15;

export type CupsPhase = "show" | "cover" | "shuffle" | "pick" | "reveal" | "win" | "lose";

interface Swap {
  /** The cups swapped, and the slots they swap between. */
  a: number;
  b: number;
  sa: number;
  sb: number;
  /** The ball is flicked from cup `a` to cup `b` as they cross. */
  flick: boolean;
  dur: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  c: string;
  life: number;
}

const pick = (n: number, rnd: () => number) => Math.min(n - 1, Math.floor(rnd() * n));

export class CupsGame {
  phase: CupsPhase = "show";
  /** Seconds in the current phase. */
  t = 0;
  /** The cup the ball is shown under, the obvious one. */
  readonly start: number;
  /** The cup the ball really ends under (never `start`). */
  readonly holder: number;
  /** The cup the player picked, or -1. */
  picked = -1;
  won = false;
  /** True once the win or lose animation has played out. */
  done = false;
  readonly plan: Swap[] = [];
  /** Slot (0 to 2) each cup stands in at the start. */
  private slotAtStart = [0, 1, 2];
  private sparks: Spark[] = [];
  private clock = 0;

  constructor(rnd: () => number = Math.random) {
    this.start = pick(3, rnd);
    let holder = this.start;
    const slot = [0, 1, 2];
    const n = 9;
    // One or two flicks, never back to the starting cup.
    const first = 2 + pick(3, rnd);
    const flicks = new Set<number>([first]);
    if (rnd() < 0.6) flicks.add(first + 2 + pick(2, rnd));
    for (let i = 0; i < n; i++) {
      let a: number;
      let b: number;
      let flick = false;
      if (flicks.has(i)) {
        a = holder;
        const options = [0, 1, 2].filter((c) => c !== holder && c !== this.start);
        b = options[pick(options.length, rnd)];
        flick = true;
        holder = b;
      } else {
        a = pick(3, rnd);
        b = (a + 1 + pick(2, rnd)) % 3;
      }
      this.plan.push({ a, b, sa: slot[a], sb: slot[b], flick, dur: Math.max(0.3, 0.56 - 0.03 * i) });
      [slot[a], slot[b]] = [slot[b], slot[a]];
    }
    this.holder = holder;
  }

  /** The cups' slots at the end of the shuffle, which is where they stay for the pick. */
  private slotsAfter(count: number): number[] {
    const slot = [...this.slotAtStart];
    for (let i = 0; i < count; i++) {
      const s = this.plan[i];
      [slot[s.a], slot[s.b]] = [slot[s.b], slot[s.a]];
    }
    return slot;
  }

  private shuffleTotal(): number {
    return this.plan.reduce((n, s) => n + s.dur, 0);
  }

  /** The slot a cup stands in when the shuffle is over (for hit tests). */
  slotOfCup(cup: number): number {
    return this.slotsAfter(this.plan.length)[cup];
  }

  /** The cup in a slot when the shuffle is over. */
  cupInSlot(slot: number): number {
    return this.slotsAfter(this.plan.length).indexOf(slot);
  }

  /** Pick a cup (only while the game waits for it). */
  pickCup(cup: number) {
    if (this.phase !== "pick") return;
    this.picked = cup;
    this.won = cup === this.holder;
    this.phase = "reveal";
    this.t = 0;
  }

  private go(p: CupsPhase) {
    this.phase = p;
    this.t = 0;
  }

  update(dt: number) {
    this.clock += dt;
    this.t += dt;
    switch (this.phase) {
      case "show":
        if (this.t > 1.5) this.go("cover");
        break;
      case "cover":
        if (this.t > 0.55) this.go("shuffle");
        break;
      case "shuffle":
        if (this.t > this.shuffleTotal()) this.go("pick");
        break;
      case "reveal":
        if (this.t > (this.won ? 0.7 : 1.5)) {
          this.go(this.won ? "win" : "lose");
          this.burst();
        }
        break;
      case "win":
      case "lose":
        if (this.t > 2.2) this.done = true;
        break;
      default:
    }
    for (const s of this.sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 40 * dt;
      s.life -= dt;
    }
    this.sparks = this.sparks.filter((s) => s.life > 0);
  }

  private burst() {
    const x = SLOT_X[this.slotOfCup(this.holder)];
    const colours = this.won ? ["#ffd84a", "#ff6a3d", "#7be0ff", "#fff3c0", "#9cff7a"] : ["#6b6b7a", "#4a4a58"];
    const n = this.won ? 36 : 10;
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = 14 + Math.random() * 30;
      this.sparks.push({ x, y: CUP_BASE - 6, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 22, c: colours[i % colours.length], life: 1 + Math.random() * 0.8 });
    }
  }

  /** The animated position of a cup: its x, and how far it is lifted (0 on the table). */
  private cupPose(cup: number): { x: number; lift: number; z: number } {
    let slot = this.slotAtStart[cup];
    let x = SLOT_X[slot];
    let lift = 0;
    let z = 0;
    if (this.phase === "show") {
      if (cup === this.start) lift = this.t < 0.3 ? this.t / 0.3 : 1;
    } else if (this.phase === "cover") {
      if (cup === this.start) lift = Math.max(0, 1 - this.t / 0.4);
    } else if (this.phase === "shuffle") {
      let rem = this.t;
      const slots = [...this.slotAtStart];
      for (const s of this.plan) {
        if (rem >= s.dur) {
          [slots[s.a], slots[s.b]] = [slots[s.b], slots[s.a]];
          rem -= s.dur;
          continue;
        }
        const k = rem / s.dur;
        const ease = k * k * (3 - 2 * k);
        const from = SLOT_X[slots[cup]];
        if (cup === s.a) {
          x = from + (SLOT_X[slots[s.b]] - from) * ease;
          lift = -Math.sin(Math.PI * k) * 0.45; // in front, lower
          z = 1;
        } else if (cup === s.b) {
          x = from + (SLOT_X[slots[s.a]] - from) * ease;
          lift = Math.sin(Math.PI * k) * 0.55; // behind, higher
        } else x = from;
        slot = slots[cup];
        return { x, lift, z };
      }
      x = SLOT_X[slots[cup]];
    } else {
      x = SLOT_X[this.slotOfCup(cup)];
      if (this.phase === "pick") lift = 0.06 * Math.sin(this.clock * 4 + cup * 2);
      if (this.phase === "reveal" || this.phase === "win" || this.phase === "lose") {
        if (cup === this.picked) lift = Math.min(1, this.t / 0.35);
        else if (!this.won && cup === this.holder) lift = Math.max(0, Math.min(1, (this.t - 0.7) / 0.35));
      }
    }
    return { x, lift, z };
  }

  /** Where the flicked ball is drawn during a swap, or null. */
  private flickBall(): { x: number; y: number } | null {
    if (this.phase !== "shuffle") return null;
    let rem = this.t;
    const slots = [...this.slotAtStart];
    for (const s of this.plan) {
      if (rem >= s.dur) {
        [slots[s.a], slots[s.b]] = [slots[s.b], slots[s.a]];
        rem -= s.dur;
        continue;
      }
      if (!s.flick) return null;
      const k = rem / s.dur;
      if (k < 0.42 || k > 0.6) return null;
      const m = (k - 0.42) / 0.18;
      // The cups cross at the middle of the swap; the ball hops from one to the other.
      const xa = SLOT_X[slots[s.a]] + (SLOT_X[slots[s.b]] - SLOT_X[slots[s.a]]) * (k * k * (3 - 2 * k));
      const xb = SLOT_X[slots[s.b]] + (SLOT_X[slots[s.a]] - SLOT_X[slots[s.b]]) * (k * k * (3 - 2 * k));
      return { x: xa + (xb - xa) * m, y: CUP_BASE - 4 - Math.sin(Math.PI * m) * 9 };
    }
    return null;
  }

  draw(g: CanvasRenderingContext2D) {
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, CUPS_W, CUPS_H);
    // The wall and the table.
    g.fillStyle = "#1d1a2b";
    g.fillRect(0, 0, CUPS_W, CUPS_H);
    g.fillStyle = "#2a2540";
    for (let y = 0; y < 44; y += 8) g.fillRect(0, y, CUPS_W, 1);
    g.fillStyle = "#5a3a22";
    g.fillRect(0, 54, CUPS_W, 26);
    g.fillStyle = "#6e4a2c";
    g.fillRect(0, 54, CUPS_W, 2);
    g.fillStyle = "#4a2f1b";
    for (let y = 60; y < CUPS_H; y += 6) g.fillRect(0, y, CUPS_W, 1);
    // A red cloth under the cups.
    g.fillStyle = "#7a1f2b";
    g.fillRect(16, 58, 96, 16);
    g.fillStyle = "#9b2f3d";
    g.fillRect(16, 58, 96, 1);

    // Tmin behind the table.
    const look = LOOKS.tmin;
    let tx = 64;
    let ty = 47;
    if (this.phase === "lose") tx += Math.round(Math.sin(this.t * 22)); // shaking with laughter
    if (this.phase === "win") ty -= this.t % 0.7 < 0.2 ? 2 : 0; // tipping his hat
    if (look) {
      g.save();
      g.translate(tx - 10, ty - 28);
      g.scale(2, 2);
      drawPerson(g, look, 5, 14, 1, 0, 0);
      g.restore();
    }

    const poses = [0, 1, 2].map((c) => ({ c, ...this.cupPose(c) }));
    // The ball: under its cup during the show, and while the cups are lifted at the end.
    const ballCup = this.phase === "show" || this.phase === "cover" ? this.start : this.holder;
    const ballPose = poses[ballCup];
    const showBall = this.phase === "show" || (this.phase === "cover" && this.t < 0.3) || ((this.phase === "reveal" || this.phase === "win" || this.phase === "lose") && ballPose.lift > 0.3);
    // Shadows first, then the ball, then the cups (those in front drawn last).
    for (const p of poses) {
      g.fillStyle = "rgba(0,0,0,0.35)";
      g.fillRect(Math.round(p.x - 8), CUP_BASE + 1, 16, 2);
    }
    if (showBall) this.drawBall(g, Math.round(ballPose.x), CUP_BASE - 3);
    for (const p of [...poses].sort((a, b) => a.z - b.z)) this.drawCup(g, Math.round(p.x), CUP_BASE - Math.round(p.lift * LIFT));
    const f = this.flickBall();
    if (f) {
      this.drawBall(g, Math.round(f.x), Math.round(f.y));
      g.fillStyle = "rgba(255,255,255,0.6)";
      g.fillRect(Math.round(f.x) - 3, Math.round(f.y), 1, 1);
    }

    // Confetti or dust.
    for (const s of this.sparks) {
      g.fillStyle = s.c;
      g.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
    }
    // Words, in big blocky letters.
    if (this.phase === "win") this.text(g, "WELL I'LL BE!", 64, 6, "#ffd84a");
    if (this.phase === "lose") this.text(g, "HA HA HA!", 64, 6, "#ff6a6a");
    if (this.phase === "show") this.text(g, "WATCH THE BALL", 64, 6, "#e8e3ff");
    if (this.phase === "pick") this.text(g, "WHERE IS IT?", 64, 6, "#e8e3ff");
  }

  private text(g: CanvasRenderingContext2D, s: string, x: number, y: number, c: string) {
    g.font = "bold 8px monospace";
    g.textAlign = "center";
    g.textBaseline = "top";
    g.fillStyle = "#000";
    g.fillText(s, x + 1, y + 1);
    g.fillStyle = c;
    g.fillText(s, x, y);
  }

  private drawBall(g: CanvasRenderingContext2D, x: number, y: number) {
    g.fillStyle = "#7a1010";
    g.fillRect(x - 3, y - 1, 6, 4);
    g.fillRect(x - 2, y - 2, 4, 6);
    g.fillStyle = "#e8352a";
    g.fillRect(x - 2, y - 1, 4, 4);
    g.fillStyle = "#ffb0a0";
    g.fillRect(x - 1, y - 1, 1, 1);
  }

  /** A cup, mouth down, 16 wide and 17 high, standing with its lip at `base`. */
  private drawCup(g: CanvasRenderingContext2D, x: number, base: number) {
    for (let r = 0; r < CUP_H; r++) {
      const hw = 5 + Math.floor((r * 3) / CUP_H) + (r >= CUP_H - 3 ? 1 : 0);
      const y = base - CUP_H + r;
      g.fillStyle = r >= CUP_H - 3 ? "#e0b341" : "#b5322a";
      g.fillRect(x - hw, y, hw * 2, 1);
      if (r < CUP_H - 3) {
        g.fillStyle = "#d9573c";
        g.fillRect(x - hw + 1, y, 2, 1);
        g.fillStyle = "#7e1d19";
        g.fillRect(x + hw - 2, y, 2, 1);
      }
    }
    g.fillStyle = "#7e1d19";
    g.fillRect(x - 5, base - CUP_H, 10, 1);
    g.fillStyle = "#f0d37a";
    g.fillRect(x - 6, base - 3, 3, 1);
  }
}
