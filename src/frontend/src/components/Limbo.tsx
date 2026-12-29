import { blockHeroFx } from "../lib/quest/forum/art";
import { useEffect, useRef, useState } from "react";
import type { PointerEvent as RPointerEvent } from "react";
import { BENCH_RECT, BUS_START_X, BUS_STOP_X, DOOR_WORLD, HERO_SEAT, LIMBO_H, LIMBO_W, P, MAN_TALK, PARK_BLOCKS, PLAYER_STOOL, PARK_ENTRY_Y, PARK_WALK, SEAT, WALK, drawLimbo, drawPark, drawSky, flipEdgeOn, flipMatrix, unproject, type LimboFrame } from "../lib/quest/forum/limbo-art";
import { type TimeOfDay, timeOfDayAt } from "../lib/quest/forum/scene";
import { type LimboResult, knowsLonely, lastGame, setLastGame, markLonely, markPracticeDone, practiceDone } from "../lib/quest/limbo";
import type { PlayerSpell } from "../lib/quest/boss/player-spells";
import { ParkFight, SpellPicker } from "./LimboPark";
import { ComicBubble, ComicChoices } from "./ComicBubble";
import { CanyonFrame, FrameBottom, frameGold, personBox } from "./CanyonFrame";

type Step = "wait" | "q" | "sure" | "follow" | "end" | "bus" | "husband" | "man";
type Scene = "stop" | "park";
type ManStep = "hello" | "offer" | "result" | "secret" | "advice" | "again" | "day" | "gertie" | "gertie2" | "what" | "sorry" | "greet" | "bus" | "go" | "bye";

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

