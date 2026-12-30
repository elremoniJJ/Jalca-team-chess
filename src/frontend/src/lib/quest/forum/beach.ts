/**
 * The beach east of the ghost town. At dusk, boats of bards row in and the bards walk towards the town, singing
 * against it. The hero walks up to a bard, reads what he sings, and either clubs him (an exaggeration) or hears him
 * out (the truth). The picture is drawn on a 480 x 270 canvas, twice as fine as the town.
 */
import { drawSorted } from "./dance";
import { LOOKS, drawPerson, type Look } from "./art";
import { BARD_GRUMBLES, FUDS, SLIP_LIMIT, boatsCome, wavesFor, type Fud, type Wave } from "./fud";
import { drawItem } from "../inventory-art";
import { Robot, drawRobot } from "./hero-power";
import { drawPal } from "./companions";
import type { ItemId } from "../inventory";
import type { TimeOfDay } from "./scene";

export const BW = 480;
export const BH = 270;
/** The edge of the sea and the line of the foam: y of the waterline at x. */
export const shoreY = (x: number) => 156 + 3 * Math.sin(x * 0.021) + 2 * Math.sin(x * 0.057 + 1);
/** Where the path to the town leaves the beach (west edge), and how far down the sand it runs. */
export const PATH_Y = 214;

export type BeachPhase = "calm" | "intro" | "play" | "verdict";
type BardState = "land" | "walk" | "listen" | "stunned" | "flee" | "home" | "dead" | "slipped" | "boarded";

interface Bard {
  id: number;
  x: number;
  y: number;
  face: number;
  state: BardState;
  t: number;
  speed: number;
  boat: number;
  fud: Fud;
  look: Look;
  heard: boolean;
  /** Spoken aloud for a moment (a groan, or thanks). */
  say: string;
  sayT: number;
  lute: number;
  /** Seconds before he steps out of the boat. */
  wait: number;
  started: boolean;
}
interface Boat {
  id: number;
  x: number;
  y: number;
  landX: number;
  /** "in": rowing to the shore, "beached": waiting, "out": rowing away. */
  state: "in" | "beached" | "out";
  t: number;
  crew: number;
  seed: number;
}

const BARD_COLORS: Look[] = [
  { skin: "#e0b898", hair: "#5a3a22", body: "#8a3a3a", accent: "#4a1a1a", legs: "#2a2a30", extra: "beret" },
  { skin: "#d9b08a", hair: "#222", body: "#3a5a8a", accent: "#1a2a4a", legs: "#2a2a30", extra: "cap" },
  { skin: "#cfae94", hair: "#7a6a3a", body: "#6a3a7a", accent: "#2a1a3a", legs: "#2a2a30", extra: "straw" },
  { skin: "#e0b898", hair: "#a04a2a", body: "#3a7a5a", accent: "#1a3a2a", legs: "#2a2a30", extra: "beret" },
  { skin: "#d4a07a", hair: "#2a2018", body: "#8a6a2a", accent: "#3a2a0a", legs: "#2a2a30", extra: "cap" },
];

export interface BeachHud {
  phase: BeachPhase;
  wave: number;
  waves: number;
  onBeach: number;
  slipped: number;
  fuss: boolean;
  mistakes: number;
  kills: number;
  clubbed: number;
  heardOut: number;
  card: { id: number; line: string; truth: boolean; fud: Fud } | null;
  banner: string;
  bannerTone: "good" | "bad" | "info";
  success: boolean;
}

export class BeachScene {
  tod: TimeOfDay;
  phase: BeachPhase;
  paused = false;
  held: ItemId | null = null;
  /** Clock of the dusk, in seconds (runs while playing). */
  t = 0;
  clock = 0;
  hx = 92;
  hy = 228;
  face = 1;
  tx: number | null = null;
  ty = 0;
  moving = false;
  swing = 0;
  swingAt = 1;
  /** The hero walked off the west edge. */
  exited = false;
  abandoned = false;
  bards: Bard[] = [];
  boats: Boat[] = [];
  private waves: Wave[];
  private nextWave = 0;
  private queue: { at: number; boats: number; crew: number }[] = [];
  private bardId = 0;
  private boatId = 0;
  private target: number | null = null;
  cardBard: number | null = null;
  slipped = 0;
  mistakes = 0;
  kills = 0;
  clubbed = 0;
  heardOut = 0;
  fuss = false;
  banner = "";
  bannerTone: "good" | "bad" | "info" = "info";
  private bannerT = 0;
  success = false;
  private spawned = 0;
  private bg: Record<string, HTMLCanvasElement> = {};
  private fudBag: Fud[] = [];

  constructor(tod: TimeOfDay, duskNo: number) {
    this.tod = tod;
    this.phase = boatsCome(tod) ? "intro" : "calm";
    this.waves = wavesFor(duskNo);
  }

  get totalWaves() {
    return this.waves.length;
  }
  get waveNo() {
    return Math.min(this.nextWave, this.waves.length);
  }

  /** Dusk has come (the player turned the hours): the boats can come. */
  setTod(t: TimeOfDay) {
    this.tod = t;
    if (this.phase === "calm" && boatsCome(t)) this.phase = "intro";
    if (this.phase === "intro" && !boatsCome(t)) this.phase = "calm";
  }
  start() {
    if (this.phase === "intro") {
      this.phase = "play";
      this.say("The boats are coming in. Talk to each bard.", "info");
    }
  }

