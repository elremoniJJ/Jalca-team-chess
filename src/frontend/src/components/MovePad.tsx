import { type PointerEvent as RPointerEvent, useCallback, useEffect, useRef, useState } from "react";

/** A direction the pad is held in: x to the right and y downwards, each from -1 to 1. */
export interface PadVector {
  x: number;
  y: number;
}

const SIZE = 132;
const MARGIN = 8;
const KEY = (id: string) => `jalca-movepad-${id}`;

interface Spot {
  left: number;
  top: number;
}

function clampSpot(s: Spot): Spot {
  const w = typeof window === "undefined" ? 1024 : window.innerWidth;
  const h = typeof window === "undefined" ? 768 : window.innerHeight;
  return {
    left: Math.min(Math.max(MARGIN, s.left), Math.max(MARGIN, w - SIZE - MARGIN)),
    top: Math.min(Math.max(MARGIN, s.top), Math.max(MARGIN, h - SIZE - MARGIN)),
  };
}

function defaultSpot(): Spot {
  const h = typeof window === "undefined" ? 768 : window.innerHeight;
  return clampSpot({ left: 20, top: h - SIZE - 28 });
}

function loadSpot(id: string): Spot {
  try {
    const raw = localStorage.getItem(KEY(id));
    if (raw) {
      const v = JSON.parse(raw) as Partial<Spot>;
      if (typeof v.left === "number" && typeof v.top === "number") return clampSpot({ left: v.left, top: v.top });
    }
  } catch {
    // Storage blocked: use the default place.
  }
  return defaultSpot();
}

/**
 * The walking pad for the whole Quest game: an analog stick on the screen. It can be moved: hold the small grip
 * in its corner and drag the pad to a better place (it is remembered for each map, `id`). Tapping the map never
 * walks; only this pad (or the arrow keys) does.
 */
export function MovePad({ id, onVector, disabled = false }: { id: string; onVector: (v: PadVector) => void; disabled?: boolean }) {
  const [spot, setSpot] = useState<Spot>(() => loadSpot(id));
  const [knob, setKnob] = useState<PadVector>({ x: 0, y: 0 });
  const [moving, setMoving] = useState(false);
  const base = useRef<HTMLDivElement | null>(null);
  const stick = useRef<number | null>(null);
  const grab = useRef<{ id: number; dx: number; dy: number } | null>(null);
  const out = useRef(onVector);
  out.current = onVector;

  useEffect(() => {
    setSpot(loadSpot(id));
  }, [id]);
  useEffect(() => {
    const fit = () => setSpot((s) => clampSpot(s));
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  // Let go of the stick whenever the pad is switched off (a talk or the bag opens).
  useEffect(() => {
    if (disabled) {
      stick.current = null;
      setKnob({ x: 0, y: 0 });
      out.current({ x: 0, y: 0 });
    }
  }, [disabled]);

  const read = useCallback((e: RPointerEvent<HTMLDivElement>) => {
    const el = base.current;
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
    out.current({ x: dx, y: dy });
  }, []);

  const release = () => {
    stick.current = null;
    setKnob({ x: 0, y: 0 });
    out.current({ x: 0, y: 0 });
  };

  return (
    <div
      className="fixed z-40 touch-none select-none"
      style={{ left: spot.left, top: spot.top, width: SIZE, height: SIZE, opacity: disabled ? 0.35 : 1 }}
      data-ocid="quest.movepad"
    >
      <div
        ref={base}
        role="group"
        aria-label="Walking pad. Hold and slide to walk."
        onPointerDown={(e) => {
          if (disabled || stick.current !== null) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          stick.current = e.pointerId;
          read(e);
        }}
        onPointerMove={(e) => {
          if (stick.current === e.pointerId) read(e);
        }}
        onPointerUp={(e) => {
          if (stick.current === e.pointerId) release();
        }}
        onPointerCancel={(e) => {
          if (stick.current === e.pointerId) release();
        }}
        onContextMenu={(e) => e.preventDefault()}
        className="relative size-full rounded-full border-2 border-white/40 bg-black/40"
        data-ocid="quest.movepad.stick"
      >
        {/* The four arrows. */}
        <span className="pointer-events-none absolute left-1/2 top-1 -translate-x-1/2 text-xs text-white/60">▲</span>
        <span className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 text-xs text-white/60">▼</span>
        <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-xs text-white/60">◀</span>
        <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-white/60">▶</span>
        <div
          className="pointer-events-none absolute size-12 rounded-full border-2 border-white/70 bg-white/30"
          style={{
            left: `calc(50% - 1.5rem + ${knob.x * (SIZE / 2 - 30)}px)`,
            top: `calc(50% - 1.5rem + ${knob.y * (SIZE / 2 - 30)}px)`,
          }}
        />
      </div>
      {/* The grip: drag it to move the pad. */}
      <button
        type="button"
        aria-label="Move the walking pad"
        title="Drag to move the pad"
        onPointerDown={(e: RPointerEvent<HTMLButtonElement>) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          grab.current = { id: e.pointerId, dx: e.clientX - spot.left, dy: e.clientY - spot.top };
          setMoving(true);
        }}
        onPointerMove={(e: RPointerEvent<HTMLButtonElement>) => {
          const g = grab.current;
          if (g && g.id === e.pointerId) setSpot(clampSpot({ left: e.clientX - g.dx, top: e.clientY - g.dy }));
        }}
        onPointerUp={(e: RPointerEvent<HTMLButtonElement>) => {
          const g = grab.current;
          if (!g || g.id !== e.pointerId) return;
          grab.current = null;
          setMoving(false);
          try {
            localStorage.setItem(KEY(id), JSON.stringify(clampSpot({ left: e.clientX - g.dx, top: e.clientY - g.dy })));
          } catch {
            // Not saved, but the pad stays where it was put for this visit.
          }
        }}
        onPointerCancel={() => {
          grab.current = null;
          setMoving(false);
        }}
        data-ocid="quest.movepad.grip"
        className={`absolute -right-2 -top-2 flex size-9 touch-none items-center justify-center rounded-full border-2 border-white/60 text-sm text-white ${moving ? "bg-amber-500/80" : "bg-black/60"}`}
      >
        ✥
      </button>
    </div>
  );
}

/** The pad's direction as one tile step, or null when it is held loosely. */
export function padStep(v: PadVector, dead = 0.35): [number, number] | null {
  const ax = Math.abs(v.x);
  const ay = Math.abs(v.y);
  if (Math.max(ax, ay) < dead) return null;
  return ax >= ay ? [0, v.x > 0 ? 1 : -1] : [v.y > 0 ? 1 : -1, 0];
}
