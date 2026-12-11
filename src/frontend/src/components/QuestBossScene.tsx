import { useEffect, useRef } from "react";
import {
  BOSS_H,
  BOSS_W,
  type BossArtId,
  type BossSceneId,
  bossSceneText,
  drawBossScene,
} from "../lib/quest/boss-art";

export interface BossSceneButton {
  label: string;
  onClick: () => void;
  primary?: boolean;
  ocid: string;
}

interface QuestBossSceneProps {
  boss: BossArtId;
  scene: BossSceneId;
  buttons: BossSceneButton[];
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

/** A full-screen picture for one moment of a boss fight. */
export function QuestBossScene({ boss, scene, buttons }: QuestBossSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const text = bossSceneText(boss, scene);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    if (reducedMotion()) {
      drawBossScene(ctx, boss, scene, 14);
      return;
    }
    let frame = 0;
    drawBossScene(ctx, boss, scene, frame);
    const id = window.setInterval(() => {
      frame += 1;
      drawBossScene(ctx, boss, scene, frame);
    }, FRAME_MS);
    return () => window.clearInterval(id);
  }, [boss, scene]);

  const serif = '"IM Fell English","Iowan Old Style",Georgia,serif';
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 overflow-y-auto bg-black px-3 py-4 text-white"
      role="dialog"
      aria-label={text.title}
      data-ocid={`quest.boss_scene.${scene}`}
    >
      <canvas
        ref={canvasRef}
        width={BOSS_W}
        height={BOSS_H}
        className="w-[min(100%,800px)] rounded-lg border border-white/15"
        style={{ imageRendering: "pixelated", aspectRatio: "16 / 9" }}
        aria-hidden="true"
      />
      <p className="text-2xl" style={{ fontFamily: serif }}>
        {text.title}
      </p>
      <p
        className="max-w-[640px] text-center text-lg leading-snug sm:text-xl"
        style={{ fontFamily: serif }}
        aria-live="polite"
      >
        {text.caption}
      </p>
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
    </div>
  );
}
