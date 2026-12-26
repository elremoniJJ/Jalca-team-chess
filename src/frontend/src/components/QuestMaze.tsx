import { useEffect, useRef, useState } from "react";
import type { PointerEvent as RPointerEvent } from "react";
import { MazeScene, type MazeHud, type MazeId, VIEW_H, VIEW_W } from "../lib/quest/forum/maze";
import { CanyonFrame, FrameTop } from "./CanyonFrame";
import { DeathScene } from "./DeathScene";

interface QuestMazeProps {
  maze: MazeId;
  /** The distraction has just been picked up (it is the player's to carry now). */
  onPickup: () => void;
  /** The hero walked back out through the entrance, which stays open until the money is picked up. */
  onLeave: () => void;
  /** The way out was reached. */
  onCleared: () => void;
  /** The hero died (a pit, spikes or the ball): the parent takes everything carried and wakes the hero in the ghost town. */
  onDied: (cause: "pit" | "ball" | "spikes") => void;
}

const ARROWS = [
  { k: "up", x: 0, y: -1, label: "▲", cls: "left-1/2 top-0 -translate-x-1/2" },
  { k: "down", x: 0, y: 1, label: "▼", cls: "bottom-0 left-1/2 -translate-x-1/2" },
  { k: "left", x: -1, y: 0, label: "◀", cls: "left-0 top-1/2 -translate-y-1/2" },
  { k: "right", x: 1, y: 0, label: "▶", cls: "right-0 top-1/2 -translate-y-1/2" },
] as const;

