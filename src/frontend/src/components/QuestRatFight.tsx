import { type MouseEvent, useEffect, useReducer, useRef } from "react";
import {
  BITE_MS,
  COLS,
  DAZE_MS,
  EXIT,
  FLY_MS,
  PIPES,
  ROWS,
  START_HP,
  type Rat,
  type SewerState,
  isFloor,
  newSewer,
  stepSewer,
  tapTile,
} from "../lib/quest/stage2/sewer";

interface QuestRatFightProps {
  /** The sewer is crossed: the number of rat tails the player holds. */
  onWin: (tails: number) => void;
  onLeave: () => void;
}

const TICK_MS = 50;
const VIEW_COLS = 15;
const VIEW_ROWS = 9;
const T = 48;
const W = VIEW_COLS * T;
const H = VIEW_ROWS * T;

function drawRat(ctx: CanvasRenderingContext2D, rat: Rat, x: number, y: number, lift: number) {
  const bald = rat.phase === "bald";
  const dazed = rat.phase === "dazed";
  const cx = x + T / 2;
  const cy = y + T / 2 - lift;
  ctx.save();
  ctx.translate(cx, cy);
  if (rat.phase === "flying") ctx.rotate((rat.t / FLY_MS) * Math.PI * 4);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#2b2622";
  if (!bald) {
    ctx.strokeStyle = "#e8a0a8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, 4);
    ctx.quadraticCurveTo(-24, 2, -20, -10);
    ctx.stroke();
    ctx.strokeStyle = "#2b2622";
    ctx.lineWidth = 2;
  }
  ctx.fillStyle = bald ? "#c7b8ab" : "#8d8378";
  ctx.beginPath();
  ctx.ellipse(-2, 4, 14, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(11, 1, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#e8a0a8";
  ctx.beginPath();
  ctx.arc(8, -7, 4, 0, Math.PI * 2);
  ctx.arc(15, -6, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = dazed ? "#ffffff" : "#c1121f";
  ctx.beginPath();
  ctx.arc(14, 0, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2b2622";
  ctx.beginPath();
  ctx.arc(19, 3, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (dazed) {
    ctx.fillStyle = "#facc15";
    const a = rat.t / 150;
    for (let i = 0; i < 3; i++) {
      const ang = a + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * 14, y + 4 + Math.sin(ang) * 3, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function draw(ctx: CanvasRenderingContext2D, s: SewerState) {
  // The camera follows the player and stops at the edges of the map.
  const camC = Math.max(0, Math.min(COLS - VIEW_COLS, s.pc - Math.floor(VIEW_COLS / 2)));
  const camR = Math.max(0, Math.min(ROWS - VIEW_ROWS, s.pr - Math.floor(VIEW_ROWS / 2)));
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#1a2019";
  ctx.fillRect(0, 0, W, H);
  for (let vr = 0; vr < VIEW_ROWS; vr++) {
    for (let vc = 0; vc < VIEW_COLS; vc++) {
      const c = camC + vc;
      const r = camR + vr;
      const x = vc * T;
      const y = vr * T;
      if (isFloor(c, r)) {
        ctx.fillStyle = (c + r) % 2 === 0 ? "#566358" : "#4d5a50";
        ctx.fillRect(x, y, T, T);
        ctx.strokeStyle = "rgba(0,0,0,0.25)";
        ctx.strokeRect(x + 0.5, y + 0.5, T - 1, T - 1);
        if ((c * 7 + r * 13) % 11 === 0) {
          ctx.fillStyle = "rgba(90,140,60,0.45)";
          ctx.beginPath();
          ctx.ellipse(x + T * 0.5, y + T * 0.6, T * 0.28, T * 0.14, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        const nearFloor = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => isFloor(c + dx, r + dy));
        if (nearFloor) {
          ctx.fillStyle = "#6b3f33";
          ctx.fillRect(x, y, T, T);
          ctx.strokeStyle = "#3a211b";
          for (let b = 0; b < 3; b++) {
            ctx.beginPath();
            ctx.moveTo(x, y + (b * T) / 3);
            ctx.lineTo(x + T, y + (b * T) / 3);
            ctx.stroke();
            const off = b % 2 === 0 ? 0 : T / 4;
            ctx.beginPath();
            ctx.moveTo(x + off + T / 4, y + (b * T) / 3);
            ctx.lineTo(x + off + T / 4, y + ((b + 1) * T) / 3);
            ctx.moveTo(x + off + (3 * T) / 4, y + (b * T) / 3);
            ctx.lineTo(x + off + (3 * T) / 4, y + ((b + 1) * T) / 3);
            ctx.stroke();
          }
        }
      }
    }
  }
  // Pipes the rats come out of, and the exit.
  for (const [c, r] of PIPES) {
    const x = (c - camC) * T;
    const y = (r - camR) * T;
    if (x < -T || y < -T || x > W || y > H) continue;
    ctx.fillStyle = "#0d110d";
    ctx.beginPath();
    ctx.arc(x + T / 2, y + T / 2, T * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#7a7f7a";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.lineWidth = 2;
  }
  {
    const x = (EXIT[0] - camC) * T;
    const y = (EXIT[1] - camR) * T;
    ctx.fillStyle = "rgba(250, 230, 120, 0.85)";
    ctx.fillRect(x, y, T, T);
    ctx.fillStyle = "#3a3200";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("EXIT", x + T / 2, y + T / 2 + 5);
  }
  // Rats.
  for (const rat of s.rats) {
    let c = rat.c;
    let r = rat.r;
    let lift = 0;
    if (rat.phase === "flying") {
      const k = Math.min(1, rat.t / FLY_MS);
      c = rat.fromC + (rat.c - rat.fromC) * k;
      r = rat.fromR + (rat.r - rat.fromR) * k;
      lift = Math.sin(k * Math.PI) * 26;
    }
    const x = (c - camC) * T;
    const y = (r - camR) * T;
    if (x < -T || y < -T || x > W || y > H) continue;
    drawRat(ctx, rat, x, y, lift);
    if (rat.phase === "chase" && rat.bite > 0) {
      ctx.fillStyle = "#7f1d1d";
      ctx.fillRect(x + 6, y - 2, T - 12, 5);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(x + 6, y - 2, ((T - 12) * rat.bite) / BITE_MS, 5);
    }
    if (rat.phase === "dazed") {
      ctx.fillStyle = "#7a5b00";
      ctx.fillRect(x + 6, y - 2, T - 12, 5);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(x + 6, y - 2, ((T - 12) * (DAZE_MS - rat.t)) / DAZE_MS, 5);
    }
  }
  // The player: the same pixel sprite as in Stage 1 (see `person` in
  // lib/quest/draw.ts), scaled up from its 16-pixel tile to the tile size here.
  {
    const k = T / 16;
    const ox = (s.pc - camC) * T;
    const oy = (s.pr - camR) * T;
    const bob = (Math.floor(performance.now() / 140) >> 1) % 4 < 2 ? 0 : -1;
    const px = (x: number, y: number, w: number, h: number, col: string) => {
      ctx.fillStyle = col;
      ctx.fillRect(ox + (2 + x) * k, oy + (1 + y + bob) * k, w * k, h * k);
    };
    ctx.fillStyle = "rgba(80,160,255,.35)";
    ctx.fillRect(ox + k, oy + 14 * k, 14 * k, 2 * k);
    px(2, 13, 8, 2, "rgba(0,0,0,.25)");
    px(1, 0, 10, 14, "#ffffff");
    px(3, 1, 6, 5, "#f1c9a0");
    px(3, 0, 6, 2, "#2a2a2a");
    px(4, 3, 1, 1, "#222222");
    px(7, 3, 1, 1, "#222222");
    px(3, 6, 6, 5, "#2b6cc4");
    px(3, 6, 6, 1, "rgba(255,255,255,.25)");
    px(3, 11, 2, 3, "#3a3040");
    px(7, 11, 2, 3, "#3a3040");
  }
}

export function QuestRatFight({ onWin, onLeave }: QuestRatFightProps) {
  const st = useRef<SewerState>(newSewer());
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [, bump] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    const id = window.setInterval(() => {
      st.current = stepSewer(st.current, TICK_MS, Math.random);
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) draw(ctx, st.current);
      bump();
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, []);

  const onTap = (e: MouseEvent<HTMLCanvasElement>) => {
    const cv = canvasRef.current;
    if (!cv) return;
    const box = cv.getBoundingClientRect();
    const s = st.current;
    const camC = Math.max(0, Math.min(COLS - VIEW_COLS, s.pc - Math.floor(VIEW_COLS / 2)));
    const camR = Math.max(0, Math.min(ROWS - VIEW_ROWS, s.pr - Math.floor(VIEW_ROWS / 2)));
    const c = camC + Math.floor(((e.clientX - box.left) / box.width) * VIEW_COLS);
    const r = camR + Math.floor(((e.clientY - box.top) / box.height) * VIEW_ROWS);
    st.current = tapTile(s, c, r);
  };

  const again = () => {
    st.current = newSewer();
    bump();
  };
  const s = st.current;

  return (
    <div className="min-h-screen bg-background px-4 py-6 text-foreground" data-ocid="quest.rat_fight">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-3">
        <header className="space-y-1">
          <h1 className="text-xl font-display font-semibold">1.1 The sewer</h1>
          <p className="text-sm text-muted-foreground">
            Tap the floor to walk to the exit. Tap a rat beside you to kick it, then tap it again to pull its tail.
          </p>
        </header>
        <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm">
          <span data-ocid="quest.rat_fight.hp" aria-label={`${s.hp} hearts`}>
            {Array.from({ length: START_HP }, (_, i) => (i < s.hp ? "❤️" : "\u{1F5A4}")).join(" ")}
          </span>
          <span data-ocid="quest.rat_fight.tails">Rat tails: {s.tails}</span>
        </div>
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onClick={onTap}
          data-ocid="quest.rat_fight.canvas"
          className="w-full select-none rounded-lg border-2 border-black/60"
          style={{ aspectRatio: `${VIEW_COLS} / ${VIEW_ROWS}`, touchAction: "manipulation" }}
        />
        <p className="min-h-[1.25rem] text-sm" data-ocid="quest.rat_fight.note">
          {s.note}
        </p>
        {s.status === "playing" && (
          <button
            type="button"
            onClick={onLeave}
            data-ocid="quest.rat_fight.leave"
            className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/60"
          >
            Leave the sewer
          </button>
        )}
        {s.status === "won" && (
          <button
            type="button"
            onClick={() => onWin(s.tails)}
            data-ocid="quest.rat_fight.win"
            className="rounded-lg bg-primary px-3 py-2 text-primary-foreground hover:opacity-90"
          >
            Continue
          </button>
        )}
        {s.status === "lost" && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={again}
              data-ocid="quest.rat_fight.again"
              className="flex-1 rounded-lg bg-primary px-3 py-2 text-primary-foreground hover:opacity-90"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={onLeave}
              data-ocid="quest.rat_fight.leave_lost"
              className="flex-1 rounded-lg border border-border px-3 py-2 hover:bg-muted/60"
            >
              Leave the sewer
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
