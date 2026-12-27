import { type PointerEvent, useEffect, useMemo, useRef, useState } from "react";
import { BalloonArt, BH, BW, type View } from "../lib/quest/stage2/balloon-art";
import { type BalloonState, type Input, TIER_LABEL, newBalloon, stepBalloon } from "../lib/quest/stage2/balloon";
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

const NONE: Input = { up: false, down: false, left: false, right: false };

/** Level 4.1: fly the hot-air balloon to the landing area on the beach. */
export function QuestBalloon({ onWin, onLeave }: QuestBalloonProps) {
  const [intro, setIntro] = useState(true);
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
            <li>Up fires the burner and climbs (it burns the most propane). Down lets air out and sinks. Let go and the balloon holds its height, burning a little. The higher you are, the more propane it burns.</li>
            <li>Left and right steer sideways. The city lies to the left, the sea to the right, and the beach is the safe way between.</li>
            <li>Winds change with height, and the higher you go the stronger and wilder they get. Forward winds help; backward winds push you back.</li>
            <li>Toggle the view: <b>Side</b> shows height and seagulls with crabs that cut ropes. <b>Top</b> shows the winds, the beach and the landing area. <b>Front</b> shows what is coming, as you would see it from the basket.</li>
            <li>Seagulls can be dodged by moving up or down at the last moment. Skyscrapers and jumping sharks damage the basket.</li>
            <li>Spells float in the air. Catch them with the ropes. The balloon bounces them away and the basket knocks them down.</li>
            <li>Miss the landing area and you must fight the crab-man on the beach. The empty tank over the sea or the city is the end.</li>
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
  const view = useRef<View>("side");
  const [viewUi, setViewUi] = useState<View>("side");
  const [phase, setPhase] = useState<"play" | "end">("play");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const setView = (v: View) => {
    view.current = v;
    setViewUi(v);
  };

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
      else art.draw(g, st.current, view.current);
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
    const keys: Record<string, keyof Input> = {
      ArrowUp: "up", w: "up", W: "up",
      ArrowDown: "down", s: "down", S: "down",
      ArrowLeft: "left", a: "left", A: "left",
      ArrowRight: "right", d: "right", D: "right",
    };
    const down = (e: KeyboardEvent) => {
      const k = keys[e.key];
      if (k) {
        e.preventDefault();
        inp.current[k] = true;
      } else if (e.key === "1") setView("side");
      else if (e.key === "2") setView("top");
      else if (e.key === "3") setView("front");
    };
    const up = (e: KeyboardEvent) => {
      const k = keys[e.key];
      if (k) inp.current[k] = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  const hold = (k: keyof Input) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      inp.current[k] = true;
    },
    onPointerUp: () => {
      inp.current[k] = false;
    },
    onPointerCancel: () => {
      inp.current[k] = false;
    },
    onLostPointerCapture: () => {
      inp.current[k] = false;
    },
  });

  const s = st.current;
  const btn = "flex h-11 w-11 select-none items-center justify-center rounded-lg border border-white/50 bg-black/45 text-lg text-white active:bg-white/30";
  const vbtn = (v: View, text: string) => (
    <button
      key={v}
      type="button"
      onClick={() => setView(v)}
      data-ocid={`quest.balloon.view_${v}`}
      className={`select-none rounded-md border px-3 py-1.5 text-xs font-semibold text-white ${viewUi === v ? "border-amber-300 bg-amber-500/60" : "border-white/50 bg-black/45"}`}
    >
      {text}
    </button>
  );

  return (
    <div className="min-h-screen bg-background px-3 py-4 text-foreground" data-ocid="quest.balloon">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
        <h1 className="text-lg font-display font-semibold">4.1 The hot-air balloon</h1>
        <div className="relative w-full" style={{ aspectRatio: `${BW} / ${BH}` }}>
          <canvas
            ref={canvasRef}
            width={BW}
            height={BH}
            data-ocid="quest.balloon.canvas"
            className="h-full w-full select-none rounded-lg border-2 border-black/60"
            style={{ touchAction: "none", imageRendering: "pixelated" }}
          />
          {phase === "play" && (
            <>
              <div className="absolute bottom-3 left-3 grid grid-cols-3 gap-1" style={{ touchAction: "none" }}>
                <span />
                <button type="button" aria-label="Burner: climb" data-ocid="quest.balloon.up" className={btn} {...hold("up")}>▲</button>
                <span />
                <button type="button" aria-label="Steer left" data-ocid="quest.balloon.left" className={btn} {...hold("left")}>◀</button>
                <button type="button" aria-label="Vent: sink" data-ocid="quest.balloon.down" className={btn} {...hold("down")}>▼</button>
                <button type="button" aria-label="Steer right" data-ocid="quest.balloon.right" className={btn} {...hold("right")}>▶</button>
              </div>
              <div className="absolute bottom-3 right-3 flex flex-col gap-1">
                {vbtn("side", "Side")}
                {vbtn("top", "Top")}
                {vbtn("front", "Front")}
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
