import { blockHeroFx } from "../lib/quest/forum/art";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { emitLimbo, leadsToLimbo } from "../lib/quest/limbo";
import { Limbo } from "./Limbo";
import { DEATH_CAPTION, DEATH_H, DEATH_SKIP_AFTER, DEATH_W, drawDeath, sceneTime, type DeathKind } from "../lib/quest/forum/death-art";

interface DeathSceneProps {
  kind: DeathKind;
  /** The scene has played (or been skipped): the hero wakes in the ghost town. Called once. */
  onDone: () => void;
}

/** A short pixel scene of the hero's death, full screen. Tap to skip it after a second and a half. */
export function DeathScene({ kind, onDone }: DeathSceneProps) {
  // The hero's powers are not shown here.
  useEffect(() => blockHeroFx(), []);
  const ref = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const clock = useRef(0);
  const finished = useRef(false);
  const [canSkip, setCanSkip] = useState(false);
  const [late, setLate] = useState(false);

  const [limbo, setLimbo] = useState(false);
  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    // A death leads to the bus stop of Limbo first; being scared off or carried away does not.
    if (leadsToLimbo(kind)) setLimbo(true);
    else doneRef.current();
  };

  useEffect(() => {
    const cv = ref.current;
    const g = cv?.getContext("2d");
    if (!cv || !g) return;
    let raf = 0;
    let last = performance.now();
    clock.current = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      clock.current += dt;
      drawDeath(g, kind, Math.min(sceneTime(kind), clock.current));
      if (clock.current > DEATH_SKIP_AFTER) setCanSkip(true);
      if (clock.current > (kind === "terror" ? 0.8 : 2.4)) setLate(true);
      if (clock.current >= sceneTime(kind) + 0.4) {
        finish();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

  const cap = DEATH_CAPTION[kind];
  if (limbo) {
    return createPortal(
      <Limbo
        onDone={(r) => {
          emitLimbo(r);
          doneRef.current();
        }}
      />,
      document.body,
    );
  }
  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black"
      data-ocid="quest.death"
      data-kind={kind}
      onPointerDown={() => canSkip && finish()}
      role="img"
      aria-label={`${cap.title}. ${cap.text}`}
    >
      <div className="relative w-full" style={{ maxWidth: "min(100vw, calc(100vh * 16 / 9))", aspectRatio: `${DEATH_W} / ${DEATH_H}` }}>
        <canvas ref={ref} width={DEATH_W} height={DEATH_H} data-ocid="quest.death.canvas" className="h-full w-full" style={{ imageRendering: "pixelated" }} />
        {late && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/55 px-4 py-2 text-center">
            <p className="text-xs font-medium text-red-200">{cap.title}</p>
            <p className="text-xs leading-relaxed text-white/85">{cap.text}</p>
          </div>
        )}
        {canSkip && <p className="pointer-events-none absolute right-2 top-2 rounded-full bg-black/50 px-3 py-1 text-[11px] text-white/70">Tap to skip</p>}
      </div>
    </div>,
    document.body,
  );
}
