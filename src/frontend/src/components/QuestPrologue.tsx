import { useEffect, useRef, useState } from "react";
import { PROLOGUE } from "../lib/quest/intro-script";
import {
  SCENE_H,
  SCENE_W,
  drawPrologueScene,
} from "../lib/quest/prologue-art";

/**
 * The Quest prologue: four animated pixel scenes with a caption each. A tap,
 * Enter or the Next button moves on; Skip (or Escape) leaves at any time.
 */
export interface QuestPrologueProps {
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

export function QuestPrologue({ onDone }: QuestPrologueProps) {
  const [index, setIndex] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frame = useRef(0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const scene = PROLOGUE[index];
  const last = index === PROLOGUE.length - 1;

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    frame.current = 0;
    if (reducedMotion()) {
      // One still frame, away from any lightning flash.
      drawPrologueScene(ctx, scene.id, 12);
      return;
    }
    drawPrologueScene(ctx, scene.id, 0);
    const id = window.setInterval(() => {
      frame.current += 1;
      drawPrologueScene(ctx, scene.id, frame.current);
    }, FRAME_MS);
    return () => window.clearInterval(id);
  }, [scene.id]);

  const next = () => {
    if (index >= PROLOGUE.length - 1) doneRef.current();
    else setIndex(index + 1);
  };
  const nextRef = useRef(next);
  nextRef.current = next;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        doneRef.current();
        return;
      }
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
        if ((e.target as HTMLElement | null)?.tagName === "BUTTON") return;
        e.preventDefault();
        nextRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black px-3 text-white"
      role="dialog"
      aria-label="The story so far"
      data-ocid="quest.prologue"
    >
      <button
        type="button"
        onClick={() => doneRef.current()}
        data-ocid="quest.prologue.skip"
        className="absolute right-3 top-3 rounded-full border border-white/30 bg-black/60 px-3 py-1.5 text-sm text-white/80 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        style={{ top: "max(12px, env(safe-area-inset-top, 0px))" }}
      >
        Skip
      </button>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: Enter and Space are handled on the window */}
      <canvas
        ref={canvasRef}
        width={SCENE_W}
        height={SCENE_H}
        onClick={next}
        data-ocid="quest.prologue.canvas"
        className="w-[min(100%,800px)] cursor-pointer rounded-lg border border-white/15"
        style={{ imageRendering: "pixelated", aspectRatio: "16 / 9" }}
        aria-hidden="true"
      />
      <p
        key={scene.id}
        className="max-w-[640px] text-center text-lg leading-snug sm:text-xl"
        style={{ fontFamily: '"IM Fell English","Iowan Old Style",Georgia,serif' }}
        data-ocid="quest.prologue.caption"
        aria-live="polite"
      >
        {scene.caption}
      </p>
      <div className="flex items-center gap-4">
        <span className="flex gap-1.5" aria-hidden="true">
          {PROLOGUE.map((s, i) => (
            <span
              key={s.id}
              className={`size-2 rounded-full ${i === index ? "bg-white" : "bg-white/30"}`}
            />
          ))}
        </span>
        <button
          type="button"
          onClick={next}
          data-ocid="quest.prologue.next"
          className="rounded-full bg-white px-5 py-2 text-sm font-medium text-black hover:bg-white/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          {last ? "Begin" : "Next"}
        </button>
      </div>
    </div>
  );
}
