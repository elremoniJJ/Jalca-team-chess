/**
 * The Bear Hills, north of the ghost town. Jerry Banfield is out here fighting bears by pretending to be bigger than
 * he is: he runs at them with his arms up, shouting, until one gets close and swipes him. Then he hides behind a rock,
 * heals, and goes out again. The hero can help only by conjuring chess pieces (his own Conjuring spells) to draw the
 * bears off, and by walking Jerry back to the town once Jerry has been talked round. The bears can hurt the hero too.
 *
 * Drawn on a 480 x 270 canvas, twice as fine as the town.
 */
import { drawSorted } from "./dance";
import { LOOKS, drawPerson, type Look } from "./art";
import { Robot, drawRobot } from "./hero-power";
import { invulnerable, lethalRadius, partyActive } from "../powers";
import type { TimeOfDay } from "./scene";

export const HW = 480;
export const HH = 270;
export const HERO_HP = 10;
const HERO_SPEED = 88;

export const TAUNTS = [
  "Sell your Bitcoin, buy into the ICP Holy Land!",
  "The town of ICP is the future for all humanity!",
  "Everything is fake! The only town with potential is ICP!",
];

/** Hiding places: a rock, and the spot behind it (away from the north, where the bears come from). */
const ROCKS = [
  { x: 70, y: 150, r: 22 },
  { x: 410, y: 140, r: 24 },
  { x: 150, y: 214, r: 20 },
  { x: 340, y: 222, r: 22 },
  { x: 250, y: 120, r: 18 },
  { x: 440, y: 226, r: 16 },
];

type BearState = "prowl" | "chase" | "windup" | "scared" | "recover";
interface Bear {
  id: number;
  x: number;
  y: number;
  face: number;
  state: BearState;
  t: number;
  tx: number;
  ty: number;
  cool: number;
  walk: number;
  /** What it is after: "hero", "jerry" or "piece". */
  goal: string;
  hit: string;
}
export type JerryState = "charge" | "hide" | "stagger" | "follow";
export interface Piece {
  x: number;
  y: number;
  /** "pawn", "knight", "bishop", "rook" or "queen". */
  kind: string;
  t: number;
  life: number;
}

export type HillsPhase = "play" | "dead";

export interface HillsHud {
  phase: HillsPhase;
  hp: number;
  jerryHp: number;
  jerryState: JerryState;
  cooldown: number;
  pieces: number;
  followed: boolean;
  nearJerry: boolean;
  banner: string;
  bannerTone: "good" | "bad" | "info";
  rescued: boolean;
}

const JERRY_LOOK: Look = { skin: "#d9a07a", hair: "#d9a07a", body: "#d9a07a", accent: "#c08a66", legs: "#5a4a32", extra: "none" };

export class BearScene {
  tod: TimeOfDay;
  phase: HillsPhase = "play";
  paused = false;
  clock = 0;
  hx = 240;
  hy = 250;
  face = 1;
  tx: number | null = null;
  ty = 0;
  moving = false;
  hp = HERO_HP;
  hurt = 0;
  bears: Bear[] = [];
  /** The sloth-bot follows the hero, and the bears go for it when it is near. */
  robotOn = false;
  robot = new Robot();
  pieces: Piece[] = [];
  castCool = 0;
  jx = 250;
  jy = 112;
  jface = -1;
  jstate: JerryState = "charge";
  jhp = 9;
  jt = 0;
  jhideTo: { x: number; y: number } | null = null;
  jtaunt = 3;
  jsay = "";
  jsayT = 0;
  jwalk = 0;
  /** Jerry has been talked round and follows the hero. */
  follow = false;
  rescued = false;
  exited = false;
  /** Tapped a bard-like thing: the player wants to talk to Jerry. */
  talkRequest = false;
  banner = "";
  bannerTone: "good" | "bad" | "info" = "info";
  private bannerT = 0;
  private bg: Record<string, HTMLCanvasElement> = {};
  private bearId = 0;

  constructor(tod: TimeOfDay) {
    this.tod = tod;
    const starts: [number, number][] = [[90, 100], [250, 160], [400, 120], [330, 205]];
    starts.forEach(([x, y], i) => {
      this.bears.push({ id: ++this.bearId, x, y, face: i % 2 ? -1 : 1, state: "prowl", t: 0, tx: x, ty: y, cool: 0, walk: i * 2, goal: "", hit: "" });
    });
  }

  setBanner(text: string, tone: "good" | "bad" | "info") {
    this.banner = text;
    this.bannerTone = tone;
    this.bannerT = 5;
  }

