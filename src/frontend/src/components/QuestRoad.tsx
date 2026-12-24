import { type PointerEvent, useEffect, useReducer, useRef, useState } from "react";
import { COLS, LIVES, ROWS, hop, newRoad, stepRoad, type RoadState } from "../lib/quest/stage2/road";
import { RH, RW, drawRoad, drawRoadIntro } from "../lib/quest/stage2/road-art";
import { ROAD_INTRO } from "../lib/quest/stage2/esl";
import { QuestEslScene } from "./QuestEslScene";
import { HeartRow } from "./Hearts";

interface QuestRoadProps {
  /** Called with the number of parcels (spells) grabbed on the way. */
  onWin: (parcels: number) => void;
  onLeave: () => void;
}

const TICK_MS = 50;

/** Level 3.1: cross the road at dusk, with parcels towed by the traffic. */
export function QuestRoad({ onWin, onLeave }: QuestRoadProps) {
  const [intro, setIntro] = useState(true);
  if (intro) {
    return (
      <QuestEslScene
        title="The roadside"
        bossName="The slime"
        lines={ROAD_INTRO}
        draw={(ctx, f) => drawRoadIntro(ctx, f)}
        width={480}
        height={270}
        buttons={[{ label: "Start crossing", ocid: "quest.road.start", primary: true, onClick: () => setIntro(false) }]}
        ocid="quest.road_intro"
      />
    );
  }
  return <Crossing onWin={onWin} onLeave={onLeave} />;
}

function Crossing({ onWin, onLeave }: QuestRoadProps) {
  const st = useRef<RoadState>(newRoad(Math.random));
  const vis = useRef({ x: st.current.col, y: st.current.row });
  const tickN = useRef(0);
  const down = useRef<{ x: number; y: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [, bump] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    const id = window.setInterval(() => {
      st.current = stepRoad(st.current, TICK_MS);
      tickN.current += 1;
      const s = st.current;
      vis.current.x += (s.col - vis.current.x) * 0.6;
      vis.current.y += (s.row - vis.current.y) * 0.6;
      if (s.phase === "hit" && s.pt < TICK_MS) {
        vis.current = { x: s.col, y: s.row };
      }
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) drawRoad(ctx, s, vis.current.x, vis.current.y, tickN.current);
      bump();
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, []);

  const go = (dc: number, dr: number) => {
    st.current = hop(st.current, dc, dr);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key;
      const m: Record<string, [number, number]> = {
        ArrowUp: [0, 1], w: [0, 1], W: [0, 1],
        ArrowDown: [0, -1], s: [0, -1], S: [0, -1],
        ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
        ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
      };
      const d = m[k];
      if (!d) return;
      e.preventDefault();
      go(d[0], d[1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // A swipe hops that way; a tap hops towards the tapped spot.
  const onDown = (e: PointerEvent<HTMLCanvasElement>) => {
    down.current = { x: e.clientX, y: e.clientY };
  };
  const onUp = (e: PointerEvent<HTMLCanvasElement>) => {
    const d = down.current;
    down.current = null;
    if (!d) return;
    let dx = e.clientX - d.x;
    let dy = e.clientY - d.y;
    if (Math.hypot(dx, dy) < 18) {
      const box = e.currentTarget.getBoundingClientRect();
      const tx = ((e.clientX - box.left) / box.width) * COLS;
      const ty = ROWS - ((e.clientY - box.top) / box.height) * ROWS;
      const s = st.current;
      dx = tx - (s.col + 0.5);
      dy = -(ty - (s.row + 0.5));
      // Taps are read in squares, so the vertical sign matches the swipe sign.
    }
    if (Math.abs(dx) > Math.abs(dy)) go(dx > 0 ? 1 : -1, 0);
    else go(0, dy < 0 ? 1 : -1);
  };

  const again = () => {
    st.current = newRoad(Math.random);
    vis.current = { x: st.current.col, y: st.current.row };
  };
  const s = st.current;

  return (
    <div className="min-h-screen bg-background px-4 py-6 text-foreground" data-ocid="quest.road">
      <div className="mx-auto flex w-full max-w-md flex-col gap-3">
        <header className="space-y-1">
          <h1 className="text-xl font-display font-semibold">3.1 The road</h1>
          <p className="text-sm text-muted-foreground">
            Swipe or tap to hop across the road (or use the arrow keys). Wait for a gap in the traffic. Grab the glowing parcels towed behind the vehicles: each one is a spell. You have {LIVES} lives.
          </p>
        </header>
        <div className="flex items-center justify-between text-sm" data-ocid="quest.road.status">
          <span aria-label={`${s.lives} lives`}><HeartRow hp={s.lives} max={LIVES} className="text-sm" /></span>
          <span>Parcels: {s.spells}</span>
        </div>
        <canvas
          ref={canvasRef}
          width={RW}
          height={RH}
          onPointerDown={onDown}
          onPointerUp={onUp}
          onPointerCancel={() => (down.current = null)}
          data-ocid="quest.road.canvas"
          className="w-full select-none rounded-lg border-2 border-black/60"
          style={{ aspectRatio: `${RW} / ${RH}`, touchAction: "none", imageRendering: "pixelated" }}
        />
        <p className="min-h-[1.25rem] text-sm" data-ocid="quest.road.note" aria-live="polite">
          {s.note}
        </p>
        {(s.phase === "play" || s.phase === "hit") && (
          <button
            type="button"
            onClick={onLeave}
            data-ocid="quest.road.leave"
            className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/60"
          >
            Leave the road
          </button>
        )}
        {s.phase === "won" && (
          <button
            type="button"
            onClick={() => onWin(s.spells)}
            data-ocid="quest.road.win"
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
              data-ocid="quest.road.again"
              className="flex-1 rounded-lg bg-primary px-3 py-2 text-primary-foreground hover:opacity-90"
            >
              Cross again
            </button>
            <button
              type="button"
              onClick={onLeave}
              data-ocid="quest.road.leave_lost"
              className="flex-1 rounded-lg border border-border px-3 py-2 hover:bg-muted/60"
            >
              Leave the road
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
