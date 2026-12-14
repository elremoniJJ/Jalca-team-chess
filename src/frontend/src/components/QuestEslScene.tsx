import { useEffect, useRef, useState } from "react";
import {
  type EslLine,
  HUH_LINES,
  isEslPlayerLine,
  sentence,
} from "../lib/quest/stage2/esl";
import type { BossSceneButton } from "./QuestBossScene";

interface QuestEslSceneProps {
  title: string;
  bossName: string;
  lines: EslLine[];
  /** Draws one frame of the picture. */
  draw: (ctx: CanvasRenderingContext2D, frame: number) => void;
  width: number;
  height: number;
  /** Shown after the last line. */
  buttons: BossSceneButton[];
  ocid: string;
}

const serif = '"IM Fell English","Iowan Old Style",Georgia,serif';

/**
 * A picture with a conversation to tap through. Lines of the player can hold
 * blanks to fill from four words; the player can never fail the exercise.
 */
export function QuestEslScene({ title, bossName, lines, draw, width, height, buttons, ocid }: QuestEslSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [idx, setIdx] = useState(0);
  const [filled, setFilled] = useState<(string | undefined)[]>([]);
  const [wrong, setWrong] = useState<number[][]>([]);
  const [huh, setHuh] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<number | null>(null);
  const [ok, setOk] = useState(false);
  const huhN = useRef(0);
  const drawRef = useRef(draw);
  drawRef.current = draw;

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    let f = 0;
    drawRef.current(ctx, f);
    const id = window.setInterval(() => {
      f += 1;
      drawRef.current(ctx, f);
    }, 100);
    return () => window.clearInterval(id);
  }, []);

  const line = lines[Math.min(idx, lines.length - 1)];
  const last = idx >= lines.length - 1 && !isEslPlayerLine(line);
  const reset = () => {
    setFilled([]);
    setWrong([]);
    setHuh(null);
    setConfirm(null);
    setOk(false);
  };
  const next = () => {
    reset();
    setIdx((i) => i + 1);
  };

  const body = () => {
    if (!isEslPlayerLine(line)) {
      const boss = line.who === "boss";
      return (
        <button
          type="button"
          onClick={() => !last && next()}
          data-ocid={`${ocid}.line`}
          className={`w-[min(100%,640px)] rounded-lg border px-4 py-3 text-left ${
            boss ? "border-green-400/60 bg-green-950/40" : "border-sky-300/60 bg-sky-950/40"
          }`}
          aria-live="polite"
        >
          <span className="block text-sm uppercase tracking-wide opacity-70">{boss ? bossName : "You"}</span>
          <span className="block text-lg leading-snug sm:text-xl" style={{ fontFamily: serif }}>
            {line.text}
          </span>
          {!last && <span className="mt-1 block text-right text-sm opacity-60">Tap to go on {"▸"}</span>}
        </button>
      );
    }
    const n = line.blanks.length;
    const done = line.blanks.every((_, i) => filled[i] != null);
    const pick = (bi: number, o: number) => {
      if (done || confirm !== null || ok || filled[bi] != null) return;
      const blank = line.blanks[bi];
      if (o === blank.answer) {
        const f = [...filled];
        f[bi] = blank.options[o];
        setFilled(f);
        setHuh(null);
      } else {
        const w = [...wrong];
        w[bi] = [...(w[bi] ?? []), o];
        setWrong(w);
        if (w[bi].length >= 2) setConfirm(bi);
        else setHuh(HUH_LINES[huhN.current++ % HUH_LINES.length]);
      }
    };
    const cb = confirm !== null ? confirm : -1;
    return (
      <div className="flex w-[min(100%,640px)] flex-col gap-2">
        <div className="rounded-lg border border-sky-300/60 bg-sky-950/40 px-4 py-3">
          <span className="block text-sm uppercase tracking-wide opacity-70">You</span>
          <span className="block text-lg leading-snug sm:text-xl" style={{ fontFamily: serif }} aria-live="polite">
            {sentence(line, filled)}
          </span>
        </div>
        {(huh || cb >= 0) && (
          <div className="rounded-lg border border-green-400/60 bg-green-950/40 px-4 py-2" aria-live="polite">
            <span className="block text-sm uppercase tracking-wide opacity-70">{bossName}</span>
            <span className="block text-lg" style={{ fontFamily: serif }}>
              {ok ? "Ok." : cb >= 0 ? `Did you mean "${line.blanks[cb].options[line.blanks[cb].answer]}"?` : huh}
            </span>
          </div>
        )}
        {cb >= 0 && !ok && (
          <button
            type="button"
            onClick={() => {
              setOk(true);
              window.setTimeout(() => {
                setFilled((f) => {
                  const g = [...f];
                  g[cb] = line.blanks[cb].options[line.blanks[cb].answer];
                  return g;
                });
                setHuh(null);
                setConfirm(null);
                setOk(false);
              }, 600);
            }}
            data-ocid={`${ocid}.yes`}
            className="rounded-full bg-white px-5 py-2 text-sm font-medium text-black hover:bg-white/90"
          >
            Yes
          </button>
        )}
        {cb < 0 &&
          line.blanks.map((blank, bi) => (
            <div key={bi} className="flex flex-col gap-1">
              {n > 1 && <span className="text-xs uppercase tracking-wide opacity-60">Blank {bi + 1}</span>}
              {filled[bi] != null ? (
                <div className="rounded-lg border border-green-400/50 px-3 py-2 text-lg">{filled[bi]} {"✓"}</div>
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {blank.options.map((opt, o) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => pick(bi, o)}
                      disabled={(wrong[bi] ?? []).includes(o)}
                      data-ocid={`${ocid}.option.${bi + 1}.${o + 1}`}
                      className="rounded-lg border border-white/40 px-3 py-3 text-lg hover:bg-white/10 disabled:opacity-30"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        {done && (
          <button
            type="button"
            onClick={next}
            data-ocid={`${ocid}.continue`}
            className="rounded-full border border-white/40 px-5 py-2 text-sm text-white hover:bg-white/10"
          >
            Say it {"▸"}
          </button>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 overflow-y-auto bg-black px-3 py-4 text-white"
      role="dialog"
      aria-label={title}
      data-ocid={ocid}
    >
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="w-[min(100%,720px)] rounded-lg border border-white/15"
        style={{ imageRendering: "pixelated", aspectRatio: `${width} / ${height}` }}
        aria-hidden="true"
      />
      <p className="text-2xl" style={{ fontFamily: serif }}>
        {title}
      </p>
      {body()}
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
                  ? "rounded-full bg-white px-5 py-2 text-sm font-medium text-black hover:bg-white/90"
                  : "rounded-full border border-white/40 px-5 py-2 text-sm text-white hover:bg-white/10"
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
