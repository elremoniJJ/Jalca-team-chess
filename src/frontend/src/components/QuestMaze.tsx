import { blockHeroFx } from "../lib/quest/forum/art";
import { useEffect, useRef, useState } from "react";
import type { PointerEvent as RPointerEvent } from "react";
import { DISTRACTION_INFO, type DistractionId } from "../lib/quest/distractions";
import { BagButton, useBagScreen } from "./InventoryBag";
import type { MutableRefObject } from "react";
import { MAZE_ORDER, MazeScene, type MazeHud, type MazeId, VIEW_H, VIEW_W } from "../lib/quest/forum/maze";
import { CanyonFrame, FrameTop } from "./CanyonFrame";
import { DeathScene } from "./DeathScene";
import type { DeathKind } from "../lib/quest/forum/death-art";

interface QuestMazeProps {
  maze: MazeId;
  /** Came in from an earlier maze: the way back is shut from the start. */
  entered?: boolean;
  /** What the player carries when the maze begins (null if nothing). */
  carrying: DistractionId | null;
  /** The distraction has just been picked up (it is the player's to carry now). */
  onPickup: (id: DistractionId) => void;
  /** The hero walked back out through the entrance, which stays open until the money is picked up. */
  onLeave: () => void;
  /** The way out was reached. */
  onCleared: () => void;
  /** The hero died (a pit, spikes or the ball): the parent takes everything carried and wakes the hero in the ghost town. */
  onDied: (cause: "pit" | "ball" | "spikes") => void;
  /** The bag is open: the maze waits. */
  paused?: boolean;
  /** The parent calls this to put the carried distraction down where the hero stands. */
  dropRef?: MutableRefObject<((id: DistractionId) => void) | null>;
}

