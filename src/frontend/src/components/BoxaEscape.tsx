import { useEffect, useRef, useState } from "react";
import { ESC_END, EH, EW, drawEscape, escLine } from "../lib/quest/boxa/escape";

const NAMES = { freddy: "Freddy Longarms", hero: "You", phasma: "Phasma" } as const;

/** The pixel film of the climb out of the boxa. */
export function BoxaEscape({ onDone }: { onDone: () => void }) {
  const cv = useRef<HTMLCanvasElement | null>(null);
  const [t, setT] = useState(0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const ended = useRef(false);

  useEffect(() => {
    const g = cv.current?.getContext("2d");
    if (!g) return;
    const t0 = performance.now();
    let raf = 0;
    let shown = -1;
    const frame = (now: number) => {
      const s = (now - t0) / 1000;
      drawEscape(g, s);
      const l = Math.floor(s * 5);
      if (l !== shown) {
        shown = l;
        setT(s);
      }
      if (s >= ESC_END && !ended.current) {
        ended.current = true;
        doneRef.current();
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const line = escLine(t);
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black" data-ocid="quest.boxa.escape">
      <div className="relative w-full" style={{ maxWidth: "min(100vw, calc(100dvh * 16 / 9))", aspectRatio: `${EW} / ${EH}` }}>
        <canvas ref={cv} width={EW} height={EH} className="h-full w-full" style={{ imageRendering: "pixelated" }} data-ocid="quest.boxa.escape_canvas" />
        {line && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-4" data-ocid="quest.boxa.escape_line">
            <p className={`max-w-[34rem] rounded-xl border px-4 py-2 text-sm leading-snug ${line.who === "freddy" ? "border-red-300/60 bg-black/75 text-red-100" : line.who === "phasma" ? "border-slate-200/70 bg-black/75 text-slate-100" : "border-amber-200/60 bg-black/75 text-amber-100"}`}>
              <span className="mr-1 font-semibold">{NAMES[line.who]}:</span>
              {line.text}
            </p>
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            if (ended.current) return;
            ended.current = true;
            doneRef.current();
          }}
          data-ocid="quest.boxa.escape_skip"
          className="absolute right-2 top-2 z-10 rounded-lg border border-white/40 bg-black/50 px-2.5 py-1 text-xs text-white/80 hover:bg-black/70"
        >
          Skip
        </button>
      </div>
    </div>
  );
}
