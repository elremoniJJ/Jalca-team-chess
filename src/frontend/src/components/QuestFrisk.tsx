import { useEffect, useRef, useState } from "react";
import { paintFolk } from "../lib/quest/draw";
import { heroIsFemale } from "../lib/quest/hero-gender";

const W = 960;
const H = 540;
/** One pixel of a person is F canvas pixels, so the people are big and have no gaps. */
const F = 12;
const FEET = 500;
const PX0 = 140;
const PX1 = 380;
const GX_IDLE = 680;
const GX_CALL = 620;
const GX_FRISK = 548;
const WALK_MS = 1100;
const PAT_MS = 1200;
const SWEEP_MS = 1200;
const SCROLL_MS = 1500;
const FRISK_MS = WALK_MS + PAT_MS + SWEEP_MS + SCROLL_MS;

type Step = "ask" | "come" | "frisk" | "clean";

const ease = (u: number) => {
  const v = Math.max(0, Math.min(1, u));
  return v < 0.5 ? 2 * v * v : 1 - (2 - 2 * v) ** 2 / 2;
};
const lerp = (a: number, b: number, u: number) => Math.round(a + (b - a) * u);

/** A town: sky, hills, houses, a well, a guard post and a cobbled street. Drawn once per frame from fixed numbers. */
function paintTown(c: CanvasRenderingContext2D) {
  const sky = ["#7fb9e3", "#8cc3e8", "#9accec", "#a9d5f0", "#b9def2", "#c9e7f5"];
  sky.forEach((col, i) => {
    c.fillStyle = col;
    c.fillRect(0, i * 40, W, 40);
  });
  // Clouds.
  c.fillStyle = "#f4f9fc";
  for (const [x, y, w] of [[120, 40, 110], [520, 70, 150], [800, 30, 90]]) {
    c.fillRect(x, y, w, 18);
    c.fillRect(x + 18, y - 12, w - 40, 12);
  }
  // Far hills, in steps.
  c.fillStyle = "#86b48a";
  for (let x = 0; x < W; x += 24) c.fillRect(x, 190 - Math.round(Math.sin(x / 150) * 22 + Math.sin(x / 57) * 8), 24, 120);
  c.fillStyle = "#6f9f77";
  for (let x = 0; x < W; x += 24) c.fillRect(x, 230 - Math.round(Math.sin(x / 110 + 2) * 16), 24, 100);
  // Houses.
  const house = (x: number, w: number, h: number, wall: string, roof: string, door: number) => {
    const top = 340 - h;
    c.fillStyle = "#0b0b10";
    c.fillRect(x - 6, top - 6, w + 12, h + 6);
    c.fillStyle = wall;
    c.fillRect(x, top, w, h);
    c.fillStyle = "rgba(0,0,0,.12)";
    c.fillRect(x, 340 - 12, w, 12);
    // Stepped roof.
    for (let i = 0; i * 12 < w / 2 + 12; i++) {
      c.fillStyle = "#0b0b10";
      c.fillRect(x - 18 + i * 12, top - 24 - i * 12 + 0, w + 36 - i * 24, 12);
      c.fillStyle = i % 2 ? roof : "#8d3b28";
      c.fillRect(x - 12 + i * 12, top - 18 - i * 12, w + 24 - i * 24, 12);
    }
    // Door and windows.
    c.fillStyle = "#4a2f18";
    c.fillRect(x + door, 340 - 54, 30, 54);
    c.fillStyle = "#e0b63a";
    c.fillRect(x + door + 22, 340 - 28, 4, 4);
    c.fillStyle = "#0b0b10";
    for (const wx of [x + 12, x + w - 42]) {
      if (Math.abs(wx - (x + door)) < 40) continue;
      c.fillRect(wx - 3, top + 17, 36, 36);
      c.fillStyle = "#f2d56a";
      c.fillRect(wx, top + 20, 30, 30);
      c.fillStyle = "#0b0b10";
      c.fillRect(wx + 13, top + 20, 4, 30);
      c.fillRect(wx, top + 33, 30, 4);
    }
  };
  house(30, 150, 120, "#d9c7a3", "#b5513a", 60);
  house(210, 120, 96, "#c9b08a", "#a3452f", 30);
  house(360, 160, 130, "#dccdae", "#b5513a", 100);
  // The well.
  c.fillStyle = "#0b0b10";
  c.fillRect(566, 284, 92, 62);
  c.fillStyle = "#8f8f96";
  c.fillRect(572, 296, 80, 44);
  c.fillStyle = "#6e6e76";
  for (let i = 0; i < 6; i++) c.fillRect(572 + i * 14, 296 + (i % 2) * 12, 12, 10);
  c.fillStyle = "#4a2f18";
  c.fillRect(572, 256, 6, 42);
  c.fillRect(646, 256, 6, 42);
  c.fillStyle = "#a3452f";
  c.fillRect(564, 244, 96, 14);
  // The guard post.
  c.fillStyle = "#0b0b10";
  c.fillRect(738, 236, 198, 110);
  c.fillStyle = "#7d7f88";
  c.fillRect(744, 260, 186, 80);
  c.fillStyle = "#6a6c75";
  for (let i = 0; i < 7; i++) c.fillRect(744 + i * 26 + (i % 2) * 6, 270 + (i % 3) * 22, 20, 12);
  c.fillStyle = "#a33a2c";
  for (let i = 0; i < 6; i++) c.fillRect(738 + i * 34, 236, 17, 26);
  c.fillStyle = "#e8e8ea";
  for (let i = 0; i < 6; i++) c.fillRect(755 + i * 34, 236, 17, 26);
  c.fillStyle = "#3a2a1a";
  c.fillRect(812, 286, 40, 54);
  // Flag pole.
  c.fillStyle = "#4a2f18";
  c.fillRect(900, 150, 6, 100);
  c.fillStyle = "#a33a2c";
  c.fillRect(906, 154, 40, 26);
  // Grass verge with flowers and a fence.
  c.fillStyle = "#4b7f45";
  c.fillRect(0, 340, W, 50);
  for (let i = 0; i < 70; i++) {
    c.fillStyle = i % 3 ? "#3e6e3a" : "#5b9152";
    c.fillRect((i * 67) % W, 344 + ((i * 29) % 40), 6, 6);
  }
  for (let i = 0; i < 16; i++) {
    c.fillStyle = i % 2 ? "#e8c84a" : "#e87a9a";
    c.fillRect(20 + i * 59, 360 + ((i * 7) % 22), 6, 6);
  }
  c.fillStyle = "#6a4a2a";
  for (let x = 0; x < W; x += 48) c.fillRect(x + 6, 348, 8, 30);
  c.fillRect(0, 356, W, 6);
  // Street.
  c.fillStyle = "#b39a70";
  c.fillRect(0, 390, W, H - 390);
  for (let row = 0; row < 9; row++) {
    for (let i = 0; i < 24; i++) {
      const x = i * 42 + (row % 2) * 21 - 10;
      c.fillStyle = (i + row) % 3 === 0 ? "#a58c63" : (i * row) % 5 === 1 ? "#c2aa80" : "#ad946a";
      c.fillRect(x, 396 + row * 16, 36, 10);
    }
  }
  // Trees at the edges.
  for (const tx of [6, 905]) {
    c.fillStyle = "#4a2f18";
    c.fillRect(tx + 22, 290, 14, 64);
    c.fillStyle = "#0b0b10";
    c.fillRect(tx - 4, 200, 74, 100);
    c.fillStyle = "#3f7a3a";
    c.fillRect(tx, 204, 66, 90);
    c.fillStyle = "#54934a";
    c.fillRect(tx + 8, 212, 24, 22);
    c.fillRect(tx + 34, 240, 20, 20);
  }
}

