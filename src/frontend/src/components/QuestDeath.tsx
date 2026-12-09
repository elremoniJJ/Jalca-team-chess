import { useEffect, useRef } from "react";
import {
  DEATH_H,
  DEATH_W,
  type DeathCause,
  deathCaption,
  drawDeathScene,
} from "../lib/quest/death-art";

interface QuestDeathProps {
  cause: DeathCause;
  /** The level the player goes back to. */
  backTo: number;
  onDone: () => void;
}

const FRAME_MS = 100;

function reducedMotion(): boolean {
  try {
    return (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  } catch {
    return false;
  }
}

/**
 * The death scene: the player lying on the ground and what finished them.
 * Only after the button (or Enter) does the player return to the start of the
 * previous level.
 */
export function QuestDeath({ cause, backTo, onDone }: QuestDeathProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    if (reducedMotion()) {
      drawDeathScene(ctx, cause, 12);
      return;
    }
    let frame = 0;
    drawDeathScene(ctx, cause, frame);
    const id = window.setInterval(() => {
      frame += 1;
      drawDeathScene(ctx, cause, frame);
    }, FRAME_MS);
    return () => window.clearInterval(id);
  }, [cause]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        if ((e.target as HTMLElement | null)?.tagName === "BUTTON") return;
        e.preventDefault();
        doneRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black px-3 text-white"
      role="dialog"
      aria-label="You were defeated"
      data-ocid="quest.death"
    >
      <canvas
        ref={canvasRef}
        width={DEATH_W}
        height={DEATH_H}
        data-ocid="quest.death.canvas"
        className="w-[min(100%,800px)] rounded-lg border border-white/15"
        style={{ imageRendering: "pixelated", aspectRatio: "16 / 9" }}
        aria-hidden="true"
      />
      <p
        className="text-2xl"
        style={{ fontFamily: '"IM Fell English","Iowan Old Style",Georgia,serif' }}
      >
        You were defeated.
      </p>
      <p
        className="max-w-[640px] text-center text-lg leading-snug sm:text-xl"
        style={{ fontFamily: '"IM Fell English","Iowan Old Style",Georgia,serif' }}
        data-ocid="quest.death.caption"
        aria-live="polite"
      >
        {deathCaption(cause)}
      </p>
      <button
        type="button"
        onClick={() => doneRef.current()}
        data-ocid="quest.death.continue"
        className="rounded-full bg-white px-5 py-2 text-sm font-medium text-black hover:bg-white/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        Go back to level {backTo}
      </button>
    </div>
  );
}
