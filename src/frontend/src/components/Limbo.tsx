import { blockHeroFx } from "../lib/quest/forum/art";
import { useEffect, useRef, useState } from "react";
import type { PointerEvent as RPointerEvent } from "react";
import { BENCH_RECT, BUS_START_X, BUS_STOP_X, DOOR_WORLD, HERO_SEAT, LIMBO_H, LIMBO_W, P, SEAT, WALK, drawLimbo, unproject, type LimboFrame } from "../lib/quest/forum/limbo-art";
import { type TimeOfDay, timeOfDayAt } from "../lib/quest/forum/scene";
import type { LimboResult } from "../lib/quest/limbo";
import { ComicBubble, ComicChoices } from "./ComicBubble";
import { CanyonFrame, FrameBottom, frameGold, personBox } from "./CanyonFrame";

type Step = "wait" | "q" | "sure" | "follow" | "end" | "bus";

interface LimboProps {
  /** The player has got on the bus: here is what was decided. */
  onDone: (r: LimboResult) => void;
}

const SPEED = 2.6; // tiles per second

interface Walker {
  seated: boolean;
  x: number;
  y: number;
  tx: number;
  ty: number;
  /** Walk to the seat and sit down on arrival. */
  sitAfter: boolean;
  face: 1 | -1;
  moving: boolean;
}

const inBench = (x: number, y: number) => x > BENCH_RECT.x0 && x < BENCH_RECT.x1 && y > BENCH_RECT.y0 && y < BENCH_RECT.y1;
const clampWalk = (x: number, y: number): [number, number] => {
  let cx = Math.max(WALK.x0, Math.min(WALK.x1, x));
  let cy = Math.max(WALK.y0, Math.min(WALK.y1, y));
  if (inBench(cx, cy)) {
    // Pushed out of the bench by the nearest side.
    const d = [cx - BENCH_RECT.x0, BENCH_RECT.x1 - cx, cy - BENCH_RECT.y0, BENCH_RECT.y1 - cy];
    const m = Math.min(...d);
    if (m === d[0]) cx = BENCH_RECT.x0;
    else if (m === d[1]) cx = BENCH_RECT.x1;
    else if (m === d[2]) cy = BENCH_RECT.y0;
    else cy = BENCH_RECT.y1;
  }
  return [cx, cy];
};

/**
 * Limbo: a bus stop where the hero sits beside an old lady and can walk about. She asks what happens when we die; the
 * answers decide what the hero keeps. When she has her answers she calls the bus (it comes for no one else), and the
 * hero walks to its door.
 */
