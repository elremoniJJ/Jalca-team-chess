import { type PointerEvent, useEffect, useReducer, useRef } from "react";
import { drawChase, CY, H, PPU, W } from "../lib/quest/stage2/chase-art";
import {
  type ChaseState,
  newChase,
  setSteer,
  stepChase,
} from "../lib/quest/stage2/chase";

interface QuestBikeChaseProps {
  /** Called with the number of fish scooped up on the way. */
  onWin: (fish: number) => void;
  onLeave: () => void;
}

const TICK_MS = 50;
export function QuestBikeChase({ onWin, onLeave }: QuestBikeChaseProps) {
  const st = useRef<ChaseState>(newChase());
  const ty = useRef(0);
  const tickN = useRef(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [, bump] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    const id = window.setInterval(() => {
      st.current = stepChase(st.current, TICK_MS, Math.random);
      tickN.current += 1;
      ty.current += (st.current.y - ty.current) * 0.12;
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) drawChase(ctx, st.current, ty.current, tickN.current);
      bump();
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const key = (down: boolean) => (e: KeyboardEvent) => {
      const up = e.key === "ArrowUp" || e.key === "w" || e.key === "W";
      const dn = e.key === "ArrowDown" || e.key === "s" || e.key === "S";
      if (!up && !dn) return;
      e.preventDefault();
      st.current = setSteer(st.current, down ? (up ? -1 : 1) : 0);
    };
    const kd = key(true);
    const ku = key(false);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    return () => {
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  }, []);

  // Hold above the bike to steer up, below it to steer down.
  const hold = (e: PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const py = ((e.clientY - box.top) / box.height) * H;
    const bikeY = CY + st.current.y * PPU;
    st.current = setSteer(st.current, Math.abs(py - bikeY) < 6 ? 0 : py < bikeY ? -1 : 1);
  };
  const release = () => {
    st.current = setSteer(st.current, 0);
  };
  const again = () => {
    st.current = newChase();
    ty.current = 0;
    bump();
  };
  const s = st.current;

  return (
    <div className="min-h-screen bg-background px-4 py-6 text-foreground" data-ocid="quest.bike_chase">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-3">
        <header className="space-y-1">
          <h1 className="text-xl font-display font-semibold">2.1 The outfall</h1>
          <p className="text-sm text-muted-foreground">
            Hold above the bike to steer up and below it to steer down (or use the arrow keys). Dodge the debris. Every hit slows you and the truck gains. Popped fish are spells, but scooping one slows you down too.
          </p>
        </header>
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={hold}
          onPointerMove={(e) => e.buttons > 0 && hold(e)}
          onPointerUp={release}
          onPointerCancel={release}
          onPointerLeave={release}
          data-ocid="quest.bike_chase.canvas"
          className="w-full select-none rounded-lg border-2 border-black/60"
          style={{ aspectRatio: `${W} / ${H}`, touchAction: "none", imageRendering: "pixelated" }}
        />
        <p className="min-h-[1.25rem] text-sm" data-ocid="quest.bike_chase.note">
          {s.note}
        </p>
        {(s.phase === "run" || s.phase === "ride" || s.phase === "crash") && (
          <button
            type="button"
            onClick={onLeave}
            data-ocid="quest.bike_chase.leave"
            className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/60"
          >
            Leave the outfall
          </button>
        )}
        {s.phase === "won" && (
          <button
            type="button"
            onClick={() => onWin(s.fish)}
            data-ocid="quest.bike_chase.win"
            className="rounded-lg bg-primary px-3 py-2 text-primary-foreground hover:opacity-90"
          >
            Continue
          </button>
        )}
        {s.phase === "lost" && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={again}
              data-ocid="quest.bike_chase.again"
              className="flex-1 rounded-lg bg-primary px-3 py-2 text-primary-foreground hover:opacity-90"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={onLeave}
              data-ocid="quest.bike_chase.leave_lost"
              className="flex-1 rounded-lg border border-border px-3 py-2 hover:bg-muted/60"
            >
              Leave the outfall
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