  private say(text: string, tone: "good" | "bad" | "info") {
    this.banner = text;
    this.bannerTone = tone;
    this.bannerT = 5.5;
  }

  hud(): BeachHud {
    const c = this.cardBard !== null ? this.bards.find((b) => b.id === this.cardBard) : null;
    return {
      phase: this.phase,
      wave: this.waveNo,
      waves: this.waves.length,
      onBeach: this.bards.filter((b) => b.state !== "slipped" && b.state !== "boarded" && b.state !== "dead").length,
      slipped: this.slipped,
      fuss: this.fuss,
      mistakes: this.mistakes,
      kills: this.kills,
      clubbed: this.clubbed,
      heardOut: this.heardOut,
      card: c ? { id: c.id, line: c.fud.line, truth: c.fud.truth, fud: c.fud } : null,
      banner: this.bannerT > 0 ? this.banner : "",
      bannerTone: this.bannerTone,
      success: this.success,
    };
  }

  // ------------------------------------------------------------------ input

  /** Tap on the picture (canvas pixels). Returns true when a bard was tapped. */
  tap(x: number, y: number): boolean {
    if (this.phase !== "play" || this.cardBard !== null) return false;
    for (const b of this.bards) {
      if (b.state === "slipped" || b.state === "boarded" || b.state === "dead" || b.state === "stunned" || b.state === "flee") continue;
      if (Math.abs(x - b.x) < 16 && y > b.y - 40 && y < b.y + 8) {
        this.target = b.id;
        return true;
      }
    }
    this.target = null;
    this.walkTo(x, y);
    return false;
  }
  walkTo(x: number, y: number) {
    this.tx = Math.max(-4, Math.min(BW - 8, x));
    this.ty = Math.max(shoreY(x) + 8, Math.min(BH - 8, y));
  }

  /** The player decides about the bard who is talking to him. */
  choose(action: "club" | "hear") {
    const b = this.bards.find((q) => q.id === this.cardBard);
    if (!b) return;
    this.cardBard = null;
    const fud = b.fud;
    if (action === "hear") {
      b.heard = true;
      if (fud.truth) {
        this.heardOut++;
        b.state = "home";
        b.say = "Thank you, friend.";
        b.sayT = 2;
        this.say(`Good. ${fud.why}`, "good");
      } else {
        b.state = "walk";
        b.say = "La la la…";
        b.sayT = 2;
        this.say(`He sings on. ${fud.why} Club him.`, "bad");
      }
      return;
    }
    const w = this.held;
    this.swing = 0.28;
    this.swingAt = b.x < this.hx ? -1 : 1;
    this.face = this.swingAt;
    if (w === "hammer" || w === "chair") {
      // Far too hard: he does not get up again, and more boats come.
      b.state = "dead";
      b.t = 0;
      this.kills++;
      this.mistakes++;
      for (let i = 0; i < 3; i++) this.queue.push({ at: this.t + 3 + i * 3.5, boats: 1, crew: 2 });
      this.say(`That was far too hard! Many more boats are coming. ${fud.truth ? fud.why : ""}`.trim(), "bad");
      return;
    }
    b.state = "stunned";
    b.t = 0;
    this.clubbed++;
    if (fud.truth) {
      this.mistakes++;
      this.queue.push({ at: this.t + 4, boats: 1, crew: 2 });
      this.say(`Oh no! ${fud.why} More boats are coming.`, "bad");
    } else {
      this.say(`Well struck! ${fud.why}`, "good");
    }
  }

  // ------------------------------------------------------------------ simulation

  private nextFud(): Fud {
    if (!this.fudBag.length) {
      this.fudBag = [...FUDS].sort(() => Math.random() - 0.5);
    }
    return this.fudBag.pop() as Fud;
  }

  private sendBoat(crew: number) {
    if (this.spawned >= 44) return;
    let landX = 230 + Math.random() * 200;
    for (let k = 0; k < 8; k++) {
      if (this.boats.every((o) => o.state === "out" || Math.abs(o.landX - landX) > 70)) break;
      landX = 220 + Math.random() * 220;
    }
    const boat: Boat = { id: ++this.boatId, x: landX + 90 + Math.random() * 30, y: 96 + Math.random() * 14, landX, state: "in", t: 0, crew, seed: Math.random() * 100 };
    this.boats.push(boat);
    for (let i = 0; i < crew; i++) {
      this.spawned++;
      this.bards.push({
        id: ++this.bardId, x: -100, y: -100, face: -1, state: "land", t: -99, speed: 20 + Math.random() * 7, boat: boat.id,
        fud: this.nextFud(), look: BARD_COLORS[(this.bardId + i) % BARD_COLORS.length], heard: false, say: "", sayT: 0, lute: Math.random() * 6, wait: 0.4 + i * 1.6, started: false,
      });
    }
  }

  private boatOf(b: Bard) {
    return this.boats.find((x) => x.id === b.boat) ?? null;
  }

  /** The sloth-bot follows the hero. */
  robotOn = false;
  robot = new Robot();

