import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as RPointerEvent } from "react";
import { DiveArt, DH, DW, type DiveTime } from "../lib/quest/zack/dive-art";
import { BREATH, type Dive, type DiveInput, canTug, climbOut, isAbove, nearLadder, newDive, stepDive, tugBurst, tugHold } from "../lib/quest/zack/dive";

export type DiveResult = "surfaced" | "empty" | "dead";

interface Props {
  onResult: (r: DiveResult) => void;
  /** The time of day in the town, shown in the sky above the water. */
  tod?: DiveTime;
}

type Offs = Record<string, { x: number; y: number }>;
const LAYOUT_KEY = "jalca.dive.layout";
const loadOffs = (): Offs => {
  try {
    return JSON.parse(localStorage.getItem(LAYOUT_KEY) ?? "{}") as Offs;
  } catch {
    return {};
  }
};

/** A control that can be dragged elsewhere while "Move controls" is on. */
function Movable({ id, edit, offs, setOffs, className, children }: { id: string; edit: boolean; offs: Offs; setOffs: (f: (o: Offs) => Offs) => void; className: string; children: React.ReactNode }) {
  const o = offs[id] ?? { x: 0, y: 0 };
  const drag = useRef<{ px: number; py: number; ox: number; oy: number } | null>(null);
  return (
    <div className={className} style={{ transform: `translate(${o.x}px, ${o.y}px)` }}>
      {children}
      {edit && (
        <div
          className="absolute -inset-2 z-40 cursor-move touch-none rounded-xl border-2 border-dashed border-amber-300 bg-amber-200/15"
          data-ocid={`quest.dive.move_${id}`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { px: e.clientX, py: e.clientY, ox: o.x, oy: o.y };
          }}
          onPointerMove={(e) => {
            const dr = drag.current;
            if (!dr) return;
            setOffs((all) => ({ ...all, [id]: { x: dr.ox + e.clientX - dr.px, y: dr.oy + e.clientY - dr.py } }));
          }}
          onPointerUp={() => {
            drag.current = null;
            setOffs((all) => {
              try {
                localStorage.setItem(LAYOUT_KEY, JSON.stringify(all));
              } catch {
                /* storage may be unavailable */
              }
              return all;
            });
          }}
        />
      )}
    </div>
  );
}

/** The seconds left, flashing slowly in the middle of the screen, in letters that ripple like water. */
function WaterNote({ text, urgent }: { text: string; urgent: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-4" data-ocid="quest.dive.note">
      <style>{"@keyframes diveFlash{0%,100%{opacity:0}50%{opacity:1}}"}</style>
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <filter id="dive-water" x="-10%" y="-30%" width="120%" height="160%">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.05" numOctaves={2} seed={3} result="n">
            <animate attributeName="baseFrequency" dur="5s" values="0.012 0.05;0.02 0.075;0.012 0.05" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="n" scale="9" />
        </filter>
      </svg>
      <p
        className="text-center font-extrabold italic leading-tight"
        style={{
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: "clamp(26px, 7vw, 60px)",
          backgroundImage: urgent ? "linear-gradient(180deg,#fff0e8 0%,#ffa58a 50%,#e0503a 100%)" : "linear-gradient(180deg,#f0fdff 0%,#86e6f4 48%,#2ba6c6 100%)",
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          color: "transparent",
          WebkitTextStroke: "1.5px rgba(0,36,50,0.85)",
          filter: "url(#dive-water) drop-shadow(0 0 6px rgba(0,20,30,0.9))",
          animation: "diveFlash 2s ease-in-out infinite",
        }}
      >
        {text}
      </p>
    </div>
  );
}

/** The jagged TUG lettering: every stroke is a zigzag, so the letters look like rows of teeth. */
function zig(a: [number, number], b: [number, number], amp = 2.6, step = 4.2): string {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  const n = Math.max(2, Math.round(len / step));
  const nx = -dy / len, ny = dx / len;
  const pts: string[] = [`${a[0]},${a[1]}`];
  for (let i = 1; i < n; i++) {
    const k = i / n;
    const o = (i % 2 ? 1 : -1) * amp;
    pts.push(`${(a[0] + dx * k + nx * o).toFixed(1)},${(a[1] + dy * k + ny * o).toFixed(1)}`);
  }
  pts.push(`${b[0]},${b[1]}`);
  return pts.join(" ");
}
const LETTERS: [number, number][][][] = [
  // T
  [[[0, 4], [28, 4]], [[14, 4], [14, 38]]],
  // U
  [[[2, 4], [2, 30]], [[2, 30], [8, 37], [20, 37], [26, 30]], [[26, 30], [26, 4]]],
  // G
  [[[26, 8], [18, 3], [8, 4], [2, 14], [2, 28], [8, 37], [20, 38], [26, 30], [26, 22], [15, 22]]],
];