const inBox = (r: { x0: number; x1: number; y0: number; y1: number }, x: number, y: number) => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1;
const inBench = (x: number, y: number) => inBox(BENCH_RECT, x, y);
/** Whether a spot is taken by the bench (at the bus stop), or by the bench and the chess table (in the park). */
const blocked = (scene: Scene, x: number, y: number) => (scene === "stop" ? inBench(x, y) : PARK_BLOCKS.some((r) => inBox(r, x, y)));
const clampWalk = (x: number, y: number, scene: Scene = "stop"): [number, number] => {
  const W = scene === "park" ? PARK_WALK : WALK;
  let cx = Math.max(W.x0, Math.min(W.x1, x));
  let cy = Math.max(W.y0, Math.min(W.y1, y));
  for (const r of scene === "stop" ? [BENCH_RECT] : PARK_BLOCKS) {
    if (inBox(r, cx, cy)) {
      // Pushed out of the block by the nearest side.
      const d = [cx - r.x0, r.x1 - cx, cy - r.y0, r.y1 - cy];
      const m = Math.min(...d);
      if (m === d[0]) cx = r.x0;
      else if (m === d[1]) cx = r.x1;
      else if (m === d[2]) cy = r.y0;
      else cy = r.y1;
    }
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
  // The other side of the platform: a park with an old man who plays spell chess.
  const sceneRef = useRef<Scene>("stop");
  const [scene, setScene] = useState<Scene>("stop");
  const flipRef = useRef<{ t0: number; to: Scene; swapped: boolean; heroX: number } | null>(null);
  const flipCanvas = useRef<HTMLCanvasElement>(Object.assign(document.createElement("canvas"), { width: LIMBO_W, height: LIMBO_H }));
  const talkAfterMan = useRef(false);
  /** The hero sits on his stool in the park while he talks with the old man. */
  const parkSeat = useRef(false);
  /** Where the hero left the bus stop, so that he returns to the same square. */
  const exitY = useRef(2.75);
  const talkMan = useRef<() => void>(() => {});
  const [manStep, setManStep] = useState<ManStep | null>(null);
  const [picking, setPicking] = useState(false);
  /** What the player has asked the old man in this talk (so each question is offered once). */
  const [asked, setAsked] = useState({ what: false, sorry: false });
  const [practice, setPractice] = useState<PlayerSpell[] | null>(null);
  const outcome = useRef<{ result: "won" | "lost" | "draw"; kept: number }>({ result: "lost", kept: 0 });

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
      const flip = flipRef.current;
      if (!L.boarding && !h.seated && !flip) {
        const dx = h.tx - h.x;
        const dy = h.ty - h.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.05) {
          const s = Math.min(d, SPEED * dt);
          let nx = h.x + (dx / d) * s;
          let ny = h.y + (dy / d) * s;
          if (blocked(sceneRef.current, nx, ny) && !h.sitAfter) {
            // Slide round the bench instead of through it.
            if (!blocked(sceneRef.current, nx, h.y)) ny = h.y;
            else if (!blocked(sceneRef.current, h.x, ny)) nx = h.x;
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
          if (talkAfterMan.current) {
            talkAfterMan.current = false;
            talkMan.current();
          }
          if (h.sitAfter) {
            h.seated = true;
            h.sitAfter = false;
            h.x = HERO_SEAT.x;
            h.y = HERO_SEAT.y;
          }
        }
      }
      // Walking off the right-hand edge of the platform turns it over: the other side is a park. Off its left edge leads back.
      if (!L.boarding && !flip && stepRef.current === "wait") {
        if (sceneRef.current === "stop" && !L.busComing && !h.seated && h.x > WALK.x1 + 0.35) {
          exitY.current = h.y;
          flipRef.current = { t0: t, to: "park", swapped: false, heroX: 9 - h.x };
        } else if (sceneRef.current === "park" && h.x < WALK.x0 - 0.35) flipRef.current = { t0: t, to: "stop", swapped: false, heroX: h.x };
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
      const fl = flipRef.current;
      if (fl) {
        // The platform turns over: the hero stands on it as it swings up and round the right-hand edge.
        const forward = fl.to === "park";
        const p = Math.min(1, (t - fl.t0) / 2);
        const e = p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
        const th = e * Math.PI;
        const second = th > flipEdgeOn(forward);
        if (second && !fl.swapped) {
          fl.swapped = true;
          sceneRef.current = fl.to;
          setScene(fl.to);
          h.seated = false;
          h.moving = false;
        }
        const edgeX = fl.heroX;
        const stopHero = { seated: false as const, x: 9 - edgeX, y: PARK_ENTRY_Y, face: 1 as const, moving: false };
        const parkHero = { x: edgeX, y: PARK_ENTRY_Y, face: 1 as const, moving: false };
        const face: Scene = second ? fl.to : forward ? "stop" : "park";
        const og = flipCanvas.current.getContext("2d");
        if (og) {
          og.clearRect(0, 0, LIMBO_W, LIMBO_H);
          if (face === "park") drawPark(og, { t, tod, hero: parkHero, fade: 0, noSky: true });
          else drawLimbo(og, { t, tod, bus: null, door: 0, hero: stopHero, calling: false, fade: 0, noSky: true });
          drawSky(g, tod, t);
          g.save();
          const m = flipMatrix(face, forward, th);
          g.setTransform(...m);
          g.drawImage(flipCanvas.current, 0, 0);
          g.restore();
        }
        if (p >= 1) {
          flipRef.current = null;
          h.y = h.ty = PARK_ENTRY_Y;
          h.x = forward ? 0.2 : 8.8;
          h.tx = forward ? WALK.x0 + 1.4 : WALK.x1 - 1.4;
        }
        raf = requestAnimationFrame(loop);
        return;
      }
      if (sceneRef.current === "park") drawPark(g, { t, tod, hero: { x: h.x, y: h.y, face: h.face, moving: h.moving, seated: parkSeat.current }, fade: 0 });
      else drawLimbo(g, { t, tod, bus, door, hero: heroF, calling: L.calling, fade });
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
    if (flipRef.current) return;
    // Nothing else while they are talking.
    if (stepRef.current !== "wait" && stepRef.current !== "bus") return;
    if (sceneRef.current === "park") {
      if (stepRef.current !== "wait") return;
      const mx = ((e.clientX - r.left) / r.width) * LIMBO_W;
      const my = ((e.clientY - r.top) / r.height) * LIMBO_H;
      // Tap the old man to talk to him; walk over first if he is not close.
      if (Math.abs(mx - SEAT.man.x) < 12 && my < SEAT.man.feet + 4 && my > SEAT.man.feet - 40) {
        if (Math.hypot(h.x - MAN_TALK.x, h.y - MAN_TALK.y) < 2.2) {
          h.tx = h.x;
          h.ty = h.y;
          talkMan.current();
        } else {
          h.sitAfter = false;
          h.tx = MAN_TALK.x;
          h.ty = MAN_TALK.y;
          talkAfterMan.current = true;
        }
        return;
      }
      talkAfterMan.current = false;
      h.sitAfter = false;
      if (wx < WALK.x0 - 0.3) {
        h.tx = WALK.x0 - 1.2;
        h.ty = PARK_ENTRY_Y;
      } else {
        const [cx, cy] = clampWalk(wx, wy, "park");
        h.tx = cx;
        h.ty = cy;
      }
      return;
    }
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
    // Walking off the right-hand edge of the platform leads to its other side.
    if (wx > WALK.x1 + 0.3 && !live.current.busComing && stepRef.current === "wait") {
      if (h.seated) {
        h.seated = false;
        h.x = HERO_SEAT.x;
        h.y = BENCH_RECT.y1 + 0.2;
      }
      h.sitAfter = false;
      h.tx = WALK.x1 + 1.2;
      h.ty = PARK_ENTRY_Y;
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

  const man = personBox((SEAT.man.x / LIMBO_W) * 100, (SEAT.man.feet / LIMBO_H) * 100, 20, 38, LIMBO_W, LIMBO_H);
  const SECRET = 'Here is a secret about the bus. Tell her "idontdie", and you\'ll go back to the area where you died. Nothing lost.';
  const say = (m: ManStep, l: string) => {
    setLine(l);
    setManStep(m);
    setStep("man");
  };
  talkMan.current = () => {
    setAsked({ what: false, sorry: false });
    parkSeat.current = true;
    hero.current.x = hero.current.tx = PLAYER_STOOL.x;
    hero.current.y = hero.current.ty = PLAYER_STOOL.y;
    if (practiceDone()) say("greet", "Ah, you've come back. Please, sit. The board is set.");
    else say("hello", "Hello, young one. I'm Gertie's husband. You'll have met her at the bus stop.");
  };
  const closeMan = () => {
    if (parkSeat.current) {
      parkSeat.current = false;
      hero.current.x = hero.current.tx = MAN_TALK.x;
      hero.current.y = hero.current.ty = MAN_TALK.y;
    }
    setManStep(null);
    setLine("");
    setStep("wait");
  };
  /** The practice game is over: nothing is won or lost but what was learnt. The first time, he shares his secret. */
  const firstGame = useRef(true);
  const finishPractice = (result: "won" | "lost" | "draw") => {
    setPractice(null);
    firstGame.current = !practiceDone();
    markPracticeDone();
    setLastGame(result);
    say(
      "result",
      result === "won" ? "Well played, young one! That was a good test of those spells." : result === "draw" ? "A draw! Good game, young one." : "Good game. Those spells have some bite, haven't they?",
    );
  };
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
                ...(knowsLonely() ? [{ label: "Is your husband the old man in the park?", onPick: () => { setLine("I don't want to talk about it."); setStep("husband"); }, ocid: "quest.limbo.husband" }] : []),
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

      {step === "husband" && (
        <ComicBubble speaker={lady} avoid={[heroBox]} name="Old lady" onNext={askQuestion} nextLabel="Next" ocid="quest.limbo.lady_husband">
          {line}
        </ComicBubble>
      )}

      {step === "man" && manStep !== null && !picking && !practice && (
        <>
          {manStep !== null ? (
            <ComicBubble
              speaker={man}
              avoid={[heroBox]}
              name="Old man"
              ocid="quest.limbo.man"
              onNext={
                manStep === "greet"
                  ? () => {
                      const r = lastGame();
                      say(
                        "again",
                        r === "won"
                          ? "You beat me last time, you know. I've been thinking about it since."
                          : r === "draw"
                            ? "We left it level, you and I. I don't care for loose ends."
                            : "I had the better of you last time, but those spells of yours gave me a fright.",
                      );
                    }
                  : manStep === "bus"
                    ? () => say("again", "Now then. What shall it be?")
                    : manStep === "go"
                      ? () => setPicking(true)
                      : manStep === "bye"
                        ? closeMan
                        : manStep === "hello"
                  ? () => say("offer", "I can help you practise. We each take seven spells, the same seven, so it's a fair game. Shall we play?")
                  : manStep === "result"
                    ? () => (firstGame.current ? say("secret", SECRET) : say("again", "Another game whenever you like. I always have time for company."))
                    : manStep === "secret"
                      ? () => say("advice", "Now go back to the station, young one: off the edge of the park, the way you came. It's good to have had some company.")
                      : manStep === "gertie"
                        ? () => {
                            markLonely();
                            say("gertie2", "But she's angry with me now.");
                          }
                        : undefined
              }
              nextLabel="Next"
            >
              {line}
            </ComicBubble>
          ) : null}
          {manStep === "offer" && ready && (
            <ComicChoices
              hero={heroBox}
              avoid={[man]}
              ocid="quest.limbo.man_say"
              options={[
                { label: "Yes, let's play.", onPick: () => setPicking(true), ocid: "quest.limbo.man_play" },
                { label: "Not now.", onPick: closeMan, ocid: "quest.limbo.man_notnow" },
              ]}
            />
          )}
          {(manStep === "advice" || manStep === "again") && ready && (
            <ComicChoices
              hero={heroBox}
              avoid={[man]}
              ocid="quest.limbo.man_say"
              options={[
                { label: "Let's play.", onPick: () => say("go", "Splendid. Choose your seven."), ocid: "quest.limbo.man_again" },
                { label: "What was that about the bus?", onPick: () => say("bus", 'Tell her "idontdie", and you\'ll go back to the area where you died. Nothing lost. Then back to the station with you: off the edge of the park, the way you came.'), ocid: "quest.limbo.man_bus" },
                { label: "What do you do here all day?", onPick: () => say("day", "Sit. Play. Wait for somebody to sit across from me. Not many do."), ocid: "quest.limbo.man_day" },
                { label: "Goodbye.", onPick: () => say("bye", "Of course, young one. Don't be a stranger... it gets quiet out here."), ocid: "quest.limbo.man_bye" },
              ]}
            />
          )}
          {manStep === "day" && ready && (
            <ComicChoices
              hero={heroBox}
              avoid={[man]}
              ocid="quest.limbo.man_say"
              options={[
                { label: "Doesn't Gertie play with you?", onPick: () => say("gertie", "She taught me everything I know. We played right here, every evening, for years."), ocid: "quest.limbo.man_gertie" },
                { label: "Goodbye.", onPick: () => say("bye", "Of course, young one. Don't be a stranger... it gets quiet out here."), ocid: "quest.limbo.man_bye" },
              ]}
            />
          )}
          {(manStep === "gertie2" || manStep === "what" || manStep === "sorry") && ready && (
            <ComicChoices
              hero={heroBox}
              avoid={[man]}
              ocid="quest.limbo.man_say"
              options={[
                { label: "Let's play.", onPick: () => say("go", "Splendid. Choose your seven."), ocid: "quest.limbo.man_again" },
                ...(manStep !== "what" && !asked.what ? [{ label: "What happened?", onPick: () => { setAsked((a) => ({ ...a, what: true })); say("what", "I'd rather not say more."); }, ocid: "quest.limbo.man_what" }] : []),
                ...(manStep !== "sorry" && !asked.sorry ? [{ label: "I'm sorry to hear that.", onPick: () => { setAsked((a) => ({ ...a, sorry: true })); say("sorry", "Thank you, young one. That's kind of you."); }, ocid: "quest.limbo.man_sorry" }] : []),
                { label: "Goodbye.", onPick: () => say("bye", "Of course, young one. Don't be a stranger... it gets quiet out here."), ocid: "quest.limbo.man_bye" },
              ]}
            />
          )}
        </>
      )}
      {picking && (
        <SpellPicker
          onStart={(sp) => {
            setPicking(false);
            setPractice(sp);
          }}
          onCancel={() => {
            setPicking(false);
            closeMan();
          }}
        />
      )}
      {practice && <ParkFight spells={practice} onFinish={finishPractice} />}

      {step === "end" && (
        <ComicBubble speaker={lady} avoid={[heroBox]} name="Old lady" onNext={callBus} nextLabel="Next" ocid="quest.limbo.lady_end">
          {line}
        </ComicBubble>
      )}

      {step === "wait" && (
        <FrameBottom>
          <div className="flex justify-center">
            <p className="pointer-events-none rounded-full border border-amber-200/50 bg-black/60 px-3 py-1 text-xs text-amber-100">{scene === "park" ? "Tap the old man to talk to him. Walk off the left edge to go back." : "Tap the ground to walk. Tap the old lady to talk to her."}</p>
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