const sceneNext = (m: MazeId) => (m === "money" ? "the Lust maze" : m === "lust" ? "the Dopamine maze" : m === "dopamine" ? "the Sloth maze" : "the Rage maze");
const ballKind = (m: MazeId) => (m === "money" ? "ball" : m === "lust" ? "ballLust" : m === "dopamine" ? "ballDopamine" : m === "sloth" ? "ballSloth" : "ballRage") as DeathKind;
const pitKind = (m: MazeId) => (m === "money" ? "pit" : m === "lust" ? "pitLust" : m === "dopamine" ? "pitDopamine" : m === "sloth" ? "pitSloth" : "pitRage") as DeathKind;
/** A maze: walk with the d-pad (which can be dragged to wherever it suits); tap only to choose where to land off a trampoline. Landscape only. */
export function QuestMaze({ maze, entered, carrying, onPickup, onLeave, onCleared, onDied, paused, dropRef }: QuestMazeProps) {
  useBagScreen("maze", {});
  const pausedRef = useRef(!!paused);
  pausedRef.current = !!paused;
  // The hero's powers are not shown here.
  useEffect(() => blockHeroFx(), []);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<MazeScene | null>(null);
  const cbs = useRef({ onPickup, onLeave });
  cbs.current = { onPickup, onLeave };
  const carryingRef = useRef(carrying);
  carryingRef.current = carrying;
  const leftRef = useRef(false);
  const [hud, setHud] = useState<MazeHud | null>(null);
  const [portrait, setPortrait] = useState(() => typeof window !== "undefined" && window.innerHeight > window.innerWidth);
  const portraitRef = useRef(portrait);
  portraitRef.current = portrait;
  const [pad, setPad] = useState({ x: 6, y: 52 });
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [, bump] = useState(0);

  useEffect(() => {
    const onSize = () => setPortrait(window.innerHeight > window.innerWidth);
    window.addEventListener("resize", onSize);
    return () => window.removeEventListener("resize", onSize);
  }, []);

  useEffect(() => {
    const scene = new MazeScene(maze, { entered });
    sceneRef.current = scene;
    if (dropRef) dropRef.current = (id) => scene.dropCarried(id);
    bump((n) => n + 1);
    const g = canvasRef.current?.getContext("2d");
    if (!g) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      scene.paused = portraitRef.current || pausedRef.current;
      scene.carryingOther = carryingRef.current;
      scene.update(dt);
      scene.draw(g);
      if (scene.left && !leftRef.current) {
        leftRef.current = true;
        cbs.current.onLeave();
        return;
      }
      if (scene.justPickedId) {
        const id = scene.justPickedId;
        scene.justPickedId = null;
        cbs.current.onPickup(id);
      }
      if (scene.justPicked) {
        scene.justPicked = false;
        cbs.current.onPickup(maze);
      }
      acc += dt;
      if (acc > 0.1) {
        acc = 0;
        const next = scene.hud();
        setHud((h) => (h && h.banner === next.banner && h.aim === next.aim && h.dead === next.dead && h.cleared === next.cleared && h.picked === next.picked && h.asking === next.asking && h.near === next.near && h.left === next.left ? h : next));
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

  // The analog stick: the knob follows the finger inside the base; how far it is pushed is how fast the hero walks.
  const baseRef = useRef<HTMLDivElement | null>(null);
  const stickId = useRef<number | null>(null);
  const setStick = (e: RPointerEvent<HTMLDivElement>) => {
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
    const m = Math.min(1, len);
    // A small dead zone, then a smooth rise to full speed.
    const k = m < 0.15 ? 0 : (m - 0.15) / 0.85;
    const ux = len > 0 ? (e.clientX - (r.left + rad)) / rad / len : 0;
    const uy = len > 0 ? (e.clientY - (r.top + rad)) / rad / len : 0;
    sceneRef.current?.setDir(ux * k, uy * k);
  };
  const releaseStick = () => {
    stickId.current = null;
    setKnob({ x: 0, y: 0 });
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
        aria-label="A maze of stone walls with spikes on top. Use the stick to walk."
      />
      <FrameTop>
        <span className="rounded-full border border-white/30 bg-black/50 px-2 py-0.5 text-xs">{sc?.theme.name ?? "Maze"}</span>
        <BagButton className="rounded-full border border-white/30 bg-black/50 px-2 py-0.5 text-xs hover:bg-white/10" ocid="quest.maze.bag" />
        {carrying && <span className="rounded-full border border-amber-200/60 bg-black/50 px-2 py-0.5 text-xs text-amber-100">Carrying: {DISTRACTION_INFO[carrying].name}</span>}
        {hud?.near && !hud.dead && <span className="animate-pulse rounded-full border border-red-300/60 bg-black/50 px-2 py-0.5 text-xs text-red-200">Something is rolling nearby…</span>}
      </FrameTop>
      {hud?.banner && !hud.dead && (
        <div className="pointer-events-none absolute inset-x-0 top-[13%] flex justify-center px-3" data-ocid="quest.maze.banner">
          <p className="max-w-[85%] rounded-lg border border-amber-200/50 bg-stone-950/85 px-3 py-1.5 text-center text-xs text-amber-50 shadow-lg">{hud.banner}</p>
        </div>
      )}
      {/* The analog stick: push the knob; the further, the faster. Drag the little handle to move the whole stick. */}
      {!portrait && !hud?.dead && !hud?.cleared && (
        <div className="absolute z-30" style={{ left: `${pad.x}%`, top: `${pad.y}%`, width: "min(24vw, 160px)", aspectRatio: "1 / 1" }} data-ocid="quest.maze.dpad">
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
            data-ocid="quest.maze.stick"
            className="absolute inset-0 touch-none select-none rounded-full border-2 border-white/50 bg-black/35"
            aria-label="Walking stick: push to walk, the further the faster"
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
      )}
      {hud?.asking && carrying && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 p-3" data-ocid="quest.maze.swap">
          <div className="max-w-sm rounded-2xl border-4 border-stone-900 bg-amber-50 p-4 text-center text-stone-900 shadow-xl">
            <p className="font-semibold">You can only carry one distraction.</p>
            <p className="mt-1 text-sm">
              You carry {DISTRACTION_INFO[carrying].name.toLowerCase()}. Take {DISTRACTION_INFO[maze].name.toLowerCase()} instead, and lose {DISTRACTION_INFO[carrying].name.toLowerCase()}?
            </p>
            <div className="mt-3 flex justify-center gap-2">
              <button type="button" onClick={() => sceneRef.current?.resolve(true)} data-ocid="quest.maze.swap_take" className="rounded-xl border-2 border-stone-900 bg-amber-200 px-3 py-2 text-sm font-semibold">
                Take it instead
              </button>
              <button type="button" onClick={() => sceneRef.current?.resolve(false)} data-ocid="quest.maze.swap_leave" className="rounded-xl border-2 border-stone-900 bg-white px-3 py-2 text-sm">
                Leave it
              </button>
            </div>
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
            <p className="mt-1 text-sm">
              {MAZE_ORDER.indexOf(maze) < MAZE_ORDER.length - 1
                ? `Beyond lies ${sceneNext(maze)}. The way back is shut behind you.`
                : "You came through all five mazes. The Armillaria beyond is still being built. Come back after the next update."}
            </p>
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
      {hud?.dead && <DeathScene kind={hud.dead === "pit" ? pitKind(maze) : hud.dead === "ball" ? ballKind(maze) : hud.dead} onDone={() => onDied(hud.dead as "pit" | "ball" | "spikes")} />}
    </CanyonFrame>
  );
}
