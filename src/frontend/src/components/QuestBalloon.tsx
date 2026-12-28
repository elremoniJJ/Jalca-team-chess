import { type PointerEvent, useEffect, useMemo, useRef, useState } from "react";
import { BalloonArt, BH, BW } from "../lib/quest/stage2/balloon-art";
import { type BalloonState, type Input, TIER_LABEL, newBalloon, stepBalloon, tryGrab } from "../lib/quest/stage2/balloon";
import { timeOfDayAt } from "../lib/quest/forum/scene";

export interface BalloonResult {
  /** Landed on the landing area: the crab-man is skipped. */
  landed: boolean;
  /** Tiers (0..4) of the spells the ropes caught. */
  spells: number[];
}

interface QuestBalloonProps {
  onWin: (r: BalloonResult) => void;
  onLeave: () => void;
}

const NONE: Input = { x: 0, y: 0 };

/** Level 4.1: fly the hot-air balloon to the landing area on the beach. */
export function QuestBalloon({ onWin, onLeave }: QuestBalloonProps) {
  const [intro, setIntro] = useState(false);
  const [run, setRun] = useState(0);
  if (intro) {
    return (
      <div className="min-h-screen bg-background px-4 py-6 text-foreground" data-ocid="quest.balloon_intro">
        <div className="mx-auto flex w-full max-w-md flex-col gap-3">
          <h1 className="text-xl font-display font-semibold">4.1 The hot-air balloon</h1>
          <p className="text-sm">
            Jalca Unchained went up the beach in a hot-air balloon, and now you are in another. There is little propane in the tank. Reach the landing area on the beach and come down on it.
          </p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>Use the stick. Push it up to fire the burner and climb (it burns the most propane); push it down to let air out and sink. Let go and the balloon holds its height, burning a little. The further you push, the harder it works, and the higher you are, the more propane it burns.</li>
            <li>Push it left and right to steer sideways. The city lies to the left, the sea to the right, and the beach is the safe way between.</li>
            <li>The air always drifts you forward. Higher up the winds get stronger and wilder, and near the top they can even push you back.</li>
            <li>You look out from the basket. The beach curves round the bay towards the city. The air carries you round the bay at a steady speed, so cutting over the city is a shorter way round, but the skyscrapers are tall and higher air burns more propane.</li>
            <li>The landing area is not marked. Jalca Unchained's balloon went ahead of you: watch for it in the distance, and watch where it comes down.</li>
            <li>You cannot see straight down. When a roof or the water is close below, the edges of the screen glow red.</li>
            <li>Seagulls with crabs aim for the ropes. Dodge them by moving up or down at the last moment: a gull that hits the basket or the balloon is hurt. Skyscrapers and jumping sharks damage the basket.</li>
            <li>Spells float in the air. Fly alongside one and <b>tap it</b> to reach out and grab it. If it is too far, your hand closes on empty air, and the hand needs a moment before it can try again. Hit a spell with the balloon and it bounces away; hit it with the basket and it falls.</li>
            <li>Come down on the beach away from where he landed and you must fight the crab-man. An empty tank over the sea or the city is the end.</li>
          </ul>
          <button type="button" onClick={() => setIntro(false)} data-ocid="quest.balloon.start" className="rounded-lg bg-primary px-3 py-2 text-primary-foreground hover:opacity-90">
            Take off
          </button>
          <button type="button" onClick={onLeave} data-ocid="quest.balloon.leave_intro" className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/60">
            Back
          </button>
        </div>
      </div>
    );
  }
  return <Flight key={run} onWin={onWin} onLeave={onLeave} onAgain={() => setRun((r) => r + 1)} />;
}

