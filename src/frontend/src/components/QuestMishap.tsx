import { useEffect, useRef } from "react";
import { paintCroc, paintRiverBackdrop, paintWaterFront } from "../lib/quest/croc-art";
import { newFighter } from "../lib/quest/fight-engine";
import { type FighterLook, paintFighter } from "../lib/quest/fighter-art";
import { heroIsFemale } from "../lib/quest/hero-gender";

export type MishapKind = "fall" | "shred" | "punch";

const W = 960;
const H = 540;
/** How long each short scene runs, in seconds (the last half second fades out). */
export const MISHAP_SECONDS: Record<MishapKind, number> = { fall: 3.2, shred: 3.4, punch: 2.6 };

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const hash = (n: number) => {
  let x = (n * 374761393) | 0;
  x = ((x ^ (x >> 13)) * 1274126177) | 0;
  return ((x ^ (x >> 16)) >>> 0) / 4294967295;
};

function heroLook(): { look: FighterLook; female: boolean } {
  const female = heroIsFemale();
  return { female, look: { tunic: "#2b6cc4", skin: "#f1c9a0", hair: female ? "#2a1a14" : "#3a2416", bow: female ? "#d85a8a" : undefined } };
}

function caption(c: CanvasRenderingContext2D, text: string, y: number, col = "#f4f0e6"): void {
  c.font = "bold 40px sans-serif";
  c.textAlign = "center";
  c.textBaseline = "top";
  c.fillStyle = "#0b0b10";
  c.fillText(text, W / 2 + 3, y + 3);
  c.fillStyle = col;
  c.fillText(text, W / 2, y);
  c.textAlign = "left";
}

/** Falling down a chasm: the wall streaks past, the player tumbles and shrinks into the dark. */
function drawFall(c: CanvasRenderingContext2D, t: number): void {
  c.fillStyle = "#120f1c";
  c.fillRect(0, 0, W, H);
  // The walls of the drop, streaking upward faster and faster.
  const speed = 60 + t * t * 420;
  const off = (t * 60 + t * t * 210 + speed * 0) % 64;
  for (let row = -1; row < H / 32 + 2; row++) {
    const y = Math.round(row * 64 - off);
    for (const side of [0, 1]) {
      const w = 150 + ((row * 37) % 5) * 12;
      const x = side ? W - w : 0;
      c.fillStyle = side ? "#3a3126" : "#4a4032";
      c.fillRect(x, y, w, 64);
      c.fillStyle = "#2a231b";
      c.fillRect(x + (side ? 0 : w - 12), y, 12, 64);
      c.fillStyle = "#5a4e3c";
      c.fillRect(x + ((row * 53) % 90), y + 10, 40, 6);
      c.fillRect(x + ((row * 29) % 70) + 20, y + 40, 28, 6);
    }
  }
  // A crack of daylight far above, shrinking.
  const light = clamp(1 - t / 1.8);
  if (light > 0) {
    c.fillStyle = `rgba(255,243,184,${0.9 * light})`;
    const lw = Math.round(170 * light);
    c.fillRect(Math.round(W / 2 - lw / 2), 0, lw, Math.round(28 * light + 4));
  }
  // The player.
  const { look, female } = heroLook();
  const f = newFighter(0, 1);
  const k = clamp(t / 2.2);
  const y = 110 + k * k * 330;
  const u = Math.max(3, Math.round(10 - k * 6));
  const quarter = Math.floor(t / 0.22) % 4;
  if (t < 2.3) {
    c.save();
    c.translate(W / 2 + Math.round(Math.sin(t * 5) * 30 * (1 - k * 0.5)), Math.round(y));
    c.rotate((quarter * Math.PI) / 2);
    c.imageSmoothingEnabled = false;
    paintFighter(c, f, 0, 7 * u, u, look, female, Math.floor(t * 20));
    c.restore();
  }
  // Mist rising from the bottom.
  const mist = c.createLinearGradient(0, H - 200, 0, H);
  mist.addColorStop(0, "rgba(150,170,210,0)");
  mist.addColorStop(1, `rgba(150,170,210,${0.15 + 0.5 * clamp((t - 1) / 1.2)})`);
  c.fillStyle = mist;
  c.fillRect(0, H - 200, W, 200);
  if (t < 0.9) caption(c, "The ground gives way!", 40, "#ffe27a");
  if (t > 2.2 && t < 2.5) {
    c.fillStyle = `rgba(255,255,255,${0.8 * (1 - (t - 2.2) / 0.3)})`;
    c.fillRect(0, 0, W, H);
  }
  if (t > 2.5) caption(c, "You fell.", H / 2 - 24);
}

