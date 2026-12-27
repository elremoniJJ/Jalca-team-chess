import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CD_H, CD_W, CRAB_DEATH_SECS, drawCrabDeath } from "../lib/quest/stage2/crab-death";
import { Limbo } from "./Limbo";

interface CrabDeathSceneProps {
  /** The hero has been through the bus stop: start the fight again. Called once. */
  onDone: () => void;
}

/**
 * The Crab-man wins: a short pixel scene (he snips the hero's head off and eats him), then the bus stop of Limbo.
 * Tap to skip after a second and a half.
 */
export function CrabDeathScene({ onDone }: CrabDeathSceneProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const [limbo, setLimbo] = useState(false);
  const [canSkip, setCanSkip] = useState(false);
  const finished = useRef(false);
  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    setLimbo(true);
  };

  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    let raf = 0;
    let last = performance.now();
    let clock = 0;
    const tick = (now: number) => {
      clock += Math.min(0.1, (now - last) / 1000);
      last = now;
      drawCrabDeath(g, Math.min(CRAB_DEATH_SECS, clock));
      if (clock > 1.5) setCanSkip(true);
      if (clock >= CRAB_DEATH_SECS + 0.3) {
        finish();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (limbo) return createPortal(<Limbo onDone={() => doneRef.current()} />, document.body);
  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black"
      data-ocid="quest.crab_death"
      onPointerDown={() => canSkip && finish()}
      role="img"
      aria-label="The Crab-man snips your head off with his claw and eats you."
    >
      <div className="relative w-full" style={{ maxWidth: "min(100vw, calc(100vh * 16 / 9))", aspectRatio: `${CD_W} / ${CD_H}` }}>
        <canvas ref={ref} width={CD_W} height={CD_H} className="h-full w-full" style={{ imageRendering: "pixelated" }} />
        {canSkip && <p className="pointer-events-none absolute right-2 top-2 rounded-full bg-black/50 px-3 py-1 text-[11px] text-white/70">Tap to skip</p>}
      </div>
    </div>,
    document.body,
  );
}