  update(dt: number) {
    this.clock += dt;
    if (this.bannerT > 0) this.bannerT -= dt;
    if (this.paused) return;
    if (this.robotOn) this.robot.update(dt, this.hx, this.hy, 60, 15);

    // The hero.
    this.moving = false;
    if (this.swing > 0) this.swing -= dt;
    let goalX = this.tx;
    let goalY = this.ty;
    if (this.target !== null) {
      const b = this.bards.find((q) => q.id === this.target);
      if (!b || b.state === "slipped" || b.state === "dead" || b.state === "boarded") this.target = null;
      else {
        goalX = b.x + (this.hx < b.x ? -20 : 20);
        goalY = Math.max(shoreY(b.x) + 8, b.y + 1);
      }
    }
    if (goalX !== null) {
      const dx = goalX - this.hx;
      const dy = goalY - this.hy;
      const d = Math.hypot(dx, dy);
      const step = 88 * dt;
      if (d <= step) {
        this.hx = goalX;
        this.hy = goalY;
        if (this.target === null) this.tx = null;
      } else {
        this.hx += (dx / d) * step;
        this.hy += (dy / d) * step;
        this.moving = true;
        if (Math.abs(dx) > 1) this.face = dx < 0 ? -1 : 1;
      }
    }
    if (this.hx <= -2) {
      this.exited = true;
      this.abandoned = this.phase === "play";
    }

    if (this.phase !== "play") {
      this.updateBoats(dt);
      return;
    }
    this.t += dt;

    // Boats come in on the plan, and on what the player has stirred up.
    while (this.nextWave < this.waves.length && this.t >= this.waves[this.nextWave].at) {
      const w = this.waves[this.nextWave++];
      for (let i = 0; i < w.boats; i++) this.sendBoat(w.crew);
    }
    for (let i = this.queue.length - 1; i >= 0; i--) {
      if (this.t >= this.queue[i].at) {
        const q = this.queue.splice(i, 1)[0];
        for (let k = 0; k < q.boats; k++) this.sendBoat(q.crew);
      }
    }

    this.updateBoats(dt);

    for (const b of this.bards) {
      b.t += dt;
      b.lute += dt;
      if (b.sayT > 0) b.sayT -= dt;
      const boat = this.boatOf(b);
      switch (b.state) {
        case "land": {
          if (!boat || boat.state !== "beached") break;
          if (!b.started) {
            b.wait -= dt;
            if (b.wait > 0) break;
            b.started = true;
            b.t = 0;
            b.x = boat.x + (Math.random() - 0.5) * 14;
            b.y = boat.y + 4;
          }
          // Steps out of the boat onto the sand.
          b.y += 22 * dt;
          if (b.y >= shoreY(b.x) + 12) b.state = "walk";
          break;
        }
        case "walk": {
          const dx = 4 - b.x;
          const dy = PATH_Y - b.y;
          const d = Math.hypot(dx, dy);
          const near = Math.hypot(b.x - this.hx, b.y - this.hy) < 24;
          if (this.target === b.id && near && !b.heard) {
            b.state = "listen";
            this.cardBard = b.id;
            this.target = null;
            this.tx = null;
            b.face = this.hx < b.x ? -1 : 1;
            break;
          }
          if (this.target === b.id && near && b.heard) this.target = null;
          b.x += (dx / d) * b.speed * dt;
          b.y += (dy / d) * b.speed * dt * 0.6;
          b.face = -1;
          if (b.x <= 6) {
            b.state = "slipped";
            this.slipped++;
            b.sayT = 0;
            this.say(this.slipped > SLIP_LIMIT ? "A fudder slips into the town. There will be a fuss!" : "A fudder slips towards the town!", "bad");
            if (this.slipped > SLIP_LIMIT) this.fuss = true;
          }
          break;
        }
        case "listen":
          if (this.cardBard !== b.id) b.state = "walk";
          break;
        case "stunned":
          if (b.t > 1.1) {
            b.state = "flee";
            b.say = BARD_GRUMBLES[Math.floor(Math.random() * BARD_GRUMBLES.length)];
            b.sayT = 2.2;
          }
          break;
        case "flee":
        case "home": {
          const bx = boat ? boat.x : b.x + 100;
          const by = boat ? boat.y + 6 : b.y;
          const dx = bx - b.x;
          const dy = by - b.y;
          const d = Math.hypot(dx, dy);
          const sp = b.state === "flee" ? 48 : 34;
          if (d < 5 || !boat) b.state = "boarded";
          else {
            b.x += (dx / d) * sp * dt;
            b.y += (dy / d) * sp * dt;
            b.face = dx < 0 ? -1 : 1;
          }
          break;
        }
        case "dead":
          if (b.t > 1.4) b.state = "boarded";
          break;
        default:
          break;
      }
    }

    // A boat with nobody left on the sand rows away.
    for (const boat of this.boats) {
      if (boat.state !== "beached") continue;
      const left = this.bards.some((b) => b.boat === boat.id && b.state !== "slipped" && b.state !== "boarded" && b.state !== "dead");
      if (!left && boat.t > 1) {
        boat.state = "out";
        boat.t = 0;
      }
    }

    // The dusk is over when every boat has come and every bard is dealt with.
    const allComes = this.nextWave >= this.waves.length && this.queue.length === 0;
    const nobody = this.boats.every((bt) => bt.state === "out") && this.bards.every((b) => b.state === "slipped" || b.state === "boarded" || b.state === "dead");
    if (allComes && nobody && this.cardBard === null) {
      this.phase = "verdict";
      this.success = this.slipped <= SLIP_LIMIT;
    }
  }