/** The crocodile rises, the jaws snap, the water churns, and the swimmer is pulled under. No blood. */
function drawShred(c: CanvasRenderingContext2D, t: number): void {
  const shake = t > 1.15 && t < 2.5 ? 7 : 0;
  c.save();
  if (shake) c.translate(Math.round((hash(Math.floor(t * 40)) - 0.5) * 2 * shake), Math.round((hash(Math.floor(t * 40) + 9) - 0.5) * 2 * shake));
  paintRiverBackdrop(c, W, H, t * 1000);
  const { look, female } = heroLook();
  const f = newFighter(0, 1);
  const sink = clamp((t - 1.6) / 0.8);
  const px = 330;
  const feet = 492 + Math.round(sink * 170);
  if (sink < 1) paintFighter(c, f, px, feet, 10, look, female, Math.floor(t * 12));
  // The crocodile surges in from the right.
  const run = clamp(t / 1.15);
  const cx = Math.round(960 - run * run * 470);
  const open = t < 1.05 ? 0.25 : Math.abs(Math.sin((t - 1.05) * 11));
  paintCroc(c, cx, 470 - Math.round(Math.sin(run * Math.PI) * 20), -1, 15, { open, tick: Math.floor(t * 60) });
  paintWaterFront(c, W, 414, H, t * 1000);
  // Foam and spray.
  if (t > 1.1) {
    const n = Math.floor(clamp((t - 1.1) / 1.4) * 46);
    for (let i = 0; i < n; i++) {
      const a = hash(i * 7 + 1) * Math.PI;
      const sp = 60 + hash(i * 7 + 2) * 240;
      const life = (t - 1.1 - i * 0.02) % 0.9;
      if (life < 0) continue;
      const x = px + 90 + Math.cos(a) * sp * life * (hash(i * 7 + 3) > 0.5 ? 1 : -1);
      const y = 430 - Math.sin(a) * sp * life + 420 * life * life;
      c.fillStyle = hash(i * 7 + 4) > 0.4 ? "#ffffff" : "#bfe3f6";
      const s = 6 + Math.floor(hash(i * 7 + 5) * 3) * 4;
      c.fillRect(Math.round(x), Math.round(y), s, s);
    }
  }
  c.restore();
  if (t > 2.3) {
    // Only rings on the water, and bubbles.
    for (let i = 0; i < 3; i++) {
      const r = ((t - 2.3) * 120 + i * 40) % 140;
      c.strokeStyle = `rgba(255,255,255,${0.6 * (1 - r / 140)})`;
      c.lineWidth = 6;
      c.strokeRect(Math.round(px + 70 - r), Math.round(430 - r / 5), Math.round(r * 2), Math.round((r / 5) * 2));
    }
    caption(c, "The crocodile drags you under.", 40);
  } else if (t < 1) caption(c, "A crocodile!", 40, "#f28a8a");
}

