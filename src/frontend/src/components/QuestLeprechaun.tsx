import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Typed } from "./Typewriter";
import { drawLeprechaunPortrait } from "../lib/quest/leprechaun-art";

interface QuestLeprechaunProps {
  /** The player answered correctly: take them to the secret stage. */
  onPass: () => void;
  /** Close the talk panel; `gone` is true when the leprechaun vanishes. */
  onClose: (gone: boolean) => void;
}

/** The secret question is answered by typing one word. Capitals, spaces and punctuation do not matter. */
type Answer = "spoon" | "bubba";

function rightAnswer(text: string): Answer | null {
  const t = text
    .trim()
    .toLowerCase()
    .replace(/^(a|the) /, "")
    .replace(/[^a-z]/g, "");
  return t === "spoon" || t === "bubba" ? t : null;
}

const WELL_DONE: Record<Answer, string> = {
  bubba: "Ooh! Very astute. Come with me.",
  spoon: "Correct.. come with me.",
};

/** He speaks the last lines slowly, in letters per second. */
const SLOW = 8;

const GRIME = ["#6a5a48", "#7a6a3a", "#8a7d3f", "#5e5a44", "#6b6b66", "#555049", "#4a4540"];
const BRIGHT = ["#e8262a", "#f2862b", "#f6d92c", "#3fb84a", "#2f9de0", "#3b4fc8", "#8a3fc0"];
const RW = 480;
const RH = 270;
const RAINBOW_SECS = 6;

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, k: number) => {
  const x = hex(a);
  const y = hex(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(",")})`;
};

/** A rainbow, in slow motion from left to right: bright at first, turning to the greys, browns and yellows of the ghost town. */
export function drawRainbow(c: CanvasRenderingContext2D, sec: number) {
  const p = Math.min(1, sec / (RAINBOW_SECS - 0.8));
  // The sky, bright and then dull.
  const sky = c.createLinearGradient(0, 0, 0, RH);
  sky.addColorStop(0, mix("#5fb4ee", "#6d675a", p));
  sky.addColorStop(1, mix("#cfe9fa", "#a99f84", p));
  c.fillStyle = sky;
  c.fillRect(0, 0, RW, RH);
  c.fillStyle = mix("#58a840", "#6e6a4c", p);
  c.fillRect(0, RH - 40, RW, 40);
  const base = RH - 36;
  const cx = RW / 2;
  const thick = 12;
  const reveal = p * RW;
  for (let i = 0; i < 7; i++) {
    const ro = 235 - i * thick;
    const ri = ro - thick;
    for (let x = 0; x < reveal; x += 2) {
      const dx = x - cx;
      if (Math.abs(dx) >= ro) continue;
      const y0 = base - Math.sqrt(ro * ro - dx * dx);
      const y1 = Math.abs(dx) < ri ? base - Math.sqrt(ri * ri - dx * dx) : base;
      // Bright on the left, grimy on the right.
      const g = Math.min(1, Math.max(0, (x / RW) * 1.15));
      c.fillStyle = mix(BRIGHT[i], GRIME[i], g);
      c.fillRect(x, Math.round(y0), 2, Math.ceil(y1 - y0) + 1);
    }
  }
}

function Rainbow({ onDone }: { onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    g.imageSmoothingEnabled = false;
    let raf = 0;
    let last = performance.now();
    let clock = 0;
    let ended = false;
    const tick = (now: number) => {
      clock += Math.min(0.1, (now - last) / 1000);
      last = now;
      drawRainbow(g, Math.min(RAINBOW_SECS, clock));
      if (clock >= RAINBOW_SECS + 0.5 && !ended) {
        ended = true;
        doneRef.current();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black" data-ocid="quest.leprechaun.rainbow" role="img" aria-label="A rainbow that fades to grey over the road to the old town.">
      <canvas ref={ref} width={RW} height={RH} className="w-full" style={{ imageRendering: "pixelated", maxWidth: "min(100vw, calc(100vh * 16 / 9))", aspectRatio: `${RW} / ${RH}` }} />
    </div>,
    document.body,
  );
}

type Step = "greet" | "question" | "declined" | "wrong" | "right" | "rainbow";

/**
 * The leprechaun of the forest (Level 2). "So you want a big pot of gold, ey?"
 * Say yes and he asks the secret question; the right answer ("spoon" or
 * "bubba") opens the way to the ICP ghost town, after a slow rainbow. A wrong
 * answer sends the player back to try again: he stays where he is.
 */
export function QuestLeprechaun({ onPass, onClose }: QuestLeprechaunProps) {
  const [step, setStep] = useState<Step>("greet");
  const [answer, setAnswer] = useState("");
  const portrait = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const ctx = portrait.current?.getContext("2d");
    if (ctx) drawLeprechaunPortrait(ctx);
  }, []);

  const [given, setGiven] = useState<Answer>("spoon");

  const submit = () => {
    const r = rightAnswer(answer);
    if (r) setGiven(r);
    setStep(r ? "right" : "wrong");
  };

  const btn =
    "rounded-lg border border-border bg-background px-3 py-2 text-left hover:bg-muted/60";

  return (
    <div
      className="space-y-3 rounded-lg border border-border bg-card px-3 py-3"
      data-ocid="quest.leprechaun"
    >
      <div className="flex items-center gap-3">
        <canvas
          ref={portrait}
          width={16}
          height={16}
          className="size-16 shrink-0 rounded-lg border border-border bg-muted/40"
          style={{ imageRendering: "pixelated" }}
          role="img"
          aria-label="Leprechaun"
        />
        <div className="min-w-0">
          <p className="font-medium">Leprechaun</p>
          <p className="text-xs text-muted-foreground">Keeper of the gold</p>
        </div>
      </div>

      {step === "greet" && (
        <div className="space-y-2">
          <Typed><p data-ocid="quest.leprechaun.text">So you want a big pot of gold, ey?</p></Typed>
          <div className="grid grid-cols-1 gap-1.5">
            <button type="button" className={btn} onClick={() => setStep("question")} data-ocid="quest.leprechaun.yes">
              Of course!
            </button>
            <button type="button" className={btn} onClick={() => setStep("declined")} data-ocid="quest.leprechaun.no">
              I don't have time for any tricks.
            </button>
          </div>
        </div>
      )}

      {step === "question" && (
        <div className="space-y-2">
          <Typed><p data-ocid="quest.leprechaun.text">Then answer me this: who is cowlevel's best friend?</p></Typed>
          <input
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
            }}
            maxLength={30}
            autoFocus
            placeholder="Your answer"
            data-ocid="quest.leprechaun.answer"
            className="w-full rounded border border-border bg-background px-3 py-2 text-base"
          />
          <button
            type="button"
            onClick={submit}
            disabled={answer.trim() === ""}
            data-ocid="quest.leprechaun.submit"
            className="w-full rounded-lg bg-primary px-3 py-2 text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            Answer
          </button>
        </div>
      )}

      {step === "declined" && (
        <div className="space-y-2">
          <Typed><p data-ocid="quest.leprechaun.text">Suit yourself.</p></Typed>
          <button type="button" className={btn} onClick={() => onClose(false)} data-ocid="quest.leprechaun.leave">
            Back to the quest
          </button>
        </div>
      )}

      {step === "wrong" && (
        <div className="space-y-2">
          <Typed><p data-ocid="quest.leprechaun.text">Incorrect. But you have the tools. If your AI is good enough, tell it to find the answer in the ICP dev forum...</p></Typed>
          <div className="grid grid-cols-1 gap-1.5">
            <button type="button" className={btn} onClick={() => { setAnswer(""); setStep("question"); }} data-ocid="quest.leprechaun.retry">
              Try again
            </button>
            <button type="button" className={btn} onClick={() => onClose(false)} data-ocid="quest.leprechaun.leave_wrong">
              Back to the quest
            </button>
          </div>
        </div>
      )}

      {step === "right" && (
        <Typed cps={SLOW} onDone={(done) => done && window.setTimeout(() => setStep("rainbow"), 900)}>
          <p data-ocid="quest.leprechaun.text">{WELL_DONE[given]}</p>
        </Typed>
      )}

      {step === "rainbow" && <Rainbow onDone={onPass} />}
    </div>
  );
}