  private updateBoats(dt: number) {
    for (const bt of this.boats) {
      bt.t += dt;
      if (bt.state === "in") {
        const dx = bt.landX - bt.x;
        const dy = shoreY(bt.landX) - 5 - bt.y;
        const d = Math.hypot(dx, dy);
        const sp = 30;
        if (d < 2) {
          bt.state = "beached";
          bt.t = 0;
        } else {
          bt.x += (dx / d) * sp * dt;
          bt.y += (dy / d) * sp * dt;
        }
      } else if (bt.state === "out") {
        bt.x += 26 * dt;
        bt.y -= 14 * dt;
      }
    }
    this.boats = this.boats.filter((bt) => !(bt.state === "out" && bt.t > 6));
  }

  // ------------------------------------------------------------------ drawing

  draw(g: CanvasRenderingContext2D) {
    g.imageSmoothingEnabled = true;
    g.drawImage(this.background(), 0, 0);
    const t = this.clock;
    this.drawSea(g, t);

    // Everyone, back to front.
    type Item = { y: number; dance?: boolean; draw: () => void };
    const list: Item[] = [];
    for (const bt of this.boats) list.push({ y: bt.y + 6, draw: () => this.drawBoat(g, bt, t) });
    for (const b of this.bards) {
      if (b.state === "land" && !b.started) continue;
      if (b.state === "slipped" || b.state === "boarded") continue;
      list.push({ dance: true, y: b.y, draw: () => this.drawBard(g, b, t) });
    }
    const step = this.moving ? (Math.floor(this.clock * 8) % 2 === 0 ? 1 : 2) : 0;
    if (this.robotOn && this.robot.isPlaced) list.push({ y: this.robot.y, draw: () => drawRobot(g, this.robot.x, this.robot.y, this.robot.face, t, false) });
    list.push({ dance: true, y: this.hy, draw: () => this.drawHero(g, step, t) });
    drawSorted(g, list);

    this.drawTone(g, t);
  }

  private people(g: CanvasRenderingContext2D, look: Look, x: number, y: number, face: number, step: number, bob = 0) {
    g.save();
    g.imageSmoothingEnabled = false;
    g.scale(2, 2);
    drawPerson(g, look, x / 2, y / 2, face, step, bob);
    g.restore();
  }

  private shadow(g: CanvasRenderingContext2D, x: number, y: number, w: number) {
    g.fillStyle = "rgba(20,10,0,0.28)";
    g.beginPath();
    g.ellipse(x, y, w, w * 0.28, 0, 0, Math.PI * 2);
    g.fill();
  }

  private drawHero(g: CanvasRenderingContext2D, step: number, t: number) {
    const x = this.hx;
    const y = this.hy;
    this.shadow(g, x, y, 11);
    this.people(g, LOOKS.hero, x, y, this.face, step, this.moving && step === 1 ? -1 : 0);
    const held = this.held;
    if (held === "waifu") {
      g.save();
      g.scale(2, 2);
      g.imageSmoothingEnabled = false;
      drawPal(g, x / 2 - this.face * 10, y / 2 - 2, t);
      g.restore();
    } else if (held) {
      const sw = this.swing > 0 ? Math.sin((1 - this.swing / 0.28) * Math.PI) : 0;
      g.save();
      g.imageSmoothingEnabled = false;
      g.translate(x + this.face * (14 + sw * 14), y - 30 + sw * 6);
      g.rotate(this.face * sw * 0.9);
      g.scale(2, 2);
      drawItem(g, held, -6, 0, 1);
      g.restore();
    }
    // The swish of a swing.
    if (this.swing > 0) {
      g.strokeStyle = `rgba(255,240,200,${this.swing / 0.28})`;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(x + this.swingAt * 22, y - 20, 16, this.swingAt > 0 ? -1.2 : Math.PI - 0.3, this.swingAt > 0 ? 0.3 : Math.PI + 1.2);
      g.stroke();
    }
  }

