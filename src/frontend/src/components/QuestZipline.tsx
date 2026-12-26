import { useEffect, useMemo, useRef, useState } from "react";
import type { DistractionId } from "../lib/quest/distractions";
import { blockHeroFx } from "../lib/quest/forum/art";
import { TOTAL_S, RIDE_S, ZH, ZW, ZiplineScene } from "../lib/quest/forum/zipline-art";
import { timeOfDayAt } from "../lib/quest/forum/scene";
import { CanyonFrame, FrameBottom, FrameTop } from "./CanyonFrame";

interface QuestZiplineProps {
  carrying?: DistractionId | null;
  onDone: () => void;
}

const CAPTIONS: [number, string][] = [
  [1.5, "The line hums. The Armillaria glows behind you."],
  [7, "Below you, the five mazes shrink to hedges."],
  [13, "The Bear Hills roll by. A bear waves."],
  [18.5, "The canyon road, and a snake sunning itself."],
  [22.5, "Lamps are lit in the ghost town."],
  [RIDE_S + 1.4, "WebTree's shop. You made it home."],
];

/** The zipline ride home from the Armillaria to WebTree's shop. A tap anywhere skips it. */
export function QuestZipline({ carrying = null, onDone }: QuestZiplineProps) {
  useEffect(() => blockHeroFx(), []);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scene = useMemo(() => new ZiplineScene(timeOfDayAt(new Date()), carrying), [carrying]);
  const [caption, setCaption] = useState("");
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const cv = canvasRef.current;
    const g = cv?.getContext("2d");
    if (!cv || !g) return;
    let raf = 0;
    let last = performance.now();
    let cap = "";
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      scene.update(dt);
      scene.draw(g);
      let c = "";
      for (const [t, s] of CAPTIONS) if (scene.clock >= t && scene.clock < t + 4.6) c = s;
      if (c !== cap) {
        cap = c;
        setCaption(c);
      }
      if (scene.done) {
        doneRef.current();
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [scene]);

  return (
    <CanyonFrame ratio={ZW / ZH} ocid="quest.zipline" z={55}>
      <canvas
        ref={canvasRef}
        width={ZW}
        height={ZH}
        onPointerDown={() => scene.skip()}
        className="block w-full touch-none"
        style={{ imageRendering: "pixelated" }}
        data-ocid="quest.zipline.view"
        aria-label="You ride a zipline home over the mazes, the Bear Hills, the canyon and the ghost town to WebTree's shop. Tap to skip."
      />
      <FrameTop>
        <span className="rounded-full border border-white/30 bg-black/40 px-2 py-0.5 text-xs">The zipline home</span>
        <button type="button" onClick={() => scene.skip()} className="rounded-full border border-white/30 bg-black/40 px-2 py-0.5 text-xs" data-ocid="quest.zipline.skip">
          Tap to skip
        </button>
      </FrameTop>
      {caption && (
        <FrameBottom>
          <div className="flex justify-center">
            <p className="pointer-events-none rounded-full border border-amber-200/50 bg-black/70 px-3 py-1 text-xs text-amber-100" data-ocid="quest.zipline.caption">
              {caption}
            </p>
          </div>
        </FrameBottom>
      )}
    </CanyonFrame>
  );
}
void TOTAL_S;