/** The player's fist lands on the crocodile's nose; it reels, goes cross-eyed, and sinks. */
function drawPunch(c: CanvasRenderingContext2D, t: number): void {
  paintRiverBackdrop(c, W, H, t * 1000);
  const { look, female } = heroLook();
  const f = newFighter(0, 1);
  const windup = t > 0.35 && t < 0.95;
  if (windup) f.atk = { kind: "punch", low: false, t: Math.floor(((t - 0.35) / 0.6) * 10) + 3, hit: false };
  if (t >= 0.95 && t < 1.25) f.atk = { kind: "punch", low: false, t: 8, hit: true };
  paintFighter(c, f, 330, 492, 10, look, female, Math.floor(t * 12));
  const hit = clamp((t - 0.95) / 0.25);
  const rise = clamp(t / 0.35);
  const sinkK = clamp((t - 1.5) / 0.9);
  const recoil = Math.round(hit * 60 * (1 - sinkK * 0.3));
  const crocY = 520 - Math.round(rise * 44) + Math.round(sinkK * 130);
  if (sinkK < 1) paintCroc(c, 660 + recoil, crocY, -1, 14, { open: t < 0.95 ? 0.7 : 0, hurt: t > 0.95 && t < 1.3, dazed: t > 0.95, tick: Math.floor(t * 40) });
  paintWaterFront(c, W, 452, H, t * 1000);
  if (t >= 0.95 && t < 1.4) {
    const r = 18 + (t - 0.95) * 160;
    const x = 520;
    const y = 400;
    c.fillStyle = "#ffe27a";
    c.fillRect(Math.round(x - r), y - 6, Math.round(r * 2), 12);
    c.fillRect(x - 6, Math.round(y - r), 12, Math.round(r * 2));
    c.fillStyle = "#ffffff";
    c.fillRect(x - 16, y - 16, 32, 32);
  }
  if (t > 1.25 && sinkK < 1) {
    // Little stars circling its head.
    for (let i = 0; i < 3; i++) {
      const a = t * 6 + i * 2.1;
      c.fillStyle = "#ffe27a";
      c.fillRect(Math.round(640 + recoil + Math.cos(a) * 50), Math.round(crocY - 110 + Math.sin(a) * 14), 12, 12);
    }
  }
  if (sinkK > 0) {
    for (let i = 0; i < 6; i++) {
      const life = (t * 1.2 + i * 0.17) % 1;
      c.fillStyle = "rgba(255,255,255,.7)";
      const s = 8 + (i % 3) * 4;
      c.fillRect(Math.round(640 + recoil + (i - 3) * 16), Math.round(452 - life * 90), s, s);
    }
  }
  if (t > 1.1) caption(c, t < 2.0 ? "Right on the nose!" : "It sinks away. Swim for the shore!", 40, "#9be07a");
}

/** One frame of a scene, `t` seconds in (exported so the scenes can be rendered one frame at a time). */
export function drawMishapFrame(kind: MishapKind, c: CanvasRenderingContext2D, t: number): void {
  if (kind === "fall") drawFall(c, t);
  else if (kind === "shred") drawShred(c, t);
  else drawPunch(c, t);
}

/**
 * The short pixelated scenes of the mishaps: falling into a chasm, being dragged under by a crocodile, and the player
 * punching a crocodile on the nose. `onDone` is called once when the scene ends (or when it is tapped after a moment).
 */
export function QuestMishap({ kind, onDone }: { kind: MishapKind; onDone: () => void }) {
  const cv = useRef<HTMLCanvasElement | null>(null);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const c = cv.current?.getContext("2d");
    if (!c) return;
    c.imageSmoothingEnabled = false;
    const total = MISHAP_SECONDS[kind];
    const start = performance.now();
    let raf = 0;
    let ended = false;
    const finish = () => {
      if (ended) return;
      ended = true;
      done.current();
    };
    const frame = (now: number) => {
      const t = (now - start) / 1000;
      c.clearRect(0, 0, W, H);
      drawMishapFrame(kind, c, t);
      const fade = clamp((t - (total - 0.5)) / 0.5);
      if (kind !== "punch" && fade > 0) {
        c.fillStyle = `rgba(0,0,0,${fade})`;
        c.fillRect(0, 0, W, H);
      }
      if (t >= total) {
        finish();
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [kind]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black" data-ocid={`quest.mishap.${kind}`}>
      <canvas
        ref={cv}
        width={W}
        height={H}
        aria-label={kind === "fall" ? "You fall into the chasm" : kind === "shred" ? "The crocodile pulls you under" : "You punch the crocodile on the nose"}
        className="block w-full max-w-[1100px]"
        style={{ imageRendering: "pixelated" }}
      />
    </div>
  );
}