  private drawBard(g: CanvasRenderingContext2D, b: Bard, t: number) {
    const x = b.x;
    const y = b.y;
    const moving = b.state === "walk" || b.state === "flee" || b.state === "home" || b.state === "land";
    const step = moving ? (Math.floor((t + b.id) * 6) % 2 === 0 ? 1 : 2) : 0;
    if (b.state === "dead") {
      // He is down, and a little cloud of stars rises.
      this.shadow(g, x, y, 11);
      g.save();
      g.translate(x, y - 4);
      g.rotate(-Math.PI / 2 * b.face);
      g.globalAlpha = Math.max(0, 1 - b.t / 1.4);
      this.people(g, b.look, 0, 14, b.face, 0);
      g.restore();
      g.fillStyle = `rgba(255,236,160,${Math.max(0, 1 - b.t / 1.4)})`;
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.arc(x - 8 + i * 5, y - 18 - b.t * 14 - (i % 2) * 6, 2, 0, Math.PI * 2);
        g.fill();
      }
      return;
    }
    this.shadow(g, x, y, 11);
    if (b.state === "stunned") {
      g.save();
      g.translate(x, y);
      g.rotate((-Math.PI / 2) * Math.min(1, b.t * 4) * b.face);
      this.people(g, b.look, 0, 0, b.face, 0);
      g.restore();
      for (let i = 0; i < 3; i++) {
        const a = t * 6 + i * 2.1;
        g.fillStyle = "#ffe27a";
        g.beginPath();
        g.arc(x + Math.cos(a) * 9, y - 30 + Math.sin(a) * 3, 2.2, 0, Math.PI * 2);
        g.fill();
      }
    } else {
      this.people(g, b.look, x, y, b.face, step, moving && step === 1 ? -1 : 0);
      // A lute held in front.
      const lx = x + b.face * 8;
      const ly = y - 16;
      const strum = Math.sin(b.lute * 9) * 0.1;
      g.save();
      g.translate(lx, ly);
      g.rotate(-0.7 * b.face + strum);
      g.fillStyle = "#7a4a22";
      g.beginPath();
      g.ellipse(0, 0, 5, 7, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#c89a56";
      g.beginPath();
      g.ellipse(0, 0, 3.4, 5.4, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#2a1608";
      g.beginPath();
      g.arc(0, 0, 1.4, 0, Math.PI * 2);
      g.fill();
      g.fillRect(-1, -17, 2, 11);
      g.restore();
      // Music notes drift up while he sings.
      if (b.state === "walk" || b.state === "listen") {
        g.fillStyle = "rgba(255,240,210,0.85)";
        g.font = "bold 11px sans-serif";
        const k = (t * 0.9 + b.id) % 1;
        g.globalAlpha = 1 - k;
        g.fillText("♪", x - b.face * 4 + Math.sin(t * 3 + b.id) * 3, y - 38 - k * 14);
        g.globalAlpha = 1;
      }
    }
    if (b.sayT > 0 && b.say) {
      g.font = "bold 10px sans-serif";
      g.textAlign = "center";
      g.fillStyle = "rgba(0,0,0,0.55)";
      const w = g.measureText(b.say).width + 8;
      g.fillRect(x - w / 2, y - 56, w, 14);
      g.fillStyle = "#fff6d8";
      g.fillText(b.say, x, y - 46);
      g.textAlign = "start";
    }
    if (b.state === "listen") {
      g.strokeStyle = "rgba(255,230,150,0.9)";
      g.lineWidth = 1.5;
      g.beginPath();
      g.ellipse(x, y, 14, 4, 0, 0, Math.PI * 2);
      g.stroke();
    }
  }

  private drawBoat(g: CanvasRenderingContext2D, bt: Boat, t: number) {
    const bob = Math.sin(t * 2 + bt.seed) * 1.6;
    const x = bt.x;
    const y = bt.y + bob;
    const dir = bt.state === "out" ? 1 : -1;
    g.save();
    g.translate(x, y);
    g.scale(-dir, 1);
    // Shadow on the water and a wake.
    g.fillStyle = "rgba(0,0,0,0.25)";
    g.beginPath();
    g.ellipse(0, 7, 36, 6, 0, 0, Math.PI * 2);
    g.fill();
    if (bt.state !== "beached") {
      g.strokeStyle = "rgba(255,255,255,0.35)";
      g.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.moveTo(-34 - i * 9, 4 + i * 2);
        g.quadraticCurveTo(-48 - i * 9, 3 + i * 2, -58 - i * 10, 7 + i * 3);
        g.stroke();
      }
    }
    // Hull.
    const hull = g.createLinearGradient(0, -10, 0, 10);
    hull.addColorStop(0, "#8a5a30");
    hull.addColorStop(1, "#4a2a14");
    g.fillStyle = hull;
    g.beginPath();
    g.moveTo(-34, -8);
    g.quadraticCurveTo(-30, 9, -10, 10);
    g.lineTo(18, 10);
    g.quadraticCurveTo(36, 8, 40, -10);
    g.quadraticCurveTo(2, -4, -34, -8);
    g.fill();
    g.strokeStyle = "rgba(20,8,0,0.6)";
    g.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.moveTo(-31 + i * 2, -4 + i * 4);
      g.quadraticCurveTo(2, -1 + i * 4, 37 - i * 2, -6 + i * 4);
      g.stroke();
    }
    g.strokeStyle = "#c9a066";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-34, -8);
    g.quadraticCurveTo(2, -4, 40, -10);
    g.stroke();
    // Prow lantern.
    g.fillStyle = "#ffd36a";
    g.beginPath();
    g.arc(-32, -14, 2.6, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#3a2a14";
    g.beginPath();
    g.moveTo(-32, -11);
    g.lineTo(-32, -16);
    g.stroke();
    // Oars, rowing.
    if (bt.state !== "beached") {
      const o = Math.sin(t * 4 + bt.seed) * 0.35;
      g.strokeStyle = "#6a4420";
      g.lineWidth = 2;
      for (const ox of [-8, 8]) {
        g.beginPath();
        g.moveTo(ox, -6);
        g.lineTo(ox - 8 + o * 14, 14);
        g.stroke();
      }
    }
    g.restore();
  }

  /** Waves, glitter and foam, drawn every frame over the still picture. */
  private drawSea(g: CanvasRenderingContext2D, t: number) {
    const dusk = this.tod === "dusk" || this.tod === "dawn";
    // Long swells.
    for (let i = 0; i < 9; i++) {
      const y = 82 + i * 8.2;
      g.strokeStyle = `rgba(255,255,255,${0.04 + i * 0.012})`;
      g.lineWidth = 1 + i * 0.12;
      g.beginPath();
      for (let x = 0; x <= BW; x += 8) {
        const yy = y + Math.sin(x * 0.03 + t * (0.8 + i * 0.07) + i * 1.7) * (1 + i * 0.25);
        if (x === 0) g.moveTo(x, yy);
        else g.lineTo(x, yy);
      }
      g.stroke();
    }
    // Sun glitter on the water.
    if (dusk) {
      for (let i = 0; i < 40; i++) {
        const row = i % 8;
        const y = 76 + row * 9 + ((i * 7) % 5);
        const spread = 14 + row * 5;
        const x = 120 + Math.sin(i * 12.9898) * spread + Math.sin(t * 1.3 + i) * 5;
        const a = 0.25 + 0.4 * Math.max(0, Math.sin(t * 2.3 + i * 1.9));
        g.fillStyle = `rgba(255,222,150,${a})`;
        g.fillRect(x, y, 6 + (i % 3) * 3, 1.4);
      }
    }
    // Foam at the water's edge: three lines that come and go.
    for (let k = 0; k < 3; k++) {
      const ph = (t * 0.35 + k / 3) % 1;
      g.strokeStyle = `rgba(255,255,255,${0.55 * (1 - ph)})`;
      g.lineWidth = 2.2 - ph;
      g.beginPath();
      for (let x = 0; x <= BW; x += 5) {
        const yy = shoreY(x) + ph * 9 - 5 + Math.sin(x * 0.08 + t * 1.5 + k) * 1.4;
        if (x === 0) g.moveTo(x, yy);
        else g.lineTo(x, yy);
      }
      g.stroke();
    }
    g.fillStyle = "rgba(255,255,255,0.15)";
    g.beginPath();
    g.moveTo(0, shoreY(0) - 8);
    for (let x = 0; x <= BW; x += 5) g.lineTo(x, shoreY(x) - 6 + Math.sin(x * 0.1 + t * 1.2) * 1.2);
    g.lineTo(BW, shoreY(BW) - 1);
    g.lineTo(0, shoreY(0) - 1);
    g.fill();
  }

  /** The colour of the time of day over everything, and a warm glow round the boats' lanterns. */
  private drawTone(g: CanvasRenderingContext2D, t: number) {
    const veil: Record<TimeOfDay, string> = {
      dusk: "rgba(120,50,70,0.14)", dawn: "rgba(255,170,150,0.1)", midday: "rgba(255,244,200,0.04)", night: "rgba(10,16,44,0.42)",
    };
    g.fillStyle = veil[this.tod];
    g.fillRect(0, 0, BW, BH);
    if (this.tod === "dusk" || this.tod === "night") {
      g.globalCompositeOperation = "lighter";
      for (const bt of this.boats) {
        const fl = 0.85 + 0.15 * Math.sin(t * 7 + bt.seed);
        const gx = bt.x + (bt.state === "out" ? 32 : -32);
        const gr = g.createRadialGradient(gx, bt.y - 14, 1, gx, bt.y - 14, 34 * fl);
        gr.addColorStop(0, "rgba(255,190,90,0.55)");
        gr.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = gr;
        g.fillRect(gx - 40, bt.y - 54, 80, 80);
      }
      g.globalCompositeOperation = "source-over";
    }
    const vg = g.createRadialGradient(BW / 2, BH / 2, BH * 0.4, BW / 2, BH / 2, BW * 0.66);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(10,4,12,0.5)");
    g.fillStyle = vg;
    g.fillRect(0, 0, BW, BH);
  }

  // ------------------------------------------------------------------ the still picture

  private background(): HTMLCanvasElement {
    const key = this.tod;
    if (this.bg[key]) return this.bg[key];
    const cv = document.createElement("canvas");
    cv.width = BW;
    cv.height = BH;
    const g = cv.getContext("2d") as CanvasRenderingContext2D;
    paintBeach(g, this.tod);
    this.bg[key] = cv;
    return cv;
  }
}