/** An arm as a chain of whole-pixel blocks from the shoulder to the hand: sleeve first, the hand in skin. */
function paintArm(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) {
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / (F / 2)));
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) pts.push([Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n)]);
  c.fillStyle = "#0b0b10";
  for (const [x, y] of pts) c.fillRect(x - 3, y - 3, F * 0.75 + 6, F * 0.75 + 6);
  pts.forEach(([x, y], i) => {
    c.fillStyle = i > n - 3 ? "#e8b98a" : "#7a7f88";
    c.fillRect(x, y, F * 0.75, F * 0.75);
  });
}

/** The player's bag, worn at the hip on a strap: a rustic brown satchel whose flap can be open. */
function paintBag(c: CanvasRenderingContext2D, px: number, py: number, open: boolean) {
  // Strap from the shoulder.
  c.fillStyle = "#0b0b10";
  for (let i = 0; i < 6; i++) c.fillRect(px + 4 * F + i * F * 1.0 - 3, py + 7 * F + i * 6 - 3, F * 0.75 + 6, F * 0.75 + 6);
  c.fillStyle = "#6b4423";
  for (let i = 0; i < 6; i++) c.fillRect(Math.round(px + 4 * F + i * F), py + 7 * F + i * 6, F * 0.75, F * 0.75);
  const x = px + 9 * F;
  const y = py + 9 * F;
  c.fillStyle = "#0b0b10";
  c.fillRect(x - 4, y - 4, 4 * F + 8, 4 * F + 8);
  c.fillStyle = "#8a5a2b";
  c.fillRect(x, y, 4 * F, 4 * F);
  c.fillStyle = "#6e4520";
  c.fillRect(x, y + 3 * F, 4 * F, F);
  c.fillRect(x, y, F / 2, 4 * F);
  // Worn patch and stitches.
  c.fillStyle = "#a9773f";
  c.fillRect(x + F, y + 2 * F, F, F);
  c.fillStyle = "#3a2410";
  c.fillRect(x + 3 * F, y + 2 * F, 4, 4);
  if (open) {
    c.fillStyle = "#1c120a";
    c.fillRect(x, y, 4 * F, F + 6);
    c.fillStyle = "#b98a4e";
    c.fillRect(x + F, y - F, 2 * F, F);
  } else {
    c.fillStyle = "#6e4520";
    c.fillRect(x, y, 4 * F, F + 6);
    c.fillStyle = "#d8b048";
    c.fillRect(x + 2 * F - 4, y + F - 2, 8, 10);
  }
}

