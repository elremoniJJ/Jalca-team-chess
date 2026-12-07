import { useEffect, useRef } from "react";
import {
  SPRITES,
  SPRITE_COLS,
  SPRITE_H,
  SPRITE_PAD_X,
  SPRITE_W,
  type SpriteDef,
} from "../lib/sprites";

/** A short one-off reaction: lose a piece, capture a piece, or cast a spell. */
export type SpriteReaction = "lose" | "kill" | "cast";

interface SpriteProps {
  /** Sprite id from lib/sprites. */
  id: string;
  /** Pixel size of one sprite pixel on screen. */
  scale: number;
  /** A stale player stands still. */
  stale?: boolean;
  /** The move-maker gets a gold glow. */
  mover?: boolean;
  /** Changes when a new reaction should play; `nonce` makes repeats work. */
  reaction?: { type: SpriteReaction; nonce: number } | null;
  className?: string;
}

const TICK_MS = 140;
const LISTENERS = new Set<(tick: number) => void>();
let sharedTick = 0;
let timer: ReturnType<typeof setInterval> | null = null;

// One shared clock drives every sprite on the page.
function subscribe(fn: (tick: number) => void): () => void {
  LISTENERS.add(fn);
  if (timer === null) {
    timer = setInterval(() => {
      sharedTick += 1;
      for (const l of LISTENERS) l(sharedTick);
    }, TICK_MS);
  }
  return () => {
    LISTENERS.delete(fn);
    if (LISTENERS.size === 0 && timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };
}

function frameRows(rows: string[], f: number): string[] {
  const i = rows.length - 3;
  if (f === 1) return rows.filter((_, j) => j !== i);
  if (f === 2) {
    const o = rows.slice();
    o.splice(i, 0, rows[i]);
    return o;
  }
  return rows;
}

function paint(
  canvas: HTMLCanvasElement,
  def: SpriteDef,
  scale: number,
  tick: number,
  phase: number,
  stale: boolean,
  mover: boolean,
  anim: { type: SpriteReaction; t0: number } | null,
): boolean {
  const W = SPRITE_W;
  const H = SPRITE_H;
  let f = 0;
  let dx = 0;
  let dy = 0;
  let tint: string | null = null;
  let spark: number[][] = [];
  let finished = false;
  if (!stale) f = [0, 1, 0, 2][Math.floor((tick + phase) / 4) % 4];
  const t = anim ? tick - anim.t0 : -1;
  if (anim) {
    if (anim.type === "lose") {
      if (t >= 16) finished = true;
      else {
        f = 0;
        dx = [0, -1, 1, -1, 1, -1, 1, 0][t % 8];
        tint = t % 4 < 2 ? "#e5484d" : null;
      }
    } else if (anim.type === "kill") {
      if (t >= 16) finished = true;
      else {
        const J = [0, -2, -4, -5, -6, -5, -4, -2, 0, 0, 0];
        dy = J[Math.min(t, 10)];
        f = t < 4 ? 2 : t >= 8 && t < 11 ? 1 : 0;
        if (t >= 3 && t < 11) spark = [[-7, -3], [8, -4], [-6, -8], [7, -9]];
      }
    } else if (t >= 24) finished = true;
    else {
      f = t < 18 ? 2 : 0;
      dy = t > 3 && t < 18 ? -1 : 0;
      if (t > 2) {
        const r = [[0, -8], [7, -5], [8, 2], [0, 5], [-8, 2], [-7, -5]];
        const k = Math.floor(t / 2) % 6;
        spark = [r[k], r[(k + 2) % 6], r[(k + 4) % 6]];
      }
      tint = t % 6 < 3 ? "#b79cff" : null;
    }
  }
  const rows = frameRows(def.rows, f);
  const h = rows.length;
  const g: (string | null)[][] = [];
  const mask: boolean[][] = [];
  for (let y = 0; y < H; y++) {
    g.push(new Array(W).fill(null));
    mask.push(new Array(W).fill(false));
  }
  const bottom = H - 4 + dy;
  const top = bottom - h + 1;
  for (let r = 0; r < h; r++) {
    const yy = top + r;
    if (yy < 0 || yy >= H) continue;
    const row = rows[r];
    const off = Math.floor((SPRITE_COLS - row.length) / 2);
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === ".") continue;
      const xx = SPRITE_PAD_X + off + c + dx;
      if (xx < 0 || xx >= W) continue;
      g[yy][xx] = tint && ch !== "k" ? tint : (def.pal[ch] ?? "#888888");
      mask[yy][xx] = true;
    }
  }
  const near = (m: boolean[][], x: number, y: number) => {
    for (let j = -1; j <= 1; j++) {
      for (let i = -1; i <= 1; i++) {
        const X = x + i;
        const Y = y + j;
        if (X >= 0 && X < W && Y >= 0 && Y < H && m[Y][X]) return true;
      }
    }
    return false;
  };
  const inner = mask.map((row, y) => row.map((v, x) => !v && near(mask, x, y)));
  const outer = mask.map((row, y) =>
    row.map((v, x) => !v && !inner[y][x] && near(inner, x, y)),
  );
  const g1 = mask.map((row, y) =>
    row.map((v, x) => !v && !inner[y][x] && !outer[y][x] && near(outer, x, y)),
  );
  const g2 = mask.map((row, y) =>
    row.map(
      (v, x) =>
        !v && !inner[y][x] && !outer[y][x] && !g1[y][x] && near(g1, x, y),
    ),
  );
  const ctx = canvas.getContext("2d");
  if (!ctx) return finished;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const px = (x: number, y: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(x * scale, y * scale, scale, scale);
  };
  const pulse = Math.floor(tick / 4) % 2;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (mover) {
        if (g2[y][x]) px(x, y, pulse ? "rgba(255,200,40,0.28)" : "rgba(255,200,40,0.14)");
        else if (g1[y][x]) px(x, y, pulse ? "rgba(255,200,40,0.6)" : "rgba(255,200,40,0.4)");
      }
      if (outer[y][x]) px(x, y, "#16161a");
      else if (inner[y][x]) px(x, y, "#ffffff");
      else if (g[y][x]) px(x, y, g[y][x] as string);
    }
  }
  const cx = SPRITE_PAD_X + 8;
  const cy = bottom - Math.floor(h / 2);
  spark.forEach((p, i) => {
    const x = cx + p[0] + dx;
    const y = cy + p[1] - (anim?.type === "kill" ? dy : 0);
    px(x, y, anim?.type === "cast" ? (i % 2 ? "#b79cff" : "#ffe066") : "#ffe066");
  });
  return finished;
}