function TugButton({ onDown, onUp, onCancel }: { onDown: () => void; onUp: () => void; onCancel: () => void }) {
  const teeth = useMemo(() => Array.from({ length: 14 }, (_, i) => i), []);
  const letterPaths = useMemo(() => {
    const out: string[] = [];
    LETTERS.forEach((strokes, li) => {
      const ox = 36 + li * 42;
      for (const poly of strokes) {
        for (let i = 0; i < poly.length - 1; i++) {
          const a: [number, number] = [poly[i][0] + ox, poly[i][1] + 14];
          const b: [number, number] = [poly[i + 1][0] + ox, poly[i + 1][1] + 14];
          out.push(zig(a, b));
        }
      }
    });
    return out;
  }, []);
  return (
    <button
      type="button"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        onDown();
      }}
      onPointerUp={onUp}
      onPointerCancel={onCancel}
      onContextMenu={(e) => e.preventDefault()}
      aria-label="Tug the hook"
      data-ocid="quest.dive.tug"
      className="absolute left-1/2 top-[58%] z-30 touch-none -translate-x-1/2 -translate-y-1/2 animate-pulse select-none drop-shadow-[0_0_14px_rgba(60,220,90,0.8)] active:scale-95"
    >
      <svg viewBox="0 0 200 70" width="min(46vw, 260px)" role="img" aria-hidden>
        <rect x="2" y="2" width="196" height="66" rx="10" fill="#050805" stroke="#3ddc5a" strokeWidth="3" />
        {teeth.map((i) => (
          <g key={i}>
            <polygon points={`${6 + i * 13.6},3 ${12.8 + i * 13.6},3 ${9.4 + i * 13.6},12`} fill="#f4f6ee" />
            <polygon points={`${6 + i * 13.6},67 ${12.8 + i * 13.6},67 ${9.4 + i * 13.6},58`} fill="#f4f6ee" />
          </g>
        ))}
        <g fill="none" strokeLinejoin="miter" strokeLinecap="butt">
          {letterPaths.map((p, i) => (
            <polyline key={`g${i}`} points={p} stroke="#2fbf4a" strokeWidth="6.5" />
          ))}
          {letterPaths.map((p, i) => (
            <polyline key={`w${i}`} points={p} stroke="#f4f6ee" strokeWidth="2.2" />
          ))}
        </g>
      </svg>
    </button>
  );
}

/** A two-way pad: hold the top half or the bottom half. */
export function Pad2({ label, upLabel, downLabel, upText, downText, onChange, ocid }: { label: string; upLabel: string; downLabel: string; upText: string; downText: string; onChange: (v: -1 | 0 | 1) => void; ocid: string }) {
  const [v, setV] = useState<-1 | 0 | 1>(0);
  const set = (n: -1 | 0 | 1) => {
    setV(n);
    onChange(n);
  };
  const half = (dir: 1 | -1, text: string, glyph: string) => (
    <button
      type="button"
      aria-label={text}
      onPointerDown={(e: RPointerEvent<HTMLButtonElement>) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        set(dir);
      }}
      onPointerUp={() => set(0)}
      onPointerCancel={() => set(0)}
      onContextMenu={(e) => e.preventDefault()}
      className={`flex h-14 w-[4.5rem] touch-none select-none flex-col items-center justify-center text-sm font-semibold leading-tight text-white ${v === dir ? "bg-emerald-400/70" : "bg-black/45"} ${dir === 1 ? "rounded-t-full border-b border-white/30" : "rounded-b-full"} border-2 border-white/50`}
      data-ocid={`${ocid}.${dir === 1 ? "up" : "down"}`}
    >
      {glyph}
    </button>
  );
  return (
    <div className="flex flex-col items-center gap-0.5" data-ocid={ocid}>
      {half(1, upLabel, `▲ ${upText}`)}
      {half(-1, downLabel, `▼ ${downText}`)}
      <span className="pointer-events-none text-[10px] uppercase tracking-wide text-white/70">{label}</span>
    </div>
  );
}