/** A maze: walk with the d-pad (which can be dragged to wherever it suits); tap only to choose where to land off a trampoline. Landscape only. */
export function QuestMaze({ maze, onPickup, onLeave, onCleared, onDied }: QuestMazeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<MazeScene | null>(null);
  const cbs = useRef({ onPickup, onLeave });
  cbs.current = { onPickup, onLeave };
  const leftRef = useRef(false);
  const [hud, setHud] = useState<MazeHud | null>(null);
  const [portrait, setPortrait] = useState(() => typeof window !== "undefined" && window.innerHeight > window.innerWidth);
  const portraitRef = useRef(portrait);
  portraitRef.current = portrait;
  const [pad, setPad] = useState({ x: 6, y: 52 });
  const [held, setHeld] = useState<string | null>(null);
  const [, bump] = useState(0);

  useEffect(() => {
    const onSize = () => setPortrait(window.innerHeight > window.innerWidth);
    window.addEventListener("resize", onSize);
    return () => window.removeEventListener("resize", onSize);
  }, []);

  useEffect(() => {
    const scene = new MazeScene(maze);
    sceneRef.current = scene;
    bump((n) => n + 1);
    const g = canvasRef.current?.getContext("2d");
    if (!g) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      scene.paused = portraitRef.current;
      scene.update(dt);
      scene.draw(g);
      if (scene.left && !leftRef.current) {
        leftRef.current = true;
        cbs.current.onLeave();
        return;
      }
      if (scene.justPicked) {
        scene.justPicked = false;
        cbs.current.onPickup();
      }
      acc += dt;
      if (acc > 0.1) {
        acc = 0;
        const next = scene.hud();
        setHud((h) => (h && h.banner === next.banner && h.aim === next.aim && h.dead === next.dead && h.cleared === next.cleared && h.holding === next.holding && h.near === next.near && h.left === next.left ? h : next));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const key = (down: boolean) => (e: KeyboardEvent) => {
      const m: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
      const v = m[e.key];
      if (!v) return;
      e.preventDefault();
      if (down) scene.setDir(v[0], v[1]);
      else scene.setDir(0, 0);
    };
    const kd = key(true);
    const ku = key(false);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
    // biome-ignore lint/correctness/useExhaustiveDependencies: one scene per visit
  }, []);

  const tap = (e: RPointerEvent<HTMLCanvasElement>) => {
    const scene = sceneRef.current;
    const cv = canvasRef.current;
    if (!scene || !cv) return;
    const rect = cv.getBoundingClientRect();
    scene.tap(((e.clientX - rect.left) / rect.width) * VIEW_W + Math.round(scene.cam.x), ((e.clientY - rect.top) / rect.height) * VIEW_H + Math.round(scene.cam.y));
  };
  // Walking is for the d-pad. A tap on the picture only matters while aiming off a trampoline.
  const look = { onPointerUp: tap };

  const press = (k: string, x: number, y: number) => {
    setHeld(k);
    sceneRef.current?.setDir(x, y);
  };
  const release = () => {
    setHeld(null);
    sceneRef.current?.setDir(0, 0);
  };

  // The d-pad can be dragged by its middle.
  const dragPad = useRef<{ id: number; ox: number; oy: number; px: number; py: number } | null>(null);
  const onPadDown = (e: RPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragPad.current = { id: e.pointerId, ox: e.clientX, oy: e.clientY, px: pad.x, py: pad.y };
  };
  const onPadMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = dragPad.current;
    const host = e.currentTarget.parentElement?.parentElement;
    if (!d || d.id !== e.pointerId || !host) return;
    const r = host.getBoundingClientRect();
    setPad({
      x: Math.max(0, Math.min(80, d.px + ((e.clientX - d.ox) / r.width) * 100)),
      y: Math.max(8, Math.min(70, d.py + ((e.clientY - d.oy) / r.height) * 100)),
    });
  };
  const sc = sceneRef.current;

  return (
    <CanyonFrame ratio={VIEW_W / VIEW_H} ocid="quest.maze">
      <canvas
        ref={canvasRef}
        width={VIEW_W}
        height={VIEW_H}
        {...look}
        data-ocid="quest.maze.canvas"
        className="block h-auto w-full touch-none"
        style={{ imageRendering: "pixelated", aspectRatio: `${VIEW_W} / ${VIEW_H}` }}
        role="img"
        aria-label="A maze of stone walls with spikes on top. Use the d-pad to walk."
      />
      <FrameTop>
        <span className="rounded-full border border-white/30 bg-black/50 px-2 py-0.5 text-xs">{sc?.theme.name ?? "Maze"}</span>
        {hud?.holding && <span className="rounded-full border border-amber-200/60 bg-black/50 px-2 py-0.5 text-xs text-amber-100">Carrying: 200 Yoxa coins</span>}
        {hud?.near && !hud.dead && <span className="animate-pulse rounded-full border border-red-300/60 bg-black/50 px-2 py-0.5 text-xs text-red-200">Something is rolling nearby…</span>}
      </FrameTop>
      {hud?.banner && !hud.dead && (
        <div className="pointer-events-none absolute inset-x-0 top-[13%] flex justify-center px-3" data-ocid="quest.maze.banner">
          <p className="max-w-[85%] rounded-lg border border-amber-200/50 bg-stone-950/85 px-3 py-1.5 text-center text-xs text-amber-50 shadow-lg">{hud.banner}</p>
        </div>
      )}
      {/* The d-pad: hold an arrow to walk; drag the middle to move the whole pad. */}
      {!portrait && !hud?.dead && !hud?.cleared && (
        <div className="absolute z-30" style={{ left: `${pad.x}%`, top: `${pad.y}%`, width: "min(22vw, 150px)", aspectRatio: "1 / 1" }} data-ocid="quest.maze.dpad">
          {ARROWS.map((a) => (
            <button
              key={a.k}
              type="button"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                press(a.k, a.x, a.y);
              }}
              onPointerUp={release}
              onPointerCancel={release}
              onContextMenu={(e) => e.preventDefault()}
              data-ocid={`quest.maze.dpad_${a.k}`}
              className={`absolute flex size-[34%] touch-none select-none items-center justify-center rounded-xl border-2 border-white/60 text-lg ${held === a.k ? "bg-amber-200/80 text-black" : "bg-black/45 text-white"} ${a.cls}`}
            >
              {a.label}
            </button>
          ))}
          <div
            onPointerDown={onPadDown}
            onPointerMove={onPadMove}
            onPointerUp={() => {
              dragPad.current = null;
            }}
            className="absolute left-1/2 top-1/2 flex size-[30%] -translate-x-1/2 -translate-y-1/2 touch-none cursor-move items-center justify-center rounded-full border-2 border-white/50 bg-white/20 text-[10px] text-white/80"
            aria-label="Drag to move the d-pad"
          >
            ✥
          </div>
        </div>
      )}
      {hud?.aim && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
          <p className="rounded-full border border-amber-200/60 bg-black/70 px-3 py-1 text-sm text-amber-100">Tap where you want to land</p>
        </div>
      )}
      {hud?.cleared && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 p-3" data-ocid="quest.maze.cleared">
          <div className="max-w-sm rounded-2xl border-4 border-stone-900 bg-amber-50 p-4 text-center text-stone-900 shadow-xl">
            <p className="font-semibold">You are out of the {sc?.theme.name}.</p>
            <p className="mt-1 text-sm">The next maze is still being built. Come back after the next update.</p>
            <button type="button" onClick={onCleared} data-ocid="quest.maze.continue" className="mt-3 rounded-xl border-2 border-stone-900 bg-amber-200 px-4 py-2 text-sm font-semibold">
              Continue
            </button>
          </div>
        </div>
      )}
      {portrait && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/90 p-4 text-center" data-ocid="quest.maze.rotate">
          <p className="text-lg">Turn your tablet sideways to play the mazes.</p>
        </div>
      )}
      {hud?.dead && <DeathScene kind={hud.dead} onDone={() => onDied(hud.dead as "pit" | "ball" | "spikes")} />}
    </CanyonFrame>
  );
}