/** An animated pixel sprite on a canvas. */
export function Sprite({
  id,
  scale,
  stale = false,
  mover = false,
  reaction = null,
  className,
}: SpriteProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const state = useRef({
    phase: Math.floor(Math.random() * 16),
    anim: null as { type: SpriteReaction; t0: number } | null,
    nonce: -1,
    stale,
    mover,
    id,
    scale,
  });
  state.current.stale = stale;
  state.current.mover = mover;
  state.current.id = id;
  state.current.scale = scale;

  // A new reaction starts on the next tick of the shared clock.
  if (reaction && reaction.nonce !== state.current.nonce) {
    state.current.nonce = reaction.nonce;
    state.current.anim = { type: reaction.type, t0: sharedTick };
  }

  useEffect(() => {
    const draw = (tick: number) => {
      const canvas = ref.current;
      if (!canvas) return;
      const s = state.current;
      const def = SPRITES[s.id] ?? SPRITES.horse;
      const finished = paint(
        canvas,
        def,
        s.scale,
        tick,
        s.phase,
        s.stale,
        s.mover,
        s.anim,
      );
      if (finished) s.anim = null;
    };
    draw(sharedTick);
    return subscribe(draw);
  }, []);

  return (
    <canvas
      ref={ref}
      width={SPRITE_W * scale}
      height={SPRITE_H * scale}
      className={className}
      style={{ imageRendering: "pixelated", maxWidth: "100%", height: "auto" }}
      role="img"
      aria-label={(SPRITES[id] ?? SPRITES.horse).name}
    />
  );
}