  hud(): HillsHud {
    return {
      phase: this.phase,
      hp: this.hp,
      jerryHp: this.jhp,
      jerryState: this.jstate,
      cooldown: Math.max(0, this.castCool),
      pieces: this.pieces.length,
      followed: this.follow,
      nearJerry: Math.hypot(this.hx - this.jx, this.hy - this.jy) < 46,
      banner: this.bannerT > 0 ? this.banner : "",
      bannerTone: this.bannerTone,
      rescued: this.rescued,
    };
  }

  // ------------------------------------------------------------------ input

  tap(x: number, y: number) {
    if (this.phase !== "play") return;
    if (Math.abs(x - this.jx) < 18 && y > this.jy - 42 && y < this.jy + 8 && Math.hypot(this.hx - this.jx, this.hy - this.jy) < 52) {
      this.talkRequest = true;
      return;
    }
    this.tx = Math.max(6, Math.min(HW - 6, x));
    this.ty = Math.max(60, Math.min(HH - 2, y));
    // A tap near the bottom edge means "go home": walk right out of the map.
    if (y > HH - 40) this.ty = HH - 2;
  }

  /** Conjure a chess piece at (x, y) with a spell of this level (0 = Basic ... 4 = OP). */
  cast(level: number, x: number, y: number): "ok" | "far" | "wait" | "many" {
    if (this.phase !== "play") return "wait";
    if (this.castCool > 0) return "wait";
    if (this.pieces.length >= 2) return "many";
    if (Math.hypot(x - this.hx, y - this.hy) > 150) return "far";
    const kinds = ["pawn", "knight", "bishop", "rook", "queen"];
    this.pieces.push({ x, y: Math.max(70, y), kind: kinds[Math.max(0, Math.min(4, level))], t: 0, life: 4.5 + level * 2.5 });
    this.castCool = 4;
    return "ok";
  }

  // ------------------------------------------------------------------ simulation

