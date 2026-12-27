import { HERO_ROWS, drawHeroPart, drawHeroSprite } from "../hero-art";
import { drawCrabMan } from "./crabman";
import { beach, CR_H, CR_W } from "./crab-art";
import { GY } from "./slime-art";

/**
 * What happens when the Crab-man wins: he scuttles up, snips the hero's head off at the neck, the head drops
 * on the sand, and he eats the body. Pixel art on a 480 x 270 canvas; `sec` is the time in seconds.
 * Everything is a pure function of `sec`, so the picture can be drawn at any moment.
 */
export const CD_W = CR_W;
export const CD_H = CR_H;
export const CRAB_DEATH_SECS = 8;

const S = 4; // the hero's sprite pixel
const HX = 120; // where he stands
const FEET = GY + 8;
const NECK_Y = FEET - (HERO_ROWS - 6.5) * S;
const SNIP = 2.5; // when the claw closes
const EAT0 = 4.2; // the feast begins
const EAT1 = 7.2; // and ends
const GROUND = FEET + 4;

const BLOOD = ["#5a0710", "#8a0f14", "#b01820", "#d02a2a"];

function rnd(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t * 1664525 + 1013904223) >>> 0;
    return t / 4294967296;
  };
}

const rect = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: string) => {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

/** A pair of big serrated claws, coming in from the right and holding the hero's neck. gap is the opening. */
function claws(c: CanvasRenderingContext2D, tipX: number, tipY: number, gap: number) {
  const N = 13;
  const jaw = (d: 1 | -1) => {
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < N; i++) {
        const th = 6 + i * 1.5; // thin at the tip, thick at the base
        const x = tipX + i * 6;
        const cy = tipY + d * (gap + 2 + i * 3.2 + th / 2);
        const grow = pass === 0 ? 2 : 0;
        rect(c, x - grow, cy - th / 2 - grow, 7 + grow * 2, th + grow * 2, pass === 0 ? "#07030a" : i % 3 === 0 ? "#a83a26" : "#6e1e18");
        // The saw teeth along the inner edge.
        if (pass === 1 && i < 10 && i % 2 === 1) rect(c, x + 1, cy - d * (th / 2 + 3), 4, 4, "#d6c6a4");
      }
    }
    // The bone tip.
    rect(c, tipX - 4, tipY + d * (gap + 3) - 2, 6, 5, "#d6c6a4");
  };
  jaw(1);
  jaw(-1);
  // The thick arm up and back to the crab.
  for (let i = 0; i < 14; i++) {
    const ax = tipX + N * 6 + i * 7;
    const ay = tipY - i * 6;
    rect(c, ax - 2, ay - 12, 22, 24, "#07030a");
  }
  for (let i = 0; i < 14; i++) {
    const ax = tipX + N * 6 + i * 7;
    const ay = tipY - i * 6;
    rect(c, ax, ay - 10, 18, 20, i % 4 === 0 ? "#a83a26" : "#6e1e18");
    rect(c, ax, ay + 4, 18, 6, "#3c1212");
  }
}

