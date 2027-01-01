import { useEffect, useRef, useState } from "react";
import type { PointerEvent as RPointerEvent } from "react";
import { RH, RW, SCARE_SECS, drawBoxa, drawScare } from "../lib/quest/boxa/render";
import { type Boxa, nearCard, nearLadder, newBoxa, stepBoxa } from "../lib/quest/boxa/world";
import { BoxaEscape } from "./BoxaEscape";
import { CardHunt } from "./CardHunt";
import { Pad2 } from "./QuestDive";

interface Props {
  /** The lost card still lies in the dark. */
  card: boolean;
  /** The player holds the card already (found now or on an earlier visit): the ladder starts the way out. */
  hasCard: boolean;
  /** The film of the climb out has played: Phasma has the last card and the Doxa has been handed over. */
  onEscaped: () => void;
  /** The card was found. */
  onCard: () => void;
  /** The player climbed the ladder. */
  onLeave: () => void;
}

/** The boxa: the cellar under the huge box. First person, in the dark, with a lantern. Look with the stick, walk with the pad. */
export function QuestBoxa({ card, hasCard, onEscaped, onCard, onLeave }: Props) {
  const cv = useRef<HTMLCanvasElement | null>(null);
  const me = useRef<Boxa>(newBoxa());
  const keys = useRef<Record<string, boolean>>({});
  const stick = useRef({ x: 0, y: 0 });
  const pad = useRef(0);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const baseRef = useRef<HTMLDivElement | null>(null);
  const stickId = useRef<number | null>(null);
  const [hud, setHud] = useState({ card: false, ladder: false });
  const [hunt, setHunt] = useState(false);
  const huntRef = useRef(false);
  huntRef.current = hunt;
  const cardRef = useRef(card);
  cardRef.current = card;
  const [escaping, setEscaping] = useState(false);
  // Freddy's jump scares from the dark: one in the long corridor, and one just after the card is taken.
  const scare = useRef<{ t0: number } | null>(null);
  const scared = useRef({ corridor: false, card: false });
  const cardTakenAt = useRef(0);
  const scareCap = useRef("");
  const [cap, setCap] = useState("");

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
  const release = () => {
    stickId.current = null;
    stick.current = { x: 0, y: 0 };
    setKnob({ x: 0, y: 0 });
  };

  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      keys.current[e.key.toLowerCase()] = true;
      if (["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(e.key.toLowerCase())) e.preventDefault();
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
    const c = cv.current;
    const g = c?.getContext("2d");
    if (!c || !g) return;
    g.imageSmoothingEnabled = false;
    const img = g.createImageData(RW, RH);
    let raf = 0;
    let last = performance.now();
    let hudAt = 0;
    let capShown = "";
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const k = keys.current;
      const b = me.current;
      // The scares.
      if (!scare.current && !huntRef.current) {
        if (!scared.current.corridor && cardRef.current && b.x > 9 && b.y > 8.6 && b.y < 10.4) {
          scared.current.corridor = true;
          scare.current = { t0: now };
          scareCap.current = "";
        } else if (!scared.current.card && cardTakenAt.current && now - cardTakenAt.current > 1400) {
          scared.current.card = true;
          scare.current = { t0: now };
          scareCap.current = "You want to buy some Doxa?";
        }
      }
      const sk = scare.current ? (now - scare.current.t0) / 1000 : -1;
      if (sk >= SCARE_SECS) scare.current = null;
      if (!huntRef.current && !scare.current) {
        const kx = (k.arrowright || k.d ? 1 : 0) - (k.arrowleft || k.a ? 1 : 0);
        const turn = Math.abs(stick.current.x) > 0.08 ? stick.current.x : kx;
        const fwd = pad.current || (k.arrowup || k.w ? 1 : 0) - (k.arrowdown || k.s ? 1 : 0);
        stepBoxa(b, turn, fwd, dt);
      } else b.t += dt;
      drawBoxa(g, b, cardRef.current, img);
      if (scare.current && sk >= 0) drawScare(g, sk);
      const want = scare.current && sk > 0.5 ? scareCap.current : "";
      if (want !== capShown) {
        capShown = want;
        setCap(want);
      }
      if (now - hudAt > 120) {
        hudAt = now;
        const h = { card: cardRef.current && nearCard(b), ladder: nearLadder(b) };
        setHud((o) => (o.card === h.card && o.ladder === h.ladder ? o : h));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black" data-ocid="quest.boxa">
      <div className="relative w-full" style={{ maxWidth: "min(100vw, calc(100dvh * 16 / 9))", aspectRatio: `${RW} / ${RH}` }}>
        <canvas ref={cv} width={RW} height={RH} className="h-full w-full touch-none" style={{ imageRendering: "pixelated" }} data-ocid="quest.boxa.canvas" />
        {!hunt && (
          <>
            <div className="absolute bottom-3 left-3 z-30" style={{ width: "min(24vw, 150px)", aspectRatio: "1 / 1" }}>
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
                aria-label="Look around: push left or right to turn"
                data-ocid="quest.boxa.stick"
                className="absolute inset-0 touch-none select-none rounded-full border-2 border-white/50 bg-black/35"
              >
                <span className="pointer-events-none absolute left-[6%] top-1/2 -translate-y-1/2 text-xs text-white/50">◀</span>
                <span className="pointer-events-none absolute right-[6%] top-1/2 -translate-y-1/2 text-xs text-white/50">▶</span>
                <span className="pointer-events-none absolute size-[44%] rounded-full border-2 border-white/70 bg-amber-100/50 shadow-md" style={{ left: `${28 + knob.x * 28}%`, top: `${28 + knob.y * 28}%` }} />
              </div>
              <p className="pointer-events-none absolute -bottom-4 inset-x-0 text-center text-[10px] uppercase tracking-wide text-white/70">Look · turn</p>
            </div>
            <div className="absolute bottom-3 right-3 z-30">
              <Pad2 label="Walk" upText="Forward" downText="Back" upLabel="Walk forwards" downLabel="Walk backwards" ocid="quest.boxa.pad_walk" onChange={(v) => (pad.current = v)} />
            </div>
            {hud.card && (
              <button
                type="button"
                onClick={() => setHunt(true)}
                data-ocid="quest.boxa.search"
                className="absolute bottom-3 left-1/2 z-30 -translate-x-1/2 rounded-full border border-amber-200/70 bg-black/60 px-5 py-2 text-sm text-amber-100 hover:bg-black/75"
              >
                Search the shining spot
              </button>
            )}
            {hud.ladder && !hud.card && (
              <button
                type="button"
                onClick={() => (hasCard ? setEscaping(true) : onLeave())}
                data-ocid="quest.boxa.climb"
                className="absolute bottom-3 left-1/2 z-30 -translate-x-1/2 rounded-full border border-white/60 bg-black/60 px-5 py-2 text-sm text-white hover:bg-black/75"
              >
                Climb the ladder
              </button>
            )}
          </>
        )}
      </div>
      {cap && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[22%] z-40 flex justify-center px-4" data-ocid="quest.boxa.scare_line">
          <p className="rounded-xl border border-red-300/60 bg-black/75 px-4 py-2 text-sm text-red-100">
            <span className="mr-1 font-semibold">Freddy Longarms:</span>
            {cap}
          </p>
        </div>
      )}
      {escaping && <BoxaEscape onDone={onEscaped} />}
      {hunt && (
        <CardHunt
          spot="shelf"
          onFound={() => {
            setHunt(false);
            cardTakenAt.current = performance.now();
            onCard();
          }}
          onLeave={() => setHunt(false)}
        />
      )}
    </div>
  );
}