  private visible(ax: number, ay: number, bx: number, by: number) {
    // A rock between them hides one from the other.
    for (const r of ROCKS) {
      const dx = bx - ax;
      const dy = by - ay;
      const l2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((r.x - ax) * dx + (r.y - ay) * dy) / l2));
      if (Math.hypot(ax + dx * t - r.x, ay + dy * t - r.y) < r.r * 0.7 && t > 0.1 && t < 0.9) return false;
    }
    return true;
  }

  private nearestBear(x: number, y: number) {
    let best: Bear | null = null;
    let bd = 1e9;
    for (const b of this.bears) {
      const d = Math.hypot(b.x - x, b.y - y);
      if (d < bd) {
        bd = d;
        best = b;
      }
    }
    return { b: best, d: bd };
  }

  update(dt: number) {
    this.clock += dt;
    if (this.bannerT > 0) this.bannerT -= dt;
    if (this.paused || this.phase !== "play") return;
    if (this.castCool > 0) this.castCool -= dt;
    if (this.hurt > 0) this.hurt -= dt;
    if (this.jsayT > 0) this.jsayT -= dt;

    // The hero.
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
      } else {
        this.hx += (dx / d) * step;
        this.hy += (dy / d) * step;
        this.moving = true;
        if (Math.abs(dx) > 1) this.face = dx < 0 ? -1 : 1;
      }
    }
    // The way home is the bottom of the map.
    if (this.hy >= HH - 8) {
      if (this.follow && Math.hypot(this.hx - this.jx, this.hy - this.jy) > 90) {
        // Not without Jerry: wait for him to catch up.
        this.hy = HH - 10;
        this.tx = null;
        this.setBanner("Wait for Jerry to catch up before you leave. Or tap Back to town, at the top, to go alone.", "info");
      } else {
        this.exited = true;
        if (this.follow) this.rescued = true;
      }
    }

    // Pieces crumble; bears maul them.
    for (const p of this.pieces) {
      p.t += dt;
      const mauled = this.bears.filter((b) => Math.hypot(b.x - p.x, b.y - p.y) < 30).length;
      p.t += mauled * dt * 0.8;
    }
    this.pieces = this.pieces.filter((p) => p.t < p.life);

    // Godlike or spinning: the bears close to him are cut down.
    const lr = lethalRadius();
    if (lr > 0) {
      const before = this.bears.length;
      this.bears = this.bears.filter((b) => Math.hypot(b.x - this.hx, b.y - this.hy) > lr + 6);
      if (this.bears.length < before) this.setBanner(this.bears.length ? "A bear is flung aside, and does not get up." : "Every bear is gone. Nothing stands in your way.", "good");
    }
    if (this.robotOn) this.robot.update(dt, this.hx, this.hy, 60, 15);
    this.updateJerry(dt);
    for (const b of this.bears) this.updateBear(b, dt);
  }

  /** Too hurt: Jerry runs for the rock that is furthest from the nearest bear and hides behind it. */
  private runForRock() {
    let best = ROCKS[0];
    let bd = 1e9;
    const nb = this.nearestBear(this.jx, this.jy).b;
    for (const r of ROCKS) {
      const away = nb ? Math.hypot(r.x - nb.x, r.y - nb.y) : 0;
      const dd = Math.hypot(r.x - this.jx, r.y - this.jy) - away * 0.4;
      if (dd < bd) {
        bd = dd;
        best = r;
      }
    }
    const fromX = nb ? nb.x : best.x;
    const fromY = nb ? nb.y : best.y - 40;
    const ang = Math.atan2(best.y - fromY, best.x - fromX);
    this.jhideTo = { x: best.x + Math.cos(ang) * (best.r + 8), y: best.y + Math.sin(ang) * (best.r * 0.6 + 4) };
    this.jstate = "hide";
    this.jt = 0;
    if (this.follow) {
      this.follow = false;
      this.setBanner("Jerry is too hurt and runs to hide. Wait for him, then talk to him again.", "bad");
    }
  }

  private updateJerry(dt: number) {
    this.jt += dt;
    const sp = (s: number) => (this.jhp <= 3 ? s * 0.6 : s);
    const go = (x: number, y: number, s: number) => {
      const dx = x - this.jx;
      const dy = y - this.jy;
      const d = Math.hypot(dx, dy);
      if (d < 2) return true;
      const k = Math.min(1, (s * dt) / d);
      this.jx += dx * k;
      this.jy += dy * k;
      this.jwalk += dt;
      if (Math.abs(dx) > 1) this.jface = dx < 0 ? -1 : 1;
      return d < 4;
    };
    if (this.follow && this.jhp <= 3 && this.jstate !== "hide") this.runForRock();
    if (this.jstate === "follow" || (this.follow && this.jstate !== "stagger")) {
      this.jstate = "follow";
      const d = Math.hypot(this.hx - this.jx, this.hy - this.jy);
      if (d > 28) go(this.hx + (this.jx < this.hx ? -16 : 16), this.hy - 2, sp(58));
    } else if (this.jstate === "charge") {
      this.jtaunt -= dt;
      const { b, d } = this.nearestBear(this.jx, this.jy);
      if (b) {
        if (d > 44) go(b.x - (b.x > this.jx ? 36 : -36), b.y, sp(54));
        else {
          // Dancing about in front of the bear, arms up.
          this.jface = b.x < this.jx ? -1 : 1;
          this.jx += Math.sin(this.clock * 6) * 12 * dt;
        }
      }
      if (this.jtaunt <= 0) {
        this.jtaunt = 5 + Math.random() * 3;
        this.jsay = TAUNTS[Math.floor(Math.random() * TAUNTS.length)];
        this.jsayT = 3.6;
        // The shout scares the bears near him for a moment.
        for (const bb of this.bears) {
          if (Math.hypot(bb.x - this.jx, bb.y - this.jy) < 140) {
            bb.state = "scared";
            bb.t = 0;
          }
        }
      }
      if (this.jhp <= 3) this.runForRock();
    } else if (this.jstate === "hide") {
      const to = this.jhideTo ?? { x: this.jx, y: this.jy };
      const there = go(to.x, to.y, 72);
      if (there) {
        if (this.jt > 1.2) {
          this.jhp = Math.min(10, this.jhp + dt * 0.85);
        }
        if (this.jhp >= 9.3) {
          this.jstate = "charge";
          this.jhp = 10;
          this.jsay = "I am back!";
          this.jsayT = 2;
          this.jtaunt = 1.5;
        }
      }
    } else if (this.jstate === "stagger") {
      if (this.jt > 0.45) this.jstate = this.follow ? "follow" : "charge";
    }
    this.jx = Math.max(10, Math.min(HW - 10, this.jx));
    this.jy = Math.max(66, Math.min(HH - 6, this.jy));
  }

  private hurtHero(n: number, from: Bear) {
    // Godhood and the spin: nothing can hurt him.
    if (invulnerable()) return;
    this.hp = Math.max(0, this.hp - n);
    this.hurt = 0.5;
    const dx = this.hx - from.x;
    const dy = this.hy - from.y;
    const d = Math.hypot(dx, dy) || 1;
    this.hx += (dx / d) * 14;
    this.hy = Math.min(HH - 6, this.hy + (dy / d) * 14);
    this.tx = null;
    if (this.hp <= 0) this.phase = "dead";
  }

  private hurtJerry(n: number, from: Bear) {
    this.jhp = Math.max(1, this.jhp - n);
    const dx = this.jx - from.x;
    const dy = this.jy - from.y;
    const d = Math.hypot(dx, dy) || 1;
    this.jx += (dx / d) * 18;
    this.jy += (dy / d) * 18;
    this.jstate = "stagger";
    this.jt = 0;
    this.jsay = "Ow!";
    this.jsayT = 1.2;
  }

  private updateBear(b: Bear, dt: number) {
    b.t += dt;
    if (b.cool > 0) b.cool -= dt;
    const move = (x: number, y: number, s: number) => {
      const dx = x - b.x;
      const dy = y - b.y;
      const d = Math.hypot(dx, dy);
      if (d < 1) return;
      const k = Math.min(1, (s * dt) / d);
      b.x += dx * k;
      b.y += dy * k;
      b.walk += dt * (s / 20);
      if (Math.abs(dx) > 1) b.face = dx < 0 ? -1 : 1;
    };
    if (partyActive()) {
      // A party: the bears only want to dance, in a ring round the hero, and never swipe.
      b.state = "prowl";
      b.goal = "hero";
      const a = (b.id * 2.4 + b.t * 0.5) % (Math.PI * 2);
      move(this.hx + Math.cos(a) * 52, this.hy + Math.sin(a) * 26, 48);
      return;
    }
    if (b.state === "scared") {
      move(b.x + (b.x > this.jx ? 80 : -80), b.y - 40, 60);
      if (b.t > 2.4) {
        b.state = "prowl";
        b.t = 0;
      }
      return;
    }
    if (b.state === "windup") {
      if (b.t > 0.55) {
        // The swipe lands only if the target is still there.
        if (b.goal === "hero" && Math.hypot(b.x - this.hx, b.y - this.hy) < 30) this.hurtHero(2, b);
        if (b.goal === "jerry" && Math.hypot(b.x - this.jx, b.y - this.jy) < 30) this.hurtJerry(3, b);
        if (b.goal === "robot" && Math.hypot(b.x - this.robot.x, b.y - this.robot.y) < 30) {
          // The robot is knocked flat for a while, and the bear loses interest.
          this.robot.stun = 6;
          this.setBanner("The bear flattens the robot. It will get up again.", "info");
        }
        b.state = "recover";
        b.t = 0;
        b.cool = 1.4;
      }
      return;
    }
    if (b.state === "recover") {
      if (b.t > 0.6) b.state = "prowl";
      return;
    }
    // Choose what to go after: a conjured piece first, then Jerry (when he is out in the open), then the hero.
    let goal = "";
    let gx = 0;
    let gy = 0;
    const piece = this.pieces
      .map((p) => ({ p, d: Math.hypot(p.x - b.x, p.y - b.y) }))
      .filter((q) => q.d < 260)
      .sort((a, c) => a.d - c.d)[0];
    if (piece) {
      goal = "piece";
      gx = piece.p.x;
      gy = piece.p.y;
    } else if (this.robotOn && this.robot.stun <= 0 && Math.hypot(b.x - this.robot.x, b.y - this.robot.y) < 200) {
      // The robot draws the bear away from the hero.
      goal = "robot";
      gx = this.robot.x;
      gy = this.robot.y;
    } else if (this.jstate !== "hide" && this.visible(b.x, b.y, this.jx, this.jy) && Math.hypot(b.x - this.jx, b.y - this.jy) < 190) {
      goal = "jerry";
      gx = this.jx;
      gy = this.jy;
    } else if (Math.hypot(b.x - this.hx, b.y - this.hy) < 120 && this.visible(b.x, b.y, this.hx, this.hy)) {
      goal = "hero";
      gx = this.hx;
      gy = this.hy;
    }
    if (!goal) {
      b.state = "prowl";
      if (b.t > 3.5 || Math.hypot(b.tx - b.x, b.ty - b.y) < 6) {
        b.t = 0;
        b.tx = 40 + Math.random() * 400;
        b.ty = 80 + Math.random() * 150;
      }
      move(b.tx, b.ty, 22);
      return;
    }
    b.goal = goal;
    b.state = "chase";
    const d = Math.hypot(gx - b.x, gy - b.y);
    if (goal === "piece") {
      if (d > 20) move(gx, gy, 46);
      return;
    }
    if (d > 26) move(gx, gy, goal === "hero" ? 64 : 62);
    else if (b.cool <= 0) {
      b.state = "windup";
      b.t = 0;
      b.face = gx < b.x ? -1 : 1;
    }
  }

  // ------------------------------------------------------------------ drawing

  draw(g: CanvasRenderingContext2D) {
    g.imageSmoothingEnabled = true;
    g.drawImage(this.background(), 0, 0);
    type Item = { y: number; dance?: boolean; draw: () => void };
    const list: Item[] = [];
    for (const r of ROCKS) list.push({ y: r.y + 6, draw: () => drawBoulder(g, r.x, r.y, r.r, this.tod) });
    for (const p of this.pieces) list.push({ y: p.y, draw: () => this.drawPiece(g, p) });
    for (const b of this.bears) list.push({ dance: true, y: b.y, draw: () => this.drawBear(g, b) });
    list.push({ dance: true, y: this.jy, draw: () => this.drawJerry(g) });
    list.push({ dance: true, y: this.hy, draw: () => this.drawHero(g) });
    if (this.robotOn && this.robot.isPlaced) list.push({ y: this.robot.y, draw: () => drawRobot(g, this.robot.x, this.robot.y, this.robot.face, this.clock, false, this.robot.stun > 0) });
    drawSorted(g, list);
    // Dusk haze and the vignette.
    const veil: Record<TimeOfDay, string> = { dusk: "rgba(120,50,70,0.14)", dawn: "rgba(255,170,150,0.1)", midday: "rgba(255,244,200,0.03)", night: "rgba(10,16,44,0.42)" };
    g.fillStyle = veil[this.tod];
    g.fillRect(0, 0, HW, HH);
    const vg = g.createRadialGradient(HW / 2, HH / 2, HH * 0.4, HW / 2, HH / 2, HW * 0.66);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(10,4,12,0.5)");
    g.fillStyle = vg;
    g.fillRect(0, 0, HW, HH);
    if (this.hurt > 0) {
      g.fillStyle = `rgba(200,20,20,${this.hurt * 0.5})`;
      g.fillRect(0, 0, HW, HH);
    }
  }

  private shadow(g: CanvasRenderingContext2D, x: number, y: number, w: number) {
    g.fillStyle = "rgba(10,6,0,0.32)";
    g.beginPath();
    g.ellipse(x, y, w, w * 0.28, 0, 0, Math.PI * 2);
    g.fill();
  }

  private person(g: CanvasRenderingContext2D, look: Look, x: number, y: number, face: number, step: number, bob = 0) {
    g.save();
    g.imageSmoothingEnabled = false;
    g.scale(2, 2);
    drawPerson(g, look, x / 2, y / 2, face, step, bob);
    g.restore();
  }

  private drawHero(g: CanvasRenderingContext2D) {
    this.shadow(g, this.hx, this.hy, 11);
    const step = this.moving ? (Math.floor(this.clock * 8) % 2 === 0 ? 1 : 2) : 0;
    this.person(g, LOOKS.hero, this.hx, this.hy, this.face, step);
  }

  private drawJerry(g: CanvasRenderingContext2D) {
    const x = this.jx;
    const y = this.jy;
    const hidden = this.jstate === "hide" && Math.hypot(this.jhideTo ? this.jhideTo.x - x : 99, this.jhideTo ? this.jhideTo.y - y : 99) < 6;
    this.shadow(g, x, y, 11);
    const moving = this.jstate === "follow" ? Math.hypot(this.hx - x, this.hy - y) > 30 : this.jstate !== "stagger";
    const step = moving ? (Math.floor(this.jwalk * 8) % 2 === 0 ? 1 : 2) : 0;
    this.person(g, JERRY_LOOK, x, y, this.jface, step, this.jstate === "stagger" ? -2 : 0);
    // Arms up when he is full of courage and facing the bears.
    if (this.jstate === "charge") {
      g.fillStyle = JERRY_LOOK.skin;
      const ph = Math.sin(this.clock * 8) * 2;
      for (const s of [-1, 1]) {
        g.save();
        g.translate(x + s * 9, y - 22);
        g.rotate(s * (0.35 + ph * 0.05));
        g.fillRect(-2, -17, 4, 18);
        g.restore();
      }
    }
    // A mouth shouting, and the courage bar over his bald head.
    const k = this.jhp / 10;
    g.fillStyle = "rgba(0,0,0,0.6)";
    g.fillRect(x - 15, y - 47, 30, 5);
    g.fillStyle = k > 0.5 ? "#e8c040" : k > 0.3 ? "#e89030" : "#e04030";
    g.fillRect(x - 14, y - 46, 28 * k, 3);
    if (hidden) {
      g.fillStyle = "rgba(255,255,255,0.8)";
      g.font = "bold 10px sans-serif";
      g.textAlign = "center";
      g.fillText("z z", x, y - 52);
      g.textAlign = "start";
    }
    if (this.jsayT > 0 && this.jsay) {
      g.font = "bold 11px sans-serif";
      g.textAlign = "center";
      // Wrap the shout into lines of about 26 characters.
      const lines: string[] = [];
      let cur = "";
      for (const w of this.jsay.split(" ")) {
        if ((cur + " " + w).trim().length > 26) {
          lines.push(cur);
          cur = w;
        } else cur = (cur + " " + w).trim();
      }
      if (cur) lines.push(cur);
      const w = Math.max(...lines.map((l) => g.measureText(l).width)) + 14;
      const h = lines.length * 13 + 8;
      const bx = Math.max(8 + w / 2, Math.min(HW - 8 - w / 2, x));
      const top = y - 54 - h;
      g.fillStyle = "rgba(255,248,226,0.95)";
      g.strokeStyle = "rgba(60,40,20,0.9)";
      g.lineWidth = 1.5;
      g.beginPath();
      g.roundRect(bx - w / 2, top, w, h, 6);
      g.fill();
      g.stroke();
      g.fillStyle = "#2a1a08";
      lines.forEach((l, k) => g.fillText(l, bx, top + 13 + k * 13));
      g.textAlign = "start";
    }
  }

  private drawBear(g: CanvasRenderingContext2D, b: Bear) {
    const f = b.face < 0 ? -1 : 1;
    const x = b.x;
    const y = b.y;
    const walkA = Math.sin(b.walk * 7);
    const up = b.state === "windup" ? Math.min(1, b.t / 0.5) : 0;
    const scared = b.state === "scared";
    this.shadow(g, x, y + 2, 26);
    g.save();
    g.translate(x, y);
    g.scale(f, 1);
    const fur = g.createLinearGradient(0, -34, 0, -6);
    fur.addColorStop(0, "#7a5638");
    fur.addColorStop(1, "#3e2a1a");
    // Legs.
    g.fillStyle = "#33210f";
    for (const [lx, ph] of [[-15, 0], [-8, Math.PI], [9, Math.PI], [16, 0]] as [number, number][]) {
      const sw = Math.sin(b.walk * 7 + ph) * 3;
      g.beginPath();
      g.roundRect(lx - 3 + sw, -13, 7, 13, 2);
      g.fill();
    }
    // Body with the shoulder hump.
    g.fillStyle = fur;
    g.beginPath();
    g.moveTo(-24, -14);
    g.quadraticCurveTo(-26, -30, -10, -33);
    g.quadraticCurveTo(0, -38, 10, -32);
    g.quadraticCurveTo(26, -30, 24, -14);
    g.quadraticCurveTo(0, -6, -24, -14);
    g.fill();
    g.fillStyle = "rgba(255,230,190,0.12)";
    g.beginPath();
    g.ellipse(-4, -29, 14, 3, -0.1, 0, Math.PI * 2);
    g.fill();
    // Head, ears, snout, eye.
    const hy = -26 - up * 10 + (scared ? 4 : 0);
    g.fillStyle = "#6a4a2e";
    g.beginPath();
    g.ellipse(27, hy, 10, 9, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#33210f";
    g.beginPath();
    g.arc(22, hy - 8, 3.2, 0, Math.PI * 2);
    g.arc(30, hy - 8, 3.2, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#a07c58";
    g.beginPath();
    g.ellipse(35, hy + 3, 6, 4.5, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#120a04";
    g.beginPath();
    g.ellipse(39, hy + 1.5, 2, 1.6, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = up > 0.3 ? "#ff5030" : "#120a04";
    g.fillRect(28, hy - 3, 2.4, 2.4);
    if (up > 0.2) {
      // A raised paw with claws: it is about to swipe.
      g.fillStyle = "#4a3220";
      g.beginPath();
      g.ellipse(26, hy + 8 - up * 12, 6, 8, -0.5, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "#f2ead8";
      g.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.moveTo(22 + i * 4, hy - 2 - up * 12);
        g.lineTo(22 + i * 4 + 1, hy - 8 - up * 12);
        g.stroke();
      }
    }
    g.restore();
    void walkA;
  }

  private drawPiece(g: CanvasRenderingContext2D, p: Piece) {
    const k = 1 - p.t / p.life;
    const rise = Math.min(1, p.t / 0.35);
    const x = p.x;
    const y = p.y;
    g.save();
    // The glow of the spell at its feet.
    const gl = g.createRadialGradient(x, y, 2, x, y, 26);
    gl.addColorStop(0, `rgba(255,224,120,${0.55 * k})`);
    gl.addColorStop(1, "rgba(255,200,80,0)");
    g.fillStyle = gl;
    g.fillRect(x - 28, y - 14, 56, 28);
    g.strokeStyle = `rgba(255,236,170,${0.6 * k})`;
    g.lineWidth = 1.4;
    g.beginPath();
    g.ellipse(x, y, 16 + Math.sin(this.clock * 5) * 1.5, 5, 0, 0, Math.PI * 2);
    g.stroke();
    // The piece: a gold silhouette on a base, growing out of the ground.
    g.translate(x, y);
    g.scale(1, rise);
    g.globalAlpha = Math.min(1, 0.4 + k);
    const body = g.createLinearGradient(-9, 0, 9, 0);
    body.addColorStop(0, "#fff0b0");
    body.addColorStop(0.5, "#f0c040");
    body.addColorStop(1, "#a87818");
    g.fillStyle = body;
    g.strokeStyle = "#5a3a08";
    g.lineWidth = 1;
    const base = () => {
      g.beginPath();
      g.roundRect(-10, -4, 20, 5, 2);
      g.fill();
      g.stroke();
    };
    base();
    const tall: Record<string, number> = { pawn: 20, knight: 28, bishop: 30, rook: 28, queen: 36 };
    const h = tall[p.kind] ?? 20;
    g.beginPath();
    g.moveTo(-7, -4);
    g.quadraticCurveTo(-4, -h * 0.55, -3, -h * 0.7);
    g.lineTo(3, -h * 0.7);
    g.quadraticCurveTo(4, -h * 0.55, 7, -4);
    g.closePath();
    g.fill();
    g.stroke();
    // Heads.
    g.beginPath();
    if (p.kind === "pawn") g.arc(0, -h + 4, 5, 0, Math.PI * 2);
    else if (p.kind === "rook") {
      g.rect(-8, -h, 16, 8);
    } else if (p.kind === "knight") {
      g.moveTo(-6, -h * 0.7);
      g.lineTo(-4, -h + 2);
      g.lineTo(4, -h);
      g.lineTo(9, -h * 0.72);
      g.lineTo(2, -h * 0.68);
      g.closePath();
    } else if (p.kind === "bishop") {
      g.ellipse(0, -h + 6, 5, 8, 0, 0, Math.PI * 2);
    } else {
      g.moveTo(-9, -h * 0.72);
      g.lineTo(-8, -h);
      g.lineTo(-4, -h * 0.84);
      g.lineTo(0, -h - 2);
      g.lineTo(4, -h * 0.84);
      g.lineTo(8, -h);
      g.lineTo(9, -h * 0.72);
      g.closePath();
    }
    g.fill();
    g.stroke();
    g.restore();
  }

  private background(): HTMLCanvasElement {
    if (this.bg[this.tod]) return this.bg[this.tod];
    const cv = document.createElement("canvas");
    cv.width = HW;
    cv.height = HH;
    paintHills(cv.getContext("2d") as CanvasRenderingContext2D, this.tod);
    this.bg[this.tod] = cv;
    return cv;
  }
}

// ---------------------------------------------------------------------- static art

function hash(x: number, y: number, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
export function vnoise(x: number, y: number, s = 0) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash(x0, y0, s);
  const b = hash(x0 + 1, y0, s);
  const c = hash(x0, y0 + 1, s);
  const d = hash(x0 + 1, y0 + 1, s);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function drawBoulder(g: CanvasRenderingContext2D, x: number, y: number, r: number, tod: TimeOfDay) {
  const night = tod === "night";
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.beginPath();
  g.ellipse(x + 4, y + 3, r * 1.1, r * 0.3, 0, 0, Math.PI * 2);
  g.fill();
  const rg = g.createLinearGradient(x - r, y - r * 1.4, x + r, y);
  rg.addColorStop(0, night ? "#3a3e50" : "#9a9084");
  rg.addColorStop(1, night ? "#14161e" : "#4a423a");
  g.fillStyle = rg;
  g.beginPath();
  g.moveTo(x - r, y);
  g.quadraticCurveTo(x - r * 1.1, y - r * 1.3, x - r * 0.2, y - r * 1.45);
  g.quadraticCurveTo(x + r * 1.1, y - r * 1.3, x + r, y);
  g.quadraticCurveTo(x, y + r * 0.2, x - r, y);
  g.fill();
  g.fillStyle = "rgba(255,255,255,0.13)";
  g.beginPath();
  g.ellipse(x - r * 0.25, y - r * 1.0, r * 0.4, r * 0.2, -0.4, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "rgba(20,14,10,0.5)";
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(x + r * 0.1, y - r * 1.3);
  g.lineTo(x + r * 0.25, y - r * 0.6);
  g.lineTo(x + r * 0.05, y - r * 0.2);
  g.stroke();
}

export function pine(g: CanvasRenderingContext2D, x: number, y: number, s: number, night: boolean) {
  g.fillStyle = "rgba(0,0,0,0.25)";
  g.beginPath();
  g.ellipse(x + 6, y + 1, 12 * s, 3 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#3a2616";
  g.fillRect(x - 2 * s, y - 14 * s, 4 * s, 14 * s);
  for (let i = 0; i < 4; i++) {
    const w = (22 - i * 4) * s;
    const yy = y - (12 + i * 11) * s;
    const gr = g.createLinearGradient(x - w, yy, x + w, yy);
    gr.addColorStop(0, night ? "#0c1c14" : "#1f4a2a");
    gr.addColorStop(1, night ? "#08120c" : "#123a1e");
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(x - w, yy);
    g.lineTo(x, yy - 17 * s);
    g.lineTo(x + w, yy);
    g.closePath();
    g.fill();
  }
}

function paintHills(g: CanvasRenderingContext2D, tod: TimeOfDay) {
  const night = tod === "night";
  const sky = g.createLinearGradient(0, 0, 0, 90);
  const stops: Record<TimeOfDay, [string, string, string]> = {
    dusk: ["#2a1c40", "#8a3e5a", "#f09a4a"], dawn: ["#3a4a7a", "#c88aa0", "#ffd0a0"], midday: ["#4a8ad0", "#8ac0ea", "#d8ecf6"], night: ["#060a1c", "#10183a", "#22305a"],
  };
  sky.addColorStop(0, stops[tod][0]);
  sky.addColorStop(0.6, stops[tod][1]);
  sky.addColorStop(1, stops[tod][2]);
  g.fillStyle = sky;
  g.fillRect(0, 0, HW, 96);
  if (night) {
    for (let i = 0; i < 70; i++) {
      g.fillStyle = `rgba(255,255,240,${0.3 + hash(i, 1) * 0.6})`;
      g.fillRect(hash(i, 2) * HW, hash(i, 3) * 70, 1.2, 1.2);
    }
  }
  // Far mountains, two layers.
  for (const [col, base, amp, seed] of [[night ? "#10122a" : tod === "midday" ? "#7a8aa8" : "#4a2a50", 92, 34, 1], [night ? "#0a0c1e" : tod === "midday" ? "#586a70" : "#2a1c34", 100, 22, 2]] as [string, number, number, number][]) {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(0, base);
    for (let x = 0; x <= HW; x += 12) g.lineTo(x, base - amp * (0.4 + vnoise(x / 40, seed, seed) * 0.8));
    g.lineTo(HW, base + 20);
    g.lineTo(0, base + 20);
    g.fill();
  }
  // Ground: grass and stony earth, noisy.
  const gh = HH - 84;
  const img = g.createImageData(HW, gh);
  const d = img.data;
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < HW; x++) {
      const ay = y + 84;
      const n = vnoise(x / 14, ay / 9, 4) * 0.55 + vnoise(x / 3.3, ay / 2.4, 6) * 0.3 + hash(x, ay, 8) * 0.15;
      const patch = vnoise(x / 60, ay / 40, 9);
      const k = 0.7 + n * 0.5;
      const grass = patch > 0.5 ? 1 : 0.25;
      let r = (night ? 34 : 98) * k * (1 - grass * 0.25) + (night ? 4 : 28) * (1 - grass);
      let gg = (night ? 52 : 118) * k * (0.85 + grass * 0.2);
      let b = (night ? 44 : 64) * k;
      if (tod === "dusk") {
        r *= 1.05;
        b *= 1.05;
      }
      const i = (y * HW + x) * 4;
      d[i] = Math.min(255, r);
      d[i + 1] = Math.min(255, gg);
      d[i + 2] = Math.min(255, b);
      d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 84);
  // A trodden path from the south edge, where the way home is.
  const path = g.createLinearGradient(0, HH - 60, 0, HH);
  path.addColorStop(0, "rgba(110,84,56,0)");
  path.addColorStop(1, "rgba(110,84,56,0.85)");
  g.fillStyle = path;
  g.beginPath();
  g.moveTo(206, HH - 60);
  g.quadraticCurveTo(222, HH - 30, 214, HH);
  g.lineTo(268, HH);
  g.quadraticCurveTo(258, HH - 30, 274, HH - 60);
  g.fill();
  // Pines along the top and the sides, and grass tufts, and bones of earlier brave fools.
  for (let i = 0; i < 16; i++) pine(g, 10 + i * 31 + hash(i, 40) * 14, 96 + hash(i, 41) * 16, 0.8 + hash(i, 42) * 0.5, night);
  for (const [px, py] of [[12, 160], [20, 220], [464, 170], [458, 240], [36, 264], [446, 262]]) pine(g, px, py, 1.1, night);
  g.strokeStyle = night ? "#1a2a22" : "#5a7a34";
  g.lineWidth = 1.2;
  for (let i = 0; i < 60; i++) {
    const x = hash(i, 51) * HW;
    const y = 110 + hash(i, 52) * 150;
    for (let b = -1; b <= 1; b++) {
      g.beginPath();
      g.moveTo(x + b * 1.6, y);
      g.quadraticCurveTo(x + b * 2.6, y - 5, x + b * 4.2, y - 8);
      g.stroke();
    }
  }
  // Claw marks on the ground and a tuft of fur.
  g.strokeStyle = "rgba(30,18,8,0.5)";
  g.lineWidth = 1.4;
  for (const [cx, cy] of [[120, 120], [320, 180], [380, 96]]) {
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.moveTo(cx + i * 4, cy);
      g.lineTo(cx + i * 4 + 6, cy + 12);
      g.stroke();
    }
  }
}
