import { useEffect, useRef, useState } from "react";
import { paintFolk } from "../lib/quest/draw";
import { heroIsFemale } from "../lib/quest/hero-gender";

const W = 200;
const H = 104;
const S = 4;
const FRISK_TICKS = 34;

type Step = "ask" | "come" | "frisk" | "clean";

/**
 * The level-1 guard meets the player for the first time: the same talk whether or not any spell is in the bag, a
 * short frisking scene, and then he takes whatever spells there are. `onDone` is called when the scene ends.
 */
export function QuestFrisk({ spellCount, onDone }: { spellCount: number; onDone: () => void }) {
  const [step, setStep] = useState<Step>("ask");
  const [asked, setAsked] = useState<string | null>(null);
  const [t, setT] = useState(0);
  const cv = useRef<HTMLCanvasElement | null>(null);
  const done = useRef(onDone);
  done.current = onDone;

  // The scene runs by itself once the guard has said "Come here!" and the player has answered.
  useEffect(() => {
    if (step !== "frisk") return;
    setT(0);
    const id = window.setInterval(() => setT((v) => v + 1), 100);
    return () => window.clearInterval(id);
  }, [step]);
  useEffect(() => {
    if (step === "frisk" && t >= FRISK_TICKS) setStep("clean");
  }, [step, t]);

  useEffect(() => {
    const c = cv.current?.getContext("2d");
    if (!c) return;
    c.imageSmoothingEnabled = false;
    // Path and grass.
    c.fillStyle = "#3f6a3a";
    c.fillRect(0, 0, W * S, H * S);
    for (let i = 0; i < 90; i++) {
      c.fillStyle = i % 3 ? "#35592f" : "#4c7b44";
      c.fillRect(((i * 37) % W) * S, ((i * 53) % H) * S, S, S);
    }
    c.fillStyle = "#b39a70";
    c.fillRect(0, 62 * S, W * S, 30 * S);
    c.fillStyle = "#9c8560";
    for (let i = 0; i < 60; i++) c.fillRect(((i * 41) % W) * S, (64 + ((i * 17) % 26)) * S, S, S);
    const female = heroIsFemale();
    const feet = 90;
    const px = 52;
    const gx = step === "ask" ? 128 : 84 + Math.max(0, 6 - t);
    // Shadows, then the two people (whole-number positions only).
    c.fillStyle = "rgba(0,0,0,.28)";
    c.fillRect((px + 3) * S, (feet - 2) * S, 8 * S, 2 * S);
    c.fillRect((gx + 3) * S, (feet - 2) * S, 8 * S, 2 * S);
    paintFolk(c, px * S, (feet - 16) * S, S, "#2b6cc4", "#f1c9a0", female ? "#2a1a14" : "#3a2416", female ? "female" : "male");
    paintFolk(c, gx * S, (feet - 16) * S, S, "#7a7f88", "#e8b98a", "#222222", 0);
    // The guard's helmet.
    c.fillStyle = "#9a9fa8";
    c.fillRect((gx + 4) * S, (feet - 16) * S, 6 * S, 2 * S);
    c.fillStyle = "#c0392b";
    c.fillRect((gx + 6) * S, (feet - 17) * S, 2 * S, 2 * S);
    // The frisk: his hands pat the player's chest, then down the sides.
    if (step === "frisk") {
      const sweep = t % 8;
      const hy = feet - 12 + (sweep < 4 ? sweep : 8 - sweep);
      const hx = px + 12 - (t % 4 < 2 ? 0 : 1);
      for (const [x, y] of [[hx, hy], [hx - 2, hy + 3]] as [number, number][]) {
        c.fillStyle = "#0b0b10";
        c.fillRect((x - 1) * S, (y - 1) * S, 4 * S, 4 * S);
        c.fillStyle = "#e8b98a";
        c.fillRect(x * S, y * S, 2 * S, 2 * S);
      }
      // Pat marks.
      if (t % 4 === 0) {
        c.fillStyle = "#f2e7c2";
        c.fillRect((px + 7) * S, (feet - 14) * S, S, S);
        c.fillRect((px + 9) * S, (feet - 13) * S, S, S);
      }
      // The spells he finds go up to him, one scroll each.
      if (t > 20) {
        for (let i = 0; i < Math.min(spellCount, 6); i++) {
          const u = Math.min(1, (t - 20 - i) / 10);
          if (u <= 0) continue;
          const sx = Math.round(px + 6 + (gx + 4 - px - 6) * u);
          const sy = Math.round(feet - 10 - Math.sin(u * Math.PI) * 14 - u * 4);
          c.fillStyle = "#0b0b10";
          c.fillRect((sx - 1) * S, (sy - 1) * S, 6 * S, 4 * S);
          c.fillStyle = "#efe3bd";
          c.fillRect(sx * S, sy * S, 4 * S, 2 * S);
          c.fillStyle = "#b98a4e";
          c.fillRect(sx * S, sy * S, S, 2 * S);
        }
      }
    }
  }, [step, t, spellCount]);

  const box = "w-full rounded-lg border border-border px-3 py-2 text-left hover:bg-muted/60";
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3" data-ocid="quest.frisk">
      <div className="w-full max-w-[820px] space-y-3 rounded-xl border border-border bg-card p-3 shadow-2xl">
        <canvas
          ref={cv}
          width={W * S}
          height={H * S}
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
                      setStep("come");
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
              <button type="button" onClick={() => setStep("frisk")} data-ocid="quest.frisk.come" className={box}>
                Step forward
              </button>
            </>
          )}
          {step === "frisk" && <p className="text-muted-foreground">The guard pats you down...</p>}
          {step === "clean" && (
            <>
              <p>
                <span className="font-semibold">Guard:</span> “Alright, you're clean. For now.”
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