function paintScroll(c: CanvasRenderingContext2D, x: number, y: number) {
  c.fillStyle = "#0b0b10";
  c.fillRect(x - 3, y - 3, 42, 24);
  c.fillStyle = "#efe3bd";
  c.fillRect(x, y, 36, 18);
  c.fillStyle = "#b98a4e";
  c.fillRect(x, y, 6, 18);
  c.fillRect(x + 30, y, 6, 18);
  c.fillStyle = "#c9b98a";
  c.fillRect(x + 10, y + 5, 16, 3);
  c.fillRect(x + 10, y + 11, 12, 3);
}

/**
 * The level-1 guard meets the player for the first time: the same talk whether or not any spell is in the bag, a
 * frisking scene, and then he takes whatever spells there are. `onDone` is called when the scene ends.
 */
export function QuestFrisk({ spellCount, onDone }: { spellCount: number; onDone: () => void }) {
  const [step, setStep] = useState<Step>("ask");
  const [asked, setAsked] = useState<string | null>(null);
  const cv = useRef<HTMLCanvasElement | null>(null);
  const done = useRef(onDone);
  done.current = onDone;
  const stepRef = useRef<Step>("ask");
  const t0 = useRef(performance.now());
  // Fixed when the scene starts: the drawing and the words both go by what the player really had then.
  const spellsRef = useRef(spellCount);

  const go = (s: Step) => {
    stepRef.current = s;
    t0.current = performance.now();
    setStep(s);
  };

  // "Come here!" runs on into the walk and the frisk by itself: one flow, no button.
  useEffect(() => {
    if (step !== "come") return;
    const id = window.setTimeout(() => go("frisk"), 1700);
    return () => window.clearTimeout(id);
  }, [step]);

  // One smooth loop draws the whole scene, so the motion is not in ticks.
  useEffect(() => {
    const c = cv.current?.getContext("2d");
    if (!c) return;
    c.imageSmoothingEnabled = false;
    const female = heroIsFemale();
    let raf = 0;
    let ended = false;
    const frame = (now: number) => {
      const st = stepRef.current;
      const e = now - t0.current;
      paintTown(c);
      const breathe = (ph: number) => (((now / 520 + ph) | 0) % 2 ? -F / 2 : 0);
      let px = PX0;
      let gx = GX_IDLE;
      let pBob = breathe(0);
      let gBob = breathe(1);
      let pDx = 0;
      if (st === "come") gx = lerp(GX_IDLE, GX_CALL, ease(e / 600));
      if (st === "frisk" || st === "clean") {
        const u = st === "frisk" ? ease(e / WALK_MS) : 1;
        px = lerp(PX0, PX1, u);
        gx = lerp(GX_CALL, GX_FRISK, u);
        if (st === "frisk" && e < WALK_MS) {
          const step = ((e / 150) | 0) % 2 ? -F / 2 : 0;
          pBob = step;
          gBob = step;
        }
        if (st === "frisk" && e >= WALK_MS && e < FRISK_MS) pDx = ((e / 90) | 0) % 2 ? 3 : -3;
      }
      const py = FEET - 16 * F + pBob;
      const gy = FEET - 16 * F + gBob;
      // Shadows, then the two people.
      c.fillStyle = "rgba(0,0,0,.3)";
      c.fillRect(px + pDx + F, FEET - 2, 12 * F, 10);
      c.fillRect(gx + F, FEET - 2, 12 * F, 10);
      paintFolk(c, px + pDx, py, F, "#2b6cc4", "#f1c9a0", female ? "#2a1a14" : "#3a2416", female ? "female" : "male");
      paintFolk(c, gx, gy, F, "#7a7f88", "#e8b98a", "#222222", 0, st !== "ask");
      // The guard's helmet and plume.
      c.fillStyle = "#9a9fa8";
      c.fillRect(gx + 4 * F, gy, 6 * F, 2 * F);
      c.fillStyle = "#c0392b";
      c.fillRect(gx + 6 * F, gy - F, 2 * F, 2 * F);
      paintBag(c, px + pDx, py, st === "frisk" && e >= WALK_MS + PAT_MS + SWEEP_MS);
      // His arms (his own are hidden while these are drawn).
      const hangL = () => paintArm(c, gx + F, gy + 8 * F, gx + F, gy + 11 * F);
      const hangR = () => paintArm(c, gx + 10 * F + F / 2, gy + 8 * F, gx + 10 * F + F / 2, gy + 11 * F);
      const sx = gx + F;
      const sy = gy + 7 * F;
      if (st === "clean") {
        hangL();
        hangR();
      }
      if (st === "come") {
        // "Come here!": the near arm waves him towards the guard.
        const w = Math.sin(now / 140);
        paintArm(c, sx, sy, sx - 2 * F, sy - 3 * F - Math.round(w * F));
        hangR();
      }
      if (st === "frisk") {
        const f = e - WALK_MS;
        if (f < 0) {
          hangL();
          hangR();
        } else if (f < PAT_MS) {
          // Patting the chest, one hand then the other.
          const a = Math.sin(f / 110);
          paintArm(c, sx, sy, px + 9 * F - Math.round(a * F * 0.6), gy + 7 * F + Math.round(Math.abs(a) * F));
          paintArm(c, sx + F, sy + F, px + 8 * F + Math.round(a * F * 0.6), gy + 9 * F - Math.round(Math.abs(a) * F));
        } else if (f < PAT_MS + SWEEP_MS) {
          // Down the middle and across the waist.
          const u = ease((f - PAT_MS) / SWEEP_MS);
          paintArm(c, sx, sy, px + 10 * F - Math.round(u * 7 * F), gy + 10 * F);
          paintArm(c, sx + F, sy + F, px + 9 * F - Math.round(u * 6 * F), gy + 12 * F);
        } else {
          // The hand goes into the pouch, and the scrolls come out.
          const g = f - PAT_MS - SWEEP_MS;
          const rum = Math.round(Math.sin(g / 100) * F * 0.4);
          const n = Math.min(spellsRef.current, 6);
          // With spells he digs in the bag, then holds out a hand for them; with none he digs briefly and gives up.
          if (n > 0 || g < 800) {
            paintArm(c, sx, sy, px + 10 * F, gy + 9 * F + rum);
            paintArm(c, sx + F, sy + F, gx - F, gy + 9 * F);
          } else {
            hangL();
            hangR();
          }
          for (let i = 0; i < n; i++) {
            const u = (g - 100 - i * Math.min(160, 700 / Math.max(1, n))) / 700;
            if (u <= 0 || u >= 1) continue;
            const v = ease(u);
            const sx0 = px + 10 * F;
            const sy0 = gy + 9 * F;
            const tx = gx - 2 * F;
            const ty = gy + 9 * F;
            c.save();
            paintScroll(c, Math.round(sx0 + (tx - sx0) * v), Math.round(sy0 + (ty - sy0) * v - Math.sin(v * Math.PI) * 5 * F));
            c.restore();
          }
        }
        if (e >= FRISK_MS && !ended) {
          ended = true;
          go("clean");
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const box = "w-full rounded-lg border border-border px-3 py-2 text-left hover:bg-muted/60";
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3" data-ocid="quest.frisk">
      <div className="w-full max-w-[820px] space-y-3 rounded-xl border border-border bg-card p-3 shadow-2xl">
        <canvas
          ref={cv}
          width={W}
          height={H}
          aria-label="The guard frisks you"
          className="block w-full rounded-lg"
          style={{ imageRendering: "pixelated" }}
        />
        <div className="min-h-[88px] space-y-2 text-sm" data-ocid="quest.frisk.text">
          {step === "ask" && (
            <>
              <p>
                <span className="font-semibold">Guard:</span> “You got any spells on you?”
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {["I sure do.", "Not yet."].map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => {
                      setAsked(a);
                      go("come");
                    }}
                    data-ocid={`quest.frisk.answer.${a === "I sure do." ? 1 : 2}`}
                    className={box}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </>
          )}
          {step === "come" && (
            <>
              <p>
                <span className="font-semibold">You:</span> “{asked}”
              </p>
              <p>
                <span className="font-semibold">Guard:</span> “Planning to battle m'lord Peon Jalca, eh? Come here!”
              </p>
            </>
          )}
          {step === "frisk" && <p className="text-muted-foreground">The guard pats you down...</p>}
          {step === "clean" && (
            <>
              <p>
                <span className="font-semibold">Guard:</span>{" "}
                {spellsRef.current > 0 ? "“Alright, you're clean. For now.”" : "“Good, no spells. Keep it that way.”"}
              </p>
              <button type="button" onClick={() => done.current()} data-ocid="quest.frisk.done" className={box}>
                Continue
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