export function drawCrabDeath(c: CanvasRenderingContext2D, sec: number): void {
  c.imageSmoothingEnabled = false;
  c.save();
  // Shake at the snip, and a smaller one as the body hits the sand.
  const hit = sec - SNIP;
  const shake = hit > 0 && hit < 0.5 ? (1 - hit / 0.5) * 7 : 0;
  const f = Math.floor(sec * 60);
  c.translate(shake ? Math.round(Math.sin(f * 7.3) * shake) : 0, shake ? Math.round(Math.cos(f * 5.1) * shake) : 0);
  beach(c, sec * 10);
  const t10 = sec * 10;

  // ---- The crab: where is he? ----
  const crabX = sec < 1.5 ? 420 - ((sec / 1.5) ** 0.7) * 150 : 262 + (sec > EAT0 - 0.3 ? -34 : 0);
  const crabBob = sec >= EAT0 && sec < EAT1 ? Math.abs(Math.sin(sec * 11)) * 5 : 0;

  // ---- The blood pool, growing under the neck, then under the body where it falls ----
  const bleed = Math.max(0, Math.min(1, hit / 4.5));
  if (hit > 0) {
    const pr = rnd(3);
    const cx0 = HX + 24 * Math.max(0, Math.min(1, (sec - (SNIP + 0.7)) / 0.7)) + 6;
    const rw = 10 + bleed * 56;
    const rh = 3 + bleed * 8;
    for (let j = -rh; j <= rh; j++) {
      const half = rw * Math.sqrt(1 - (j / (rh + 0.5)) ** 2) * (0.85 + pr() * 0.3);
      rect(c, cx0 - half, FEET + 8 + j, half * 2, 1, j > rh * 0.3 ? "#5a0710" : "#8a0f14");
      if (j < -rh * 0.4) rect(c, cx0 - half * 0.6, FEET + 8 + j, half * 0.9, 1, "#b01820");
    }
    // A thin trail from the stump to the pool.
    // Where the head landed.
    if (sec > SNIP + 1.2) {
      const hp = Math.min(1, (sec - SNIP - 1.2) / 2);
      rect(c, 40 - 6 - hp * 8, GROUND + 3, 26 + hp * 16, 3 + hp * 2, "#6a0a10");
    }
  }

  // ---- The hero before the snip, and what remains after ----
  // Standing, then the body wobbles, sinks to its knees and tips over towards the crab.
  const crabBehind = () => drawCrabMan(c, crabX, GY + 14 - crabBob, 4, sec < SNIP ? sec * 0.8 : sec * (sec >= EAT0 ? 2.2 : 0.6));
  crabBehind();
  if (sec < SNIP - 0.05) {
    const pose = sec < 0.9 ? "stand" : "slump";
    drawHeroSprite(c, HX, FEET, S, pose, t10);
  } else {
    // The body.
    const fall = Math.max(0, Math.min(1, (sec - (SNIP + 0.7)) / 0.7));
    const ang = fall * fall * (Math.PI / 2);
    const wob = sec < SNIP + 0.7 ? Math.sin(sec * 30) * 2 * (1 - (sec - SNIP) / 0.7) : 0;
    const eaten = Math.max(0, Math.min(1, (sec - EAT0) / (EAT1 - EAT0)));
    c.save();
    c.translate(HX + wob + (fall > 0 ? 20 * fall : 0), FEET);
    c.rotate(ang);
    drawHeroPart(c, 0, 0, S, "body", eaten);
    c.restore();
  }

  // ---- The claws ----
  if (sec >= 1.4 && sec < SNIP + 0.35) {
    const arrive = Math.min(1, (sec - 1.4) / 0.6);
    const tipX = HX + 14 + (1 - arrive) * 60;
    // Open wide, wait, then SNAP.
    const gap = sec < SNIP ? 16 - Math.max(0, (sec - (SNIP - 0.25)) / 0.25) * 6 : 0;
    // A last moment of closing: jaws meet at the neck.
    claws(c, tipX, NECK_Y - 2, sec < SNIP - 0.12 ? gap : sec < SNIP ? 6 : 0);
  }

  // ---- The head ----
  if (hit > 0) {
    // A simple fall with two bounces; the head spins as it goes.
    let x = HX;
    let y = NECK_Y - 4;
    let vx = -62;
    let vy = -150;
    let rot = 0;
    let spin = -7;
    const dt = 1 / 120;
    let bounces = 0;
    for (let k = 0; k < Math.floor(hit / dt); k++) {
      vy += 520 * dt;
      x += vx * dt;
      y += vy * dt;
      rot += spin * dt;
      if (y > GROUND - 8 && vy > 0) {
        y = GROUND - 8;
        bounces++;
        vy = -vy * 0.38;
        vx *= 0.55;
        spin *= 0.5;
        if (bounces > 2) {
          vy = 0;
          vx = 0;
          spin = 0;
          // Settle on its side.
          rot = Math.round(rot / Math.PI) * Math.PI - Math.PI / 2;
        }
      }
    }
    // The head's own blood marks the sand.
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.rotate(rot);
    drawHeroPart(c, 0, 15.5 * S, S, "head");
    c.restore();
    if (bounces > 0) rect(c, x - 16, GROUND + 1, 32, 3, "#6a0a10");
  }

  // ---- The blood: a spurt from the neck, then drops that stay on the sand ----
  if (hit > 0) {
    const r = rnd(11);
    for (let i = 0; i < 150; i++) {
      const ts = SNIP + Math.pow(i / 150, 1.7) * 2.6;
      const vx0 = (r() - 0.5) * 140 - 20;
      const vy0 = -90 - r() * 150 * (1 - i / 220);
      const ground = FEET + 2 + r() * 22;
      const size = r() < 0.3 ? 4 : 3;
      const col = BLOOD[1 + Math.floor(r() * 3)];
      const lt = sec - ts;
      if (lt < 0) continue;
      const tg = (-vy0 + Math.sqrt(vy0 * vy0 + 4 * 260 * (ground - (NECK_Y + 2)))) / 520;
      const k = Math.min(lt, tg);
      const px = HX + vx0 * k;
      const py = NECK_Y + 2 + vy0 * k + 260 * k * k;
      rect(c, px, py, size, size, col);
    }
  }

  // ---- The feast: chunks fly to his mouth; he drips ----
  if (sec >= EAT0 - 0.3 && sec < EAT1 + 0.6) {
    const mouthX = crabX - 6;
    const mouthY = GY + 14 - crabBob - 40 * 4 + 31 * 4;
    const r = rnd(5);
    const cols = ["#2b6cc4", "#4a8ae0", "#e0a07a", "#a01820", "#f1c9a0", "#1f4f94"];
    for (let i = 0; i < 14; i++) {
      const ts = EAT0 + i * 0.21;
      const lt = (sec - ts) / 0.55;
      const sx = HX + 30 + r() * 50;
      const sy = FEET - 8 - r() * 30;
      const col = cols[Math.floor(r() * cols.length)];
      const size = 5 + Math.floor(r() * 3);
      if (lt < 0 || lt > 1) continue;
      const px = sx + (mouthX - sx) * lt;
      const py = sy + (mouthY - sy) * lt - Math.sin(lt * Math.PI) * 38;
      rect(c, px, py, size, size, "#07030a");
      rect(c, px + 1, py + 1, size - 2, size - 2, col);
    }
    // Drips from his mouth, and the spatter of tearing.
    for (let i = 0; i < 28; i++) {
      const ts = EAT0 + i * 0.1;
      const lt = sec - ts;
      if (lt < 0) continue;
      const vx = (r() - 0.5) * 90 - 30;
      const g = FEET + 6 + r() * 24;
      const tg = Math.min(lt, 0.45 + r() * 0.2);
      rect(c, mouthX + vx * tg, Math.min(g, mouthY + 60 * tg + 300 * tg * tg), 3, 3, BLOOD[1 + (i % 3)]);
    }
  }

  c.restore();
  // The flash of the snip, then the fade to black.
  if (hit > 0 && hit < 0.14) {
    c.fillStyle = `rgba(255,255,255,${0.85 * (1 - hit / 0.14)})`;
    c.fillRect(0, 0, CD_W, CD_H);
  }
  if (sec < 0.4) {
    c.fillStyle = `rgba(0,0,0,${1 - sec / 0.4})`;
    c.fillRect(0, 0, CD_W, CD_H);
  }
  if (sec > CRAB_DEATH_SECS - 0.9) {
    c.fillStyle = `rgba(0,0,0,${Math.min(1, (sec - (CRAB_DEATH_SECS - 0.9)) / 0.9)})`;
    c.fillRect(0, 0, CD_W, CD_H);
  }
}
