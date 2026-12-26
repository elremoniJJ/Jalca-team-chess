import { useEffect, useRef, useState } from "react";
import { LIMBO_H, LIMBO_W, BUS_STOP_LEFT, SEAT, drawLimbo } from "../lib/quest/forum/limbo-art";
import { type TimeOfDay, timeOfDayAt } from "../lib/quest/forum/scene";
import type { LimboResult } from "../lib/quest/limbo";
import { ComicBubble, ComicChoices } from "./ComicBubble";
import { CanyonFrame, FrameBottom, frameGold, personBox } from "./CanyonFrame";

type Step = "idle" | "q" | "sure" | "follow" | "end";

interface LimboProps {
  /** The player has got on the bus: here is what was decided. */
  onDone: (r: LimboResult) => void;
}

const IDLE_BUS_AFTER = 30; // seconds without a word before the bus comes anyway

/**
 * Limbo: a bus stop, with the hero on the bench beside an old lady. She asks what happens when we die; the answers
 * decide what the hero keeps. Then the bus comes.
 */
export function Limbo({ onDone }: LimboProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [tod] = useState<TimeOfDay>(() => timeOfDayAt(new Date()));
  const [step, setStep] = useState<Step>("idle");
  const [line, setLine] = useState("");
  const [busComing, setBusComing] = useState(false);
  const [boarding, setBoarding] = useState(false);
  const result = useRef<LimboResult>({ restart: false, keep: false });
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const live = useRef({ busComing: false, boarding: false });
  live.current = { busComing, boarding };
  const finished = useRef(false);
  const [stopped, setStopped] = useState(false);

  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    let raf = 0;
    let last = performance.now();
    let t = 0;
    let busT = 0;
    let boardT = 0;
    let idle = 0;
    let came = false;
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      t += dt;
      const L = live.current;
      if (!L.busComing && !came) {
        idle += dt;
        if (idle > IDLE_BUS_AFTER && !L.boarding) {
          // Nobody spoke: the bus comes anyway, and nothing is kept.
          result.current = { restart: false, keep: false };
          setBusComing(true);
        }
      }
      let busX: number | null = null;
      let door = 0;
      if (L.busComing) {
        came = true;
        busT += dt;
        const k = Math.min(1, busT / 3.2);
        busX = LIMBO_W + 20 + (BUS_STOP_LEFT - (LIMBO_W + 20)) * (1 - (1 - k) * (1 - k));
        door = Math.max(0, Math.min(1, (busT - 3.3) * 2));
        if (busT >= 3.6) setStopped(true);
      }
      let hero: { x: number; feet: number; seated: boolean } | null = { x: SEAT.hero.x, feet: SEAT.hero.feet, seated: true };
      let fade = 0;
      if (L.boarding) {
        boardT += dt;
        const w = Math.min(1, boardT / 1.3);
        hero = boardT < 1.5 ? { x: SEAT.hero.x, feet: SEAT.hero.feet + 11 * w, seated: false } : null;
        if (boardT > 1.5) {
          door = Math.max(0, 1 - (boardT - 1.5) * 2);
          if (busX !== null && boardT > 2.2) busX = BUS_STOP_LEFT - (boardT - 2.2) * (boardT - 2.2) * 60;
        }
        fade = Math.max(0, Math.min(1, (boardT - 3.2) / 1));
        if (boardT > 4.4 && !finished.current) {
          finished.current = true;
          doneRef.current(result.current);
          return;
        }
      }
      drawLimbo(g, { t, tod, busX, door, hero, fade });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [tod]);

  const hero = personBox((SEAT.hero.x / LIMBO_W) * 100, (SEAT.hero.feet / LIMBO_H) * 100, 24, 32, LIMBO_W, LIMBO_H);
  const lady = personBox((SEAT.lady.x / LIMBO_W) * 100, (SEAT.lady.feet / LIMBO_H) * 100, 24, 32, LIMBO_W, LIMBO_H);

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
  const decide = (r: LimboResult, said: string) => {
    result.current = r;
    setLine(said);
    setStep("end");
  };
  const comeBus = () => {
    setStep("idle");
    setLine("");
    setBusComing(true);
  };

  return (
    <CanyonFrame ratio={16 / 9} z={95} ocid="quest.limbo">
      <canvas ref={ref} width={LIMBO_W} height={LIMBO_H} data-ocid="quest.limbo.canvas" className="block h-auto w-full" style={{ imageRendering: "pixelated", aspectRatio: `${LIMBO_W} / ${LIMBO_H}` }} role="img" aria-label="A bus stop with a bench. You sit beside an old lady." />
      <p className="pointer-events-none absolute left-2 top-2 rounded-full border border-white/30 bg-black/50 px-2 py-0.5 text-xs">Limbo</p>

      {step === "idle" && !busComing && !boarding && (
        <FrameBottom>
          <div className="flex justify-center">
            <button type="button" onClick={askQuestion} data-ocid="quest.limbo.talk" className={frameGold}>
              Talk to the old lady
            </button>
          </div>
        </FrameBottom>
      )}

      {(step === "q" || step === "sure" || step === "follow") && (
        <>
          <ComicBubble speaker={lady} avoid={[hero]} name="Old lady" ocid="quest.limbo.lady">
            {line}
          </ComicBubble>
          {step === "q" && (
            <ComicChoices
              hero={hero}
              avoid={[lady]}
              ocid="quest.limbo.say"
              options={[
                { label: "Nothing.", onPick: () => answerQ(1), ocid: "quest.limbo.nothing" },
                { label: "Reincarnation.", onPick: () => answerQ(2), ocid: "quest.limbo.reincarnation" },
                { label: "It's personal.", onPick: () => answerQ(3), ocid: "quest.limbo.personal" },
                { label: "I don't know.", onPick: () => answerQ(4), ocid: "quest.limbo.dontknow" },
              ]}
            />
          )}
          {step === "sure" && (
            <ComicChoices
              hero={hero}
              avoid={[lady]}
              ocid="quest.limbo.say"
              options={[
                { label: "Yes. Nothing.", onPick: () => decide({ restart: true, keep: false }, "So it shall be."), ocid: "quest.limbo.sure_yes" },
                { label: "Let me think again.", onPick: askQuestion, ocid: "quest.limbo.sure_no" },
              ]}
            />
          )}
          {step === "follow" && (
            <ComicChoices
              hero={hero}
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

      {step === "end" && !busComing && (
        <ComicBubble speaker={lady} avoid={[hero]} name="Old lady" onNext={comeBus} nextLabel="Next" ocid="quest.limbo.lady_end">
          {line}
        </ComicBubble>
      )}

      {stopped && !boarding && (
        <FrameBottom>
          <div className="flex justify-center">
            <button type="button" onClick={() => setBoarding(true)} data-ocid="quest.limbo.board" className={frameGold}>
              Get on the bus
            </button>
          </div>
        </FrameBottom>
      )}
    </CanyonFrame>
  );
}
