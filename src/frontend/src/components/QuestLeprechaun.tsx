import { useEffect, useRef, useState } from "react";
import { Typed } from "./Typewriter";
import { drawLeprechaunPortrait } from "../lib/quest/leprechaun-art";

interface QuestLeprechaunProps {
  /** The player answered correctly: take them to the secret stage. */
  onPass: () => void;
  /** Close the talk panel; `gone` is true when the leprechaun vanishes. */
  onClose: (gone: boolean) => void;
}

/** The secret question, answered by typing one word. */
const ANSWER = "spoon";

function isRight(text: string): boolean {
  const t = text
    .trim()
    .toLowerCase()
    .replace(/[^a-z ]/g, "")
    .replace(/^(a|the) /, "");
  return t === ANSWER;
}

type Step = "greet" | "question" | "declined" | "wrong" | "right";

/**
 * The leprechaun of the forest (Level 2). "So you want a big pot of gold, ey?"
 * Say yes and he asks the secret question; the right answer opens the way to
 * the ICP ghost town. A wrong answer sends him away until the forest is
 * entered again.
 */
export function QuestLeprechaun({ onPass, onClose }: QuestLeprechaunProps) {
  const [step, setStep] = useState<Step>("greet");
  const [answer, setAnswer] = useState("");
  const portrait = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const ctx = portrait.current?.getContext("2d");
    if (ctx) drawLeprechaunPortrait(ctx);
  }, []);

  useEffect(() => {
    if (step !== "right") return;
    const id = window.setTimeout(onPass, 1600);
    return () => window.clearTimeout(id);
  }, [step, onPass]);

  const submit = () => {
    setStep(isRight(answer) ? "right" : "wrong");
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
          <Typed><p data-ocid="quest.leprechaun.text">Then answer me this: who is cow's best friend?</p></Typed>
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
          <Typed><p data-ocid="quest.leprechaun.text">That's incorrect. Come back when you know the answer!</p></Typed>
          <button type="button" className={btn} onClick={() => onClose(true)} data-ocid="quest.leprechaun.gone">
            Back to the quest
          </button>
        </div>
      )}

      {step === "right" && (
        <Typed><p data-ocid="quest.leprechaun.text">
          Ha! Right you are. Hold on to your hat... the road to the old town opens for you!
        </p></Typed>
      )}
    </div>
  );
}