/** ZackDS's hook, part 1: the dive. First person, an analog pad to look and spin, one pad for up and down, one for forwards and backwards. */
export function QuestDive({ onResult, tod = "midday" }: Props) {
  const cvRef = useRef<HTMLCanvasElement | null>(null);
  const resultRef = useRef(onResult);
  resultRef.current = onResult;
  const art = useRef<DiveArt | null>(null);
  const dive = useRef<Dive>(newDive());
  const inp = useRef<DiveInput>({ lookX: 0, lookY: 0, fwd: 0 });
  const keys = useRef<Record<string, boolean>>({});
  const [phase, setPhase] = useState<"intro" | "play" | "over">("play");
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const [hud, setHud] = useState({ breath: BREATH, depth: 0, tug: false, above: true, ladder: false, tugged: false, end: null as Dive["end"] });
  const [offs, setOffs] = useState<Offs>(loadOffs);
  const [edit, setEdit] = useState(false);
  const editRef = useRef(false);
  editRef.current = edit;
  const finished = useRef(false);
  const holdTimer = useRef(0);

  // The analog pad.
  const baseRef = useRef<HTMLDivElement | null>(null);
  const stickId = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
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
    stick.current = { x: dx, y: -dy };
  };
  const stick = useRef({ x: 0, y: 0 });
  const release = () => {
    stickId.current = null;
    stick.current = { x: 0, y: 0 };
    setKnob({ x: 0, y: 0 });
  };
  const pads = useRef({ fwd: 0 });

  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      keys.current[e.key.toLowerCase()] = true;
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(e.key.toLowerCase())) e.preventDefault();
    };
    const ku = (e: KeyboardEvent) => {
      keys.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    return () => {
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  }, []);

  useEffect(() => {
    const cv = cvRef.current;
    const g = cv?.getContext("2d");
    if (!cv || !g) return;
    g.imageSmoothingEnabled = false;
    if (!art.current) art.current = new DiveArt();
    const a = art.current;
    a.tod = tod;
    let raf = 0;
    let last = performance.now();
    let hudAt = 0;
    let overAt = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const d = dive.current;
      const k = keys.current;
      if (phaseRef.current === "play" && !editRef.current) {
        const kx = (k.arrowright || k.d ? 1 : 0) - (k.arrowleft || k.a ? 1 : 0);
        const ky = (k.arrowup ? 1 : 0) - (k.arrowdown ? 1 : 0);
        inp.current = {
          lookX: Math.abs(stick.current.x) > 0.08 ? stick.current.x : kx,
          lookY: Math.abs(stick.current.y) > 0.08 ? stick.current.y : ky,
                    fwd: pads.current.fwd || ((k.w ? 1 : 0) - (k.s ? 1 : 0)),
        };
        stepDive(d, inp.current, dt);
        if (d.end && !finished.current) {
          finished.current = true;
          overAt = now;
          setPhase("over");
          setHud({ breath: Math.max(0, d.breath), depth: -d.y, tug: false, above: isAbove(d), ladder: nearLadder(d), tugged: d.tugged, end: d.end });
        }
      }
      a.update(dt);
      a.draw(g, d);
      if (cv) cv.style.transform = d.shake > 0 ? `translate(${((Math.random() - 0.5) * 8 * d.shake) / 0.35}px, ${((Math.random() - 0.5) * 6 * d.shake) / 0.35}px)` : "";
      if (phaseRef.current === "play" && now - hudAt > 100) {
        hudAt = now;
        setHud({ breath: Math.max(0, d.breath), depth: Math.max(0, -d.y), tug: canTug(d), above: isAbove(d), ladder: nearLadder(d), tugged: d.tugged, end: null });
      }
      if (finished.current && now - overAt > (d.end === "surfaced" || d.end === "surfacedEmpty" ? 600 : 2600)) {
        finished.current = false;
        overAt = Number.POSITIVE_INFINITY;
        const r: DiveResult = d.end === "surfaced" ? "surfaced" : d.end === "surfacedEmpty" ? "empty" : "dead";
        resultRef.current(r);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const pct = Math.round((hud.breath / BREATH) * 100);
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black" data-ocid="quest.dive">
      <div className="relative w-full" style={{ maxWidth: "min(100vw, calc(100dvh * 16 / 9))", aspectRatio: `${DW} / ${DH}` }}>
        <canvas ref={cvRef} width={DW} height={DH} className="h-full w-full touch-none" style={{ imageRendering: "pixelated" }} data-ocid="quest.dive.canvas" />
        <div className="pointer-events-none absolute left-1/2 top-2 w-[46%] -translate-x-1/2 text-center" data-ocid="quest.dive.breath">
          <div className="h-2.5 overflow-hidden rounded-full border border-white/60 bg-black/50">
            <div className="h-full" style={{ width: `${pct}%`, background: hud.above ? "#7be58a" : pct > 30 ? "#6fd8ff" : "#ff5a4a" }} />
          </div>
          <p
            className="mt-1 inline-block rounded-full px-3 py-0.5 text-[11px] font-semibold tracking-wide text-white"
            style={{ background: hud.above ? "rgba(40,140,70,0.85)" : "rgba(10,70,120,0.85)" }}
            data-ocid="quest.dive.where"
          >
            {hud.above ? "▲ ABOVE WATER · breathing freely" : `▼ UNDERWATER · ${hud.depth.toFixed(0)} m deep`}
          </p>
        </div>
        {phase === "play" && !edit && <WaterNote text={hud.above ? "Floating. Breathe." : `${Math.ceil(hud.breath)} seconds of breath`} urgent={!hud.above && hud.breath < 12} />}
        {phase === "play" && (
          <>
            <Movable id="stick" edit={edit} offs={offs} setOffs={setOffs} className="absolute bottom-3 left-3 z-30" >
              <div className="relative" style={{ width: "min(24vw, 150px)", aspectRatio: "1 / 1" }}>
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
                onPointerUp={release}
                onPointerCancel={release}
                onContextMenu={(e) => e.preventDefault()}
                aria-label="Look around: push to turn your head or spin"
                data-ocid="quest.dive.stick"
                className="absolute inset-0 touch-none select-none rounded-full border-2 border-white/50 bg-black/35"
              >
                <span className="pointer-events-none absolute left-1/2 top-[6%] -translate-x-1/2 text-xs text-white/50">▲</span>
                <span className="pointer-events-none absolute bottom-[6%] left-1/2 -translate-x-1/2 text-xs text-white/50">▼</span>
                <span className="pointer-events-none absolute left-[6%] top-1/2 -translate-y-1/2 text-xs text-white/50">◀</span>
                <span className="pointer-events-none absolute right-[6%] top-1/2 -translate-y-1/2 text-xs text-white/50">▶</span>
                <span className="pointer-events-none absolute size-[44%] rounded-full border-2 border-white/70 bg-sky-100/60 shadow-md" style={{ left: `${28 + knob.x * 28}%`, top: `${28 + knob.y * 28}%` }} />
              </div>
              <p className="pointer-events-none absolute -bottom-4 inset-x-0 text-center text-[10px] uppercase tracking-wide text-white/70">Look · spin</p>
            </div>
            </Movable>
            <Movable id="padB" edit={edit} offs={offs} setOffs={setOffs} className="absolute bottom-3 right-3 z-30">
              <Pad2 label="Swim" upText="Forward" downText="Back" upLabel="Swim forwards" downLabel="Swim backwards" ocid="quest.dive.pad_forward" onChange={(v) => (pads.current.fwd = v)} />
            </Movable>
            <button
              type="button"
              onClick={() => setEdit((v) => !v)}
              data-ocid="quest.dive.move_toggle"
              className="absolute left-2 top-2 z-50 rounded-lg border border-white/50 bg-black/55 px-2.5 py-1 text-xs text-white hover:bg-black/70"
            >
              {edit ? "✔ Done moving" : "✥ Move controls"}
            </button>
            {hud.ladder && !hud.tugged && !edit && (
              <button
                type="button"
                onClick={() => climbOut(dive.current)}
                data-ocid="quest.dive.climb_out"
                className="absolute bottom-3 left-1/2 z-30 -translate-x-1/2 rounded-full border border-white/60 bg-black/55 px-5 py-2 text-sm text-white hover:bg-black/70"
              >
                Climb out
              </button>
            )}
            {hud.tug && !edit && (
              <TugButton
                onDown={() => {
                  dive.current.pulling = true;
                  if (holdTimer.current) window.clearTimeout(holdTimer.current);
                  holdTimer.current = window.setTimeout(() => {
                    holdTimer.current = 0;
                    tugHold(dive.current);
                  }, 500);
                }}
                onUp={() => {
                  dive.current.pulling = false;
                  // Let go before the hold counted: a quick tug.
                  if (holdTimer.current) {
                    window.clearTimeout(holdTimer.current);
                    holdTimer.current = 0;
                    tugBurst(dive.current);
                  }
                }}
                onCancel={() => {
                  dive.current.pulling = false;
                  if (holdTimer.current) window.clearTimeout(holdTimer.current);
                  holdTimer.current = 0;
                }}
              />
            )}
          </>
        )}
        {phase === "over" && hud.end && (
          <div className="pointer-events-none absolute inset-x-0 top-[40%] z-30 px-4 text-center">
            <p className="inline-block rounded bg-black/70 px-4 py-2 text-sm text-white" data-ocid="quest.dive.end_note">
              {hud.end === "bitten" ? "The crocodile's jaws snap shut." : hud.end === "drowned" ? "Your breath runs out. The water closes over you." : "You burst through the surface."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
