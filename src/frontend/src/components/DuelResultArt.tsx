import { useEffect, useRef } from "react";
import { RESULT_H, RESULT_W, type ResultKind, drawResultFrame } from "../lib/quest/forum/result-anim";

/** The short pixel animation at the end of a game against one of the people (a still picture for reduced motion). */
export function DuelResultArt({ result, opponent }: { result: ResultKind; opponent: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (still) {
      drawResultFrame(g, RESULT_W, RESULT_H, 0.3, result, opponent);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      drawResultFrame(g, RESULT_W, RESULT_H, (now - t0) / 1000, result, opponent);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [result, opponent]);
  return (
    <canvas
      ref={ref}
      width={RESULT_W}
      height={RESULT_H}
      className="mx-auto w-full max-w-[384px] rounded-lg border border-border"
      style={{ imageRendering: "pixelated", aspectRatio: `${RESULT_W} / ${RESULT_H}` }}
      data-ocid="quest.forum.result_art"
      aria-hidden="true"
    />
  );
}