function Flight({ onWin, onLeave, onAgain }: QuestBalloonProps & { onAgain: () => void }) {
  const art = useMemo(() => new BalloonArt(timeOfDayAt(new Date())), []);
  const st = useRef<BalloonState>(newBalloon());
  const inp = useRef<Input>({ ...NONE });
  const [phase, setPhase] = useState<"play" | "end">("play");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = canvasRef.current;
    const g = cv?.getContext("2d");
    if (!cv || !g) return;
    let raf = 0;
    let last = performance.now();
    let shown: "play" | "end" = "play";
    const loop = (now: number) => {
      let dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      while (dt > 0) {
        const d = Math.min(dt, 0.025);
        stepBalloon(st.current, d, inp.current);
        art.update(d, st.current);
        dt -= d;
      }
      if (st.current.phase === "end") art.drawEnd(g, st.current);
      else art.draw(g, st.current);
      if (st.current.phase !== shown && st.current.endT > 1.2) {
        shown = st.current.phase;
        setPhase(shown);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [art]);

  useEffect(() => {
    const held = { up: false, down: false, left: false, right: false };
    const sync = () => {
      inp.current = { x: (held.right ? 1 : 0) - (held.left ? 1 : 0), y: (held.up ? 1 : 0) - (held.down ? 1 : 0) };
    };
    const keys: Record<string, keyof typeof held> = {
      ArrowUp: "up", w: "up", W: "up",
      ArrowDown: "down", s: "down", S: "down",
      ArrowLeft: "left", a: "left", A: "left",
      ArrowRight: "right", d: "right", D: "right",
    };
    const down = (e: KeyboardEvent) => {
      const k = keys[e.key];
      if (k) {
        e.preventDefault();
        held[k] = true;
        sync();
      }
    };
    const up = (e: KeyboardEvent) => {
      const k = keys[e.key];
      if (k) {
        held[k] = false;
        sync();
      }
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  // The analog stick, like the one in the mazes: the knob follows the finger inside the base, and how far it is pushed is how hard.
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [pad, setPad] = useState({ x: 3, y: 55 });
  const baseRef = useRef<HTMLDivElement | null>(null);
  const stickId = useRef<number | null>(null);
  const setStick = (e: PointerEvent<HTMLDivElement>) => {
    const el = baseRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const rad = r.width / 2;
    let dx = (e.clientX - (r.left + rad)) / rad;
    let dy = (e.clientY - (r.top + rad)) / rad;
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    setKnob({ x: dx, y: dy });
    // Up on the stick is up in the air.
    inp.current = { x: dx, y: -dy };
  };
  const releaseStick = () => {
    stickId.current = null;
    setKnob({ x: 0, y: 0 });
    inp.current = { ...NONE };
  };
  const dragPad = useRef<{ id: number; ox: number; oy: number; px: number; py: number } | null>(null);
  const onPadDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragPad.current = { id: e.pointerId, ox: e.clientX, oy: e.clientY, px: pad.x, py: pad.y };
  };
  const onPadMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = dragPad.current;
    const host = e.currentTarget.parentElement?.parentElement;
    if (!d || d.id !== e.pointerId || !host) return;
    const r = host.getBoundingClientRect();
    setPad({
      x: Math.max(0, Math.min(80, d.px + ((e.clientX - d.ox) / r.width) * 100)),
      y: Math.max(4, Math.min(62, d.py + ((e.clientY - d.oy) / r.height) * 100)),
    });
  };

  const s = st.current;
  return (
    <div className="min-h-screen bg-background px-3 py-4 text-foreground" data-ocid="quest.balloon">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
        <h1 className="text-lg font-display font-semibold">4.1 The hot-air balloon</h1>
        <div className="relative w-full" style={{ aspectRatio: `${BW} / ${BH}` }}>
          <canvas
            ref={canvasRef}
            width={BW}
            height={BH}
            onPointerDown={(e) => {
              // Tap a spell to reach out and grab it. Too far away, and the hand closes on empty air.
              if (st.current.phase !== "play") return;
              const r = e.currentTarget.getBoundingClientRect();
              const px = ((e.clientX - r.left) / r.width) * BW;
              const py = ((e.clientY - r.top) / r.height) * BH;
              const o = art.pick(st.current, px, py);
              const res = tryGrab(st.current, o);
              if (res !== "busy") art.startReach(px, py, res === "got", o?.tier ?? 0);
            }}
            data-ocid="quest.balloon.canvas"
            className="h-full w-full select-none rounded-lg border-2 border-black/60"
            style={{ touchAction: "none", imageRendering: "pixelated" }}
          />
          {phase === "play" && (
            <>
              <div className="absolute z-30" style={{ left: `${pad.x}%`, top: `${pad.y}%`, width: "min(24vw, 150px)", aspectRatio: "1 / 1" }} data-ocid="quest.balloon.dpad">
                <div
                  ref={baseRef}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    stickId.current = e.pointerId;
                    setStick(e);
                  }}
                  onPointerMove={(e) => {
                    if (stickId.current === e.pointerId) setStick(e);
                  }}
                  onPointerUp={releaseStick}
                  onPointerCancel={releaseStick}
                  onContextMenu={(e) => e.preventDefault()}
                  data-ocid="quest.balloon.stick"
                  className="absolute inset-0 touch-none select-none rounded-full border-2 border-white/50 bg-black/35"
                  aria-label="Balloon stick: up fires the burner, down lets air out, left and right steer. The further you push, the harder."
                >
                  <span className="pointer-events-none absolute left-1/2 top-[6%] -translate-x-1/2 text-xs text-white/50">▲</span>
                  <span className="pointer-events-none absolute bottom-[6%] left-1/2 -translate-x-1/2 text-xs text-white/50">▼</span>
                  <span className="pointer-events-none absolute left-[6%] top-1/2 -translate-y-1/2 text-xs text-white/50">◀</span>
                  <span className="pointer-events-none absolute right-[6%] top-1/2 -translate-y-1/2 text-xs text-white/50">▶</span>
                  <span
                    className="pointer-events-none absolute size-[44%] rounded-full border-2 border-white/70 bg-amber-100/60 shadow-md"
                    style={{ left: `${28 + knob.x * 28}%`, top: `${28 + knob.y * 28}%` }}
                  />
                </div>
                <div
                  onPointerDown={onPadDown}
                  onPointerMove={onPadMove}
                  onPointerUp={() => {
                    dragPad.current = null;
                  }}
                  className="absolute -right-2 -top-2 flex size-8 touch-none cursor-move items-center justify-center rounded-full border-2 border-white/60 bg-black/60 text-xs text-white/90"
                  aria-label="Drag to move the stick"
                >
                  ✥
                </div>
              </div>
            </>
          )}
          {phase === "end" && (
            <div className="absolute inset-x-0 bottom-3 flex flex-col items-center gap-2 px-3">
              <p className="rounded bg-black/60 px-3 py-1 text-center text-sm text-white" data-ocid="quest.balloon.end_note">
                {s.endNote}
                {s.caught.length > 0 && ` Spells caught: ${s.caught.map((t) => TIER_LABEL[t]).join(", ")}.`}
              </p>
              <div className="flex gap-2">
                {s.end === "landed" || s.end === "missed" ? (
                  <button
                    type="button"
                    onClick={() => onWin({ landed: s.end === "landed", spells: [...s.caught] })}
                    data-ocid="quest.balloon.win"
                    className="rounded-lg bg-primary px-4 py-2 text-primary-foreground hover:opacity-90"
                  >
                    Continue
                  </button>
                ) : (
                  <button type="button" onClick={onAgain} data-ocid="quest.balloon.again" className="rounded-lg bg-primary px-4 py-2 text-primary-foreground hover:opacity-90">
                    Fly again
                  </button>
                )}
                <button type="button" onClick={onLeave} data-ocid="quest.balloon.leave_end" className="rounded-lg border border-white/60 bg-black/50 px-4 py-2 text-white hover:bg-black/70">
                  Leave the balloon
                </button>
              </div>
            </div>
          )}
        </div>
        {phase === "play" && (
          <button type="button" onClick={onLeave} data-ocid="quest.balloon.leave" className="self-start rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/60">
            Leave the balloon
          </button>
        )}
      </div>
    </div>
  );
}