export function Limbo({ onDone }: LimboProps) {
  // The hero's powers are not shown here.
  useEffect(() => blockHeroFx(), []);
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [tod] = useState<TimeOfDay>(() => timeOfDayAt(new Date()));
  const [step, setStep] = useState<Step>("wait");
  const [line, setLine] = useState("");
  const [busComing, setBusComing] = useState(false);
  const [boarding, setBoarding] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [showBoardBtn, setShowBoardBtn] = useState(false);
  const result = useRef<LimboResult>({ restart: false, keep: false });
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const live = useRef({ busComing: false, boarding: false, calling: false, stopped: false });
  live.current = { ...live.current, busComing, boarding };
  const finished = useRef(false);
  const hero = useRef<Walker>({ seated: true, x: HERO_SEAT.x, y: HERO_SEAT.y, tx: HERO_SEAT.x, ty: HERO_SEAT.y, sitAfter: false, face: 1, moving: false });
  const [pos, setPos] = useState({ seated: true, x: HERO_SEAT.x, y: HERO_SEAT.y });
  const [calling, setCalling] = useState(false);

  useEffect(() => {
    live.current.calling = calling;
  }, [calling]);
  useEffect(() => {
    live.current.stopped = stopped;
  }, [stopped]);

  // Choices appear once she has finished saying her line.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(false);
    if (!line) return;
    const id = window.setTimeout(() => setReady(true), 250 + (line.length / 30) * 1000 + 350);
    return () => window.clearTimeout(id);
  }, [line, step]);
  const talkAfter = useRef(false);
  const stepRef = useRef<Step>("wait");
  stepRef.current = step;

  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    let raf = 0;
    let last = performance.now();
    let t = 0;
    let busT = 0;
    let boardT = 0;
    let stoppedT = 0;
    let board: { sx: number; sy: number } | null = null;
    let slow = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      t += dt;
      const L = live.current;
      const h = hero.current;
      // Walking.
      if (!L.boarding && !h.seated) {
        const dx = h.tx - h.x;
        const dy = h.ty - h.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.05) {
          const s = Math.min(d, SPEED * dt);
          let nx = h.x + (dx / d) * s;
          let ny = h.y + (dy / d) * s;
          if (inBench(nx, ny) && !h.sitAfter) {
            // Slide round the bench instead of through it.
            if (!inBench(nx, h.y)) ny = h.y;
            else if (!inBench(h.x, ny)) nx = h.x;
            else {
              nx = h.x;
              ny = h.y;
            }
          }
          if (Math.abs(nx - h.x) + Math.abs(ny - h.y) < 1e-4) {
            h.moving = false;
          } else {
            h.moving = true;
            const sdx = (nx - h.x) - (ny - h.y);
            if (Math.abs(sdx) > 1e-3) h.face = sdx < 0 ? -1 : 1;
          }
          h.x = nx;
          h.y = ny;
        } else {
          h.moving = false;
          if (talkAfter.current) {
            talkAfter.current = false;
            setLine("What do you think happens when you die?");
            setStep("q");
          }
          if (h.sitAfter) {
            h.seated = true;
            h.sitAfter = false;
            h.x = HERO_SEAT.x;
            h.y = HERO_SEAT.y;
          }
        }
      }
      slow += dt;
      if (slow > 0.08) {
        slow = 0;
        setPos((p) => (p.seated === h.seated && Math.abs(p.x - h.x) < 0.02 && Math.abs(p.y - h.y) < 0.02 ? p : { seated: h.seated, x: h.x, y: h.y }));
      }
      // The bus.
      let bus: number | null = null;
      let door = 0;
      if (L.busComing) {
        busT += dt;
        const k = Math.min(1, busT / 3.2);
        bus = BUS_START_X + (BUS_STOP_X - BUS_START_X) * (1 - (1 - k) * (1 - k));
        door = Math.max(0, Math.min(1, (busT - 3.3) * 2));
        if (busT >= 3.6 && !L.stopped) setStopped(true);
        if (busT >= 3.6) {
          stoppedT += dt;
          if (stoppedT > 14) setShowBoardBtn(true);
          // Walking up to the open door boards the bus.
          if (!L.boarding && !h.seated && Math.hypot(h.x - DOOR_WORLD.x, h.y - (DOOR_WORLD.y - 0.2)) < 0.9) {
            board = { sx: h.x, sy: h.y };
            setBoarding(true);
          }
        }
      }
      let heroF: LimboFrame["hero"] = h.seated ? { seated: true } : { seated: false, x: h.x, y: h.y, face: h.face, moving: h.moving };
      let fade = 0;
      if (L.boarding) {
        if (!board) board = { sx: h.x, sy: h.y };
        boardT += dt;
        const w = Math.min(1, boardT / 1.3);
        const sx = h.seated ? HERO_SEAT.x : board.sx;
        const sy = h.seated ? HERO_SEAT.y : board.sy;
        heroF = boardT < 1.5 ? { seated: false, x: sx + (DOOR_WORLD.x - sx) * w, y: sy + (6.1 - sy) * w, face: 1, moving: true } : null;
        if (boardT > 1.5) {
          door = Math.max(0, 1 - (boardT - 1.5) * 2);
          if (bus !== null && boardT > 2.2) bus = BUS_STOP_X + (boardT - 2.2) * (boardT - 2.2) * 6;
        }
        fade = Math.max(0, Math.min(1, (boardT - 3.3) / 1));
        if (boardT > 4.5 && !finished.current) {
          finished.current = true;
          doneRef.current(result.current);
          return;
        }
      }
      drawLimbo(g, { t, tod, bus, door, hero: heroF, calling: L.calling, fade });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [tod]);

  // Tap the ground to walk there; tap the old seat to sit down again.
  const tap = (e: RPointerEvent<HTMLCanvasElement>) => {
    const cv = ref.current;
    if (!cv || live.current.boarding) return;
    const r = cv.getBoundingClientRect();
    const [wx, wy] = unproject(((e.clientX - r.left) / r.width) * LIMBO_W, ((e.clientY - r.top) / r.height) * LIMBO_H);
    const h = hero.current;
    // Nothing else while they are talking.
    if (stepRef.current !== "wait" && stepRef.current !== "bus") return;
    // Tap the old lady to talk to her (once, before the bus is called).
    const px = ((e.clientX - r.left) / r.width) * LIMBO_W;
    const py = ((e.clientY - r.top) / r.height) * LIMBO_H;
    if (stepRef.current === "wait" && Math.abs(px - SEAT.lady.x) < 12 && py < SEAT.lady.feet + 4 && py > SEAT.lady.feet - 40) {
      const close = h.seated || Math.hypot(h.x - HERO_SEAT.x, h.y - HERO_SEAT.y) < 2.4;
      if (close) {
        h.tx = h.x;
        h.ty = h.y;
        setLine("What do you think happens when you die?");
        setStep("q");
      } else {
        // Walk over to her first; she speaks when he arrives.
        h.sitAfter = false;
        h.tx = HERO_SEAT.x - 0.9;
        h.ty = BENCH_RECT.y1 + 0.5;
        talkAfter.current = true;
      }
      return;
    }
    talkAfter.current = false;
    const nearSeat = Math.hypot(wx - HERO_SEAT.x, wy - (HERO_SEAT.y + 0.3)) < 1.0;
    if (nearSeat) {
      if (h.seated) return;
      h.tx = HERO_SEAT.x;
      h.ty = HERO_SEAT.y + 0.45;
      h.sitAfter = true;
      return;
    }
    // He may walk up to the door once the bus is open, and not before.
    const yMax = live.current.stopped ? 5.4 : WALK.y1;
    let [cx, cy] = clampWalk(wx, wy);
    cy = Math.min(cy, yMax);
    if (h.seated) {
      h.seated = false;
      h.x = HERO_SEAT.x;
      h.y = BENCH_RECT.y1 + 0.2;
    }
    h.sitAfter = false;
    h.tx = cx;
    h.ty = cy;
  };

  const heroScreen = pos.seated ? { x: SEAT.hero.x, feet: SEAT.hero.feet } : (() => {
    const [x, y] = P(pos.x, pos.y, 0);
    return { x, feet: y };
  })();
  const heroBox = personBox((heroScreen.x / LIMBO_W) * 100, (heroScreen.feet / LIMBO_H) * 100, 20, 38, LIMBO_W, LIMBO_H);
  const lady = personBox((SEAT.lady.x / LIMBO_W) * 100, (SEAT.lady.feet / LIMBO_H) * 100, 20, 38, LIMBO_W, LIMBO_H);

  const askQuestion = () => {
    setLine("What do you think happens when you die?");
    setStep("q");
  };
  const answerQ = (n: 1 | 2 | 3 | 4) => {
    if (n === 1) {
      setLine("Nothing at all? Are you sure?");
      setStep("sure");
    } else {
      setLine("Do you think you take things with you?");
      setStep("follow");
    }
  };
  const [typed, setTyped] = useState("");
  /** The fifth answer, a field to type into. One phrase is a secret: the bus takes the player back to the start of the map where he died. */
  const answerTyped = () => {
    const v = typed.toLowerCase().replace(/\s+/g, "");
    setTyped("");
    if (v === "idontdie") {
      decide({ restart: false, keep: true, revive: true }, "Oh my, as it should be!");
    } else {
      setLine("Sure, ... Do you think you take things with you?");
      setStep("follow");
    }
  };
  const decide = (r: LimboResult, said: string) => {
    result.current = r;
    setLine(said);
    setStep("end");
  };
  /** She has her answers: she lifts her stick, and the bus comes. */
  const callBus = () => {
    setStep("bus");
    setLine("");
    setCalling(true);
    window.setTimeout(() => setBusComing(true), 1400);
  };

  return (
    <CanyonFrame ratio={16 / 9} z={95} ocid="quest.limbo">
      <canvas
        ref={ref}
        width={LIMBO_W}
        height={LIMBO_H}
        onPointerUp={tap}
        data-ocid="quest.limbo.canvas"
        className="block h-auto w-full touch-none"
        style={{ imageRendering: "pixelated", aspectRatio: `${LIMBO_W} / ${LIMBO_H}` }}
        role="img"
        aria-label="A bus stop with a bench, floating in the sky. You sit beside an old lady. Tap the ground to walk."
      />
      <p className="pointer-events-none absolute left-2 top-2 rounded-full border border-white/30 bg-black/50 px-2 py-0.5 text-xs">Limbo</p>

      {(step === "q" || step === "sure" || step === "follow") && (
        <>
          <ComicBubble speaker={lady} avoid={[heroBox]} name="Old lady" ocid="quest.limbo.lady">
            {line}
          </ComicBubble>
          {step === "q" && ready && (
            <ComicChoices
              hero={heroBox}
              avoid={[lady]}
              ocid="quest.limbo.say"
              options={[
                { label: "Nothing.", onPick: () => answerQ(1), ocid: "quest.limbo.nothing" },
                { label: "Reincarnation.", onPick: () => answerQ(2), ocid: "quest.limbo.reincarnation" },
                { label: "It's personal.", onPick: () => answerQ(3), ocid: "quest.limbo.personal" },
                { label: "I don't know.", onPick: () => answerQ(4), ocid: "quest.limbo.dontknow" },
              ]}
              extra={
                <form
                  className="mt-1.5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (typed.trim()) answerTyped();
                  }}
                >
                  <input
                    value={typed}
                    maxLength={10}
                    onChange={(e) => setTyped(e.target.value)}
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    aria-label="Say something else"
                    placeholder="Something else..."
                    data-ocid="quest.limbo.type"
                    style={{ display: "block", width: "100%", boxSizing: "border-box", font: "inherit", fontSize: 15, color: "#241a12", background: "#fff", border: "2px solid #241a12", borderRadius: 18, padding: "9px 14px" }}
                  />
                  <button type="submit" className="comic-choice" data-ocid="quest.limbo.type_say">
                    Say it
                  </button>
                </form>
              }
            />
          )}
          {step === "sure" && ready && (
            <ComicChoices
              hero={heroBox}
              avoid={[lady]}
              ocid="quest.limbo.say"
              options={[
                { label: "Yes. Nothing.", onPick: () => decide({ restart: true, keep: false }, "So it shall be."), ocid: "quest.limbo.sure_yes" },
                { label: "Let me think again.", onPick: askQuestion, ocid: "quest.limbo.sure_no" },
              ]}
            />
          )}
          {step === "follow" && ready && (
            <ComicChoices
              hero={heroBox}
              avoid={[lady]}
              ocid="quest.limbo.say"
              options={[
                { label: "I hope so.", onPick: () => decide({ restart: false, keep: true }, "So it shall be."), ocid: "quest.limbo.hope" },
                { label: "I don't think so.", onPick: () => decide({ restart: false, keep: false }, "So it shall be."), ocid: "quest.limbo.nothope" },
              ]}
            />
          )}
        </>
      )}

      {step === "end" && (
        <ComicBubble speaker={lady} avoid={[heroBox]} name="Old lady" onNext={callBus} nextLabel="Next" ocid="quest.limbo.lady_end">
          {line}
        </ComicBubble>
      )}

      {step === "wait" && (
        <FrameBottom>
          <div className="flex justify-center">
            <p className="pointer-events-none rounded-full border border-amber-200/50 bg-black/60 px-3 py-1 text-xs text-amber-100">Tap the ground to walk. Tap the old lady to talk to her.</p>
          </div>
        </FrameBottom>
      )}

      {stopped && !boarding && (
        <FrameBottom>
          <div className="flex justify-center">
            {showBoardBtn ? (
              <button type="button" onClick={() => setBoarding(true)} data-ocid="quest.limbo.board" className={frameGold}>
                Get on the bus
              </button>
            ) : (
              <p className="pointer-events-none rounded-full border border-amber-200/50 bg-black/60 px-3 py-1 text-xs text-amber-100">The door is open. Walk up to it.</p>
            )}
          </div>
        </FrameBottom>
      )}
    </CanyonFrame>
  );
}