// ---------------------------------------------------------------------- static art

function hash(x: number, y: number, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x: number, y: number, s = 0) {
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

interface SkyPal {
  top: string;
  mid: string;
  low: string;
  sea1: string;
  sea2: string;
  sand: [number, number, number];
  sun: boolean;
}
const PAL: Record<TimeOfDay, SkyPal> = {
  dusk: { top: "#241838", mid: "#7a3a58", low: "#f09a4a", sea1: "#5a3858", sea2: "#1c2a44", sand: [168, 138, 104], sun: true },
  dawn: { top: "#3a4a7a", mid: "#c88aa0", low: "#ffd0a0", sea1: "#7a8aa8", sea2: "#2a3a5a", sand: [182, 156, 126], sun: true },
  midday: { top: "#4a8ad0", mid: "#8ac0ea", low: "#d8ecf6", sea1: "#3a8ab0", sea2: "#1a5a86", sand: [214, 190, 140], sun: false },
  night: { top: "#060a1c", mid: "#10183a", low: "#22305a", sea1: "#16244a", sea2: "#080e24", sand: [92, 90, 100], sun: false },
};

function paintBeach(g: CanvasRenderingContext2D, tod: TimeOfDay) {
  const p = PAL[tod];
  // Sky.
  const sky = g.createLinearGradient(0, 0, 0, 80);
  sky.addColorStop(0, p.top);
  sky.addColorStop(0.55, p.mid);
  sky.addColorStop(1, p.low);
  g.fillStyle = sky;
  g.fillRect(0, 0, BW, 84);
  // Stars at night.
  if (tod === "night") {
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(255,255,240,${0.3 + hash(i, 1) * 0.6})`;
      g.fillRect(hash(i, 2) * BW, hash(i, 3) * 66, 1.2, 1.2);
    }
    g.fillStyle = "#f4f0d8";
    g.beginPath();
    g.arc(360, 28, 10, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#10183a";
    g.beginPath();
    g.arc(365, 25, 9, 0, Math.PI * 2);
    g.fill();
  }
  // The sun on the horizon.
  if (p.sun) {
    const sx = 120;
    const sy = tod === "dusk" ? 74 : 76;
    const glow = g.createRadialGradient(sx, sy, 4, sx, sy, 90);
    glow.addColorStop(0, "rgba(255,230,160,0.95)");
    glow.addColorStop(0.2, "rgba(255,170,90,0.5)");
    glow.addColorStop(1, "rgba(255,120,60,0)");
    g.fillStyle = glow;
    g.fillRect(0, 0, BW, 90);
    g.fillStyle = "#fff0b8";
    g.beginPath();
    g.arc(sx, sy, 15, Math.PI, 0);
    g.fill();
  }
  // Clouds: long soft bars.
  for (let i = 0; i < 9; i++) {
    const cx = hash(i, 5) * BW;
    const cy = 8 + hash(i, 6) * 46;
    const w = 50 + hash(i, 7) * 90;
    const cg = g.createLinearGradient(0, cy - 6, 0, cy + 6);
    cg.addColorStop(0, tod === "night" ? "rgba(60,70,110,0.5)" : tod === "midday" ? "rgba(255,255,255,0.7)" : "rgba(255,150,110,0.55)");
    cg.addColorStop(1, tod === "night" ? "rgba(20,26,60,0.1)" : "rgba(120,50,80,0.18)");
    g.fillStyle = cg;
    g.beginPath();
    g.ellipse(cx, cy, w, 4 + hash(i, 8) * 4, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(cx + w * 0.3, cy - 3, w * 0.55, 3.5, 0, 0, Math.PI * 2);
    g.fill();
  }
  // The sea.
  const sea = g.createLinearGradient(0, 74, 0, 162);
  sea.addColorStop(0, p.sea1);
  sea.addColorStop(1, p.sea2);
  g.fillStyle = sea;
  g.fillRect(0, 74, BW, 100);
  // The sun's road on the water: a soft, tall glow that widens towards the shore.
  if (p.sun) {
    g.save();
    g.translate(120, 76);
    g.scale(0.55, 1);
    const road = g.createRadialGradient(0, 0, 4, 0, 40, 95);
    road.addColorStop(0, "rgba(255,214,140,0.55)");
    road.addColorStop(0.5, "rgba(255,160,90,0.2)");
    road.addColorStop(1, "rgba(255,120,60,0)");
    g.fillStyle = road;
    g.fillRect(-170, 0, 340, 100);
    g.restore();
  }
  // Far headland on the left with the roofs of the ghost town and a thread of forge smoke.
  g.fillStyle = tod === "night" ? "#0a1022" : tod === "midday" ? "#58786a" : "#2a1c34";
  g.beginPath();
  g.moveTo(0, 90);
  g.quadraticCurveTo(26, 62, 60, 70);
  g.quadraticCurveTo(80, 74, 96, 84);
  g.lineTo(96, 92);
  g.lineTo(0, 92);
  g.fill();
  g.fillStyle = tod === "night" ? "#06091a" : "#1c1226";
  for (const [rx, ry, rw] of [[10, 64, 8], [22, 62, 9], [34, 64, 7], [44, 66, 9]]) {
    g.beginPath();
    g.moveTo(rx, ry + 6);
    g.lineTo(rx + rw / 2, ry);
    g.lineTo(rx + rw, ry + 6);
    g.fill();
  }
  g.strokeStyle = "rgba(180,170,190,0.35)";
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(26, 62);
  g.bezierCurveTo(22, 50, 32, 44, 28, 30);
  g.stroke();
  if (tod === "dusk" || tod === "night") {
    g.fillStyle = "rgba(255,190,90,0.9)";
    g.fillRect(24, 66, 2, 2);
    g.fillRect(36, 67, 2, 2);
  }
  // Sand: grainy, with a wet band at the water's edge.
  const sw = 270 - 150;
  const img = g.createImageData(BW, sw);
  const d = img.data;
  const [sr, sgc, sb] = p.sand;
  for (let y = 0; y < sw; y++) {
    for (let x = 0; x < BW; x++) {
      const ay = y + 150;
      const sh = shoreY(x);
      const wet = Math.max(0, 1 - (ay - sh) / 22);
      const n = vnoise(x / 9, ay / 6, 3) * 0.55 + vnoise(x / 2.6, ay / 2.2, 5) * 0.3 + hash(x, ay, 7) * 0.15;
      let k = 0.78 + n * 0.45;
      // Ripples in the sand.
      k += Math.sin((ay + vnoise(x / 30, 0, 2) * 14) * 0.9) * 0.025;
      const wk = 1 - wet * 0.42;
      let r = sr * k * wk;
      let gg = sgc * k * wk;
      let b = sb * k * (wk + (wet > 0 ? 0.05 : 0));
      if (ay < sh) {
        // Shallow water over the sand.
        const f = Math.max(0, Math.min(1, (sh - ay) / 6));
        const sc = tod === "midday" ? [60, 138, 170] : tod === "night" ? [24, 36, 70] : [80, 70, 96];
        r = r * (1 - f) + sc[0] * f;
        gg = gg * (1 - f) + sc[1] * f;
        b = b * (1 - f) + sc[2] * f;
      }
      const i = (y * BW + x) * 4;
      d[i] = Math.min(255, r);
      d[i + 1] = Math.min(255, gg);
      d[i + 2] = Math.min(255, b);
      d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 150);
  // The worn path to the town on the west edge.
  const path = g.createLinearGradient(0, 0, 70, 0);
  path.addColorStop(0, "rgba(70,52,34,0.8)");
  path.addColorStop(1, "rgba(70,52,34,0)");
  g.fillStyle = path;
  g.beginPath();
  g.moveTo(0, PATH_Y - 16);
  g.quadraticCurveTo(40, PATH_Y - 14, 90, PATH_Y - 6);
  g.lineTo(90, PATH_Y + 14);
  g.quadraticCurveTo(40, PATH_Y + 18, 0, PATH_Y + 18);
  g.fill();
  // Pebbles, shells and tufts of dune grass.
  for (let i = 0; i < 160; i++) {
    const x = hash(i, 11) * BW;
    const y = 166 + hash(i, 12) * 100;
    const k = hash(i, 13);
    if (k < 0.55) {
      g.fillStyle = `rgba(${60 + k * 120},${56 + k * 100},${50 + k * 90},0.7)`;
      g.beginPath();
      g.ellipse(x, y, 1 + k * 2, 0.8 + k * 1.2, 0, 0, Math.PI * 2);
      g.fill();
    } else if (k < 0.7) {
      g.fillStyle = "rgba(240,226,200,0.85)";
      g.beginPath();
      g.arc(x, y, 1.3, 0, Math.PI);
      g.fill();
    }
  }
  const grass = tod === "night" ? "#1a2a22" : "#5a6a34";
  g.strokeStyle = grass;
  g.lineWidth = 1.2;
  for (let i = 0; i < 26; i++) {
    const x = hash(i, 21) * BW;
    const y = 232 + hash(i, 22) * 36;
    for (let b = -2; b <= 2; b++) {
      g.beginPath();
      g.moveTo(x + b * 1.6, y);
      g.quadraticCurveTo(x + b * 3, y - 6, x + b * 4.5, y - 9 - hash(i, b + 30) * 4);
      g.stroke();
    }
  }
  // Rocks and driftwood.
  const rock = (x: number, y: number, w: number, h: number) => {
    const rg = g.createLinearGradient(x, y - h, x, y);
    rg.addColorStop(0, tod === "night" ? "#2a2e3e" : "#8a8070");
    rg.addColorStop(1, tod === "night" ? "#10121c" : "#463e38");
    g.fillStyle = "rgba(0,0,0,0.3)";
    g.beginPath();
    g.ellipse(x + 2, y + 1, w * 0.62, h * 0.22, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = rg;
    g.beginPath();
    g.moveTo(x - w / 2, y);
    g.quadraticCurveTo(x - w / 2, y - h, x - w * 0.15, y - h);
    g.quadraticCurveTo(x + w / 2, y - h * 0.9, x + w / 2, y);
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.14)";
    g.beginPath();
    g.ellipse(x - w * 0.12, y - h * 0.7, w * 0.18, h * 0.12, -0.4, 0, Math.PI * 2);
    g.fill();
  };
  rock(430, 250, 38, 22);
  rock(452, 258, 22, 13);
  rock(150, 262, 30, 15);
  rock(300, 168, 20, 10);
  g.strokeStyle = tod === "night" ? "#2a2a34" : "#a08a68";
  g.lineWidth = 4;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(216, 244);
  g.quadraticCurveTo(240, 238, 270, 246);
  g.stroke();
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(236, 240);
  g.lineTo(244, 230);
  g.stroke();
  g.lineCap = "butt";
  // The signpost at the path: Town.
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.beginPath();
  g.ellipse(58, PATH_Y + 8, 9, 2.4, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#4a3220";
  g.fillRect(56, PATH_Y - 24, 3.5, 32);
  g.fillStyle = "#8a6238";
  g.beginPath();
  g.moveTo(30, PATH_Y - 24);
  g.lineTo(52, PATH_Y - 24);
  g.lineTo(58, PATH_Y - 17);
  g.lineTo(52, PATH_Y - 10);
  g.lineTo(30, PATH_Y - 10);
  g.fill();
  g.fillStyle = "#2a1a0c";
  g.font = "bold 9px sans-serif";
  g.fillText("TOWN", 33, PATH_Y - 14);
}
