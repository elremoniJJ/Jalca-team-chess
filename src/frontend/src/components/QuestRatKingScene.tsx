import { useEffect, useRef, useState } from "react";
import {
  RAT_KING_SCENES,
  RK_H,
  RK_W,
  type RatKingSceneId,
  drawRatKingScene,
} from "../lib/quest/stage2/ratking-art";
import type { BossSceneButton } from "./QuestBossScene";

interface QuestRatKingSceneProps {
  scene: RatKingSceneId;
  /** Shown after the last line of the conversation. */
  buttons: BossSceneButton[];
}

const FRAME_MS = 100;
const serif = '"IM Fell English","Iowan Old Style",Georgia,serif';

function reducedMotion(): boolean {
  try {
    return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/** A full-screen Rat King picture with a conversation to tap through. */
export function QuestRatKingScene({ scene, buttons }: QuestRatKingSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { title, lines } = RAT_KING_SCENES[scene];
  const [line, setLine] = useState(0);

  useEffect(() => {
    setLine(0);
  }, [scene]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    if (reducedMotion()) {
      drawRatKingScene(ctx, scene, 40);
      return;
    }
    let frame = 0;
    drawRatKingScene(ctx, scene, frame);
    const id = window.setInterval(() => {
      frame += 1;
      drawRatKingScene(ctx, scene, frame);
    }, FRAME_MS);
    return () => window.clearInterval(id);
  }, [scene]);

  const current = lines[Math.min(line, lines.length - 1)];
  const last = line >= lines.length - 1;
  const king = current.who === "Rat King";
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 overflow-y-auto bg-black px-3 py-4 text-white"
      role="dialog"
      aria-label={title}
      data-ocid={`quest.rat_king_scene.${scene}`}
    >
      <canvas
        ref={canvasRef}
        width={RK_W}
        height={RK_H}
        className="w-[min(100%,800px)] rounded-lg border border-white/15"
        style={{ imageRendering: "pixelated", aspectRatio: "16 / 9" }}
        aria-hidden="true"
      />
      <p className="text-2xl" style={{ fontFamily: serif }}>
        {title}
      </p>
      <button
        type="button"
        onClick={() => !last && setLine(line + 1)}
        data-ocid="quest.rat_king_scene.line"
        className={`w-[min(100%,640px)] rounded-lg border px-4 py-3 text-left ${
          king ? "border-red-400/60 bg-red-950/40" : "border-sky-300/60 bg-sky-950/40"
        }`}
        aria-live="polite"
      >
        <span className="block text-sm uppercase tracking-wide opacity-70">{current.who}</span>
        <span className="block text-lg leading-snug sm:text-xl" style={{ fontFamily: serif }}>
          {current.text}
        </span>
        {!last && <span className="mt-1 block text-right text-sm opacity-60">Tap to go on {"▸"}</span>}
      </button>
      {last && (
        <div className="flex flex-wrap justify-center gap-2">
          {buttons.map((b) => (
            <button
              key={b.ocid}
              type="button"
              onClick={b.onClick}
              data-ocid={b.ocid}
              className={
                b.primary
                  ? "rounded-full bg-white px-5 py-2 text-sm font-medium text-black hover:bg-white/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  : "rounded-full border border-white/40 px-5 py-2 text-sm text-white hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              }
            >
              {b.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
