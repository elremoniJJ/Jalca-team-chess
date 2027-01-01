import { useEffect, useRef, useState } from "react";
import { BOX_DOOR, HERO_MAX, COURAGE_TIME, FREDDY_HP, PH, PW, PlainScene, type Banner, type PlainPhase } from "../lib/quest/forum/plain";
import { BOX_TALK, LOCKS, RELEASE_LINES, RESCUE_LINES } from "../lib/quest/forum/locks";
import { LOOKS, drawPerson, type Look } from "../lib/quest/forum/art";
import { setCouragePaused } from "../lib/quest/forum/courage";
import { drawPlainVista } from "../lib/quest/forum/plain-vista";
import { VH, VW } from "../lib/quest/forum/vista";
import { TIMES_OF_DAY, TIME_LABEL, VIEW_H, VIEW_W, type TimeOfDay } from "../lib/quest/forum/scene";
import { TS } from "../lib/quest/forum/world";
import { BagButton, useBagScreen, useInventory } from "./InventoryBag";
import { ITEM_INFO } from "../lib/quest/inventory";
import { DeathScene } from "./DeathScene";
import { heroWord } from "../lib/quest/hero-gender";
import { useDragLook } from "./useDragLook";
import { CanyonFrame, FrameBottom, FrameBubble, FrameCard, personBox, type PicBox, FrameTop, frameBtn, frameGold } from "./CanyonFrame";
import { HeartRow } from "./Hearts";
import { QuestBoxa } from "./QuestBoxa";
import { partyStool } from "../lib/quest/forum/party-jobs";
import { questPerk } from "../lib/quest/forum/errands";
import { BOXA_CARD_STEP, BOXA_HINT_STEP, PHASMA, PHASMA_DONE_STEP } from "../lib/quest/forum/phasma";

interface SnakePlainProps {
  tod: TimeOfDay;
  /** How far the Dionysus quest has got: 3 = Freddy beaten, 4 = cowlevel and Spoon freed. Read once, when the plain is entered. */
  step: number;
  /** How far Phasma's quest has got (9 or more: there is a hatch down into the boxa). */
  phasmaStep?: number;
  onPhasma?: (perks: string[]) => void;
  /** Phasma hands over the Doxa note. */
  onDoxa?: () => void;
  /** A step of the quest has been reached. */
  onStep: (n: 3 | 4) => void;
  /** The hero walked back out of the plain (south edge). */
  onLeave: () => void;
  /** Too many bites: he ran all the way back to the crossroads. */
  onFled: () => void;
  /** The snake killed him: after the death scene, back to the quest boxes. */
  onDied?: () => void;
}

interface Hud {
  hp: number;
  courage: number;
  phase: PlainPhase;
  banner: Banner | null;
  strikeOpen: boolean;
  diving: boolean;
  snakeReady: boolean;
  afraid: boolean;
  hasWeapon: boolean;
  fleeDone: boolean;
  /** How many times Freddy has put the hero in the box. */
  carried: number;
  /** How many times terror has seized the hero. */
  terror: number;
  freddyHp: number | null;
  boxOpen: boolean;
  freddyDone: boolean;
  /** The speech bubble of the box opening: who speaks, what, and where over the picture (0 to 1). */
  relWho: "" | "cow" | "spoon";
  relName: string;
  relText: string;
  relX: number;
  relY: number;
}
type Line = { who: string; text: string };

const COW: Look = LOOKS.cow;
const SPOON: Look = LOOKS.spoon;

/** cowlevel and Spoon, standing in the dark of the box. */
function Pair({ rescued }: { rescued: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    g.clearRect(0, 0, 64, 24);
    g.imageSmoothingEnabled = false;
    drawPerson(g, COW, 18, 22, 1, 0);
    drawPerson(g, SPOON, 46, 22, -1, 0);
    if (!rescued) {
      g.fillStyle = "rgba(0,0,0,0.35)";
      g.fillRect(0, 0, 64, 24);
    }
  }, [rescued]);
  return <canvas ref={ref} width={64} height={24} className="mx-auto block h-12 w-32" style={{ imageRendering: "pixelated" }} role="img" aria-label="cowlevel and Spoon" />;
}

/** The first sight of the plain, animated, behind the introduction. */
function PlainVista() {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    let raf = 0;
    const loop = (now: number) => {
      drawPlainVista(g, now / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <canvas
      ref={ref}
      width={VW}
      height={VH}
      data-ocid="quest.plain.vista"
      className="absolute inset-0 h-full w-full"
      style={{ imageRendering: "pixelated" }}
      role="img"
      aria-label="A wide grey plain under a dusk sky. A huge locked box stands far away, and flying snakes wheel above it."
    />
  );
}

/**
 * The Snake Plain. Tap the ground to walk. Flying snakes dive at you one at a time: their shadows circle you first.
 * Fear freezes you; the Orc horn (from the bag) gives a minute of courage. With courage and a weapon in hand,
 * tap a diving snake to hit it. At one hit point you run back to the crossroads.
 *
 * At the far end stands a locked box, and Freddy Longarms. Beat him, and the five locks ask five questions.
 * Caught by him, you are put in the box, and the way out is the Waifu, or the folding chair and the clock.
 */
export function SnakePlain({ tod, step, phasmaStep = 0, onPhasma, onDoxa, onStep, onLeave, onFled, onDied }: SnakePlainProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<PlainScene | null>(null);
  const [carrySeen, setCarrySeen] = useState(0);
  const [terrorSeen, setTerrorSeen] = useState(0);
  const inv = useInventory();
  const invRef = useRef(inv);
  invRef.current = inv;
  const todRef = useRef(tod);
  todRef.current = tod;
  const stepRef = useRef(step);
  const [boxa, setBoxa] = useState(false);
  const [gotCard, setGotCard] = useState(false);
  const [started, setStarted] = useState(false);
  const startedRef = useRef(false);
  const doneRef = useRef(false);
  const leaveCb = useRef(onLeave);
  leaveCb.current = onLeave;
  const stepCb = useRef(onStep);
  stepCb.current = onStep;
  const [hud, setHud] = useState<Hud>({ hp: HERO_MAX, courage: 0, phase: "play", banner: null, strikeOpen: false, diving: false, snakeReady: false, afraid: true, hasWeapon: false, fleeDone: false, carried: 0, terror: 0, freddyHp: null, boxOpen: step >= 4, freddyDone: step >= 3, relWho: "", relName: "", relText: "", relX: 0.5, relY: 0.3 });
  const hasHorn = !!inv?.items.includes("horn");
  const hasChair = !!inv?.items.includes("chair") || partyStool();

  // The locks, the release, and the inside of the box.
  const [lock, setLock] = useState(0);
  const [lockMsg, setLockMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [rel, setRel] = useState<Line[] | null>(null);
  const [relI, setRelI] = useState(0);
  const [talk, setTalk] = useState<{ who: "cow" | "spoon"; stage: 0 | 1 } | null>(null);
  const [sat, setSat] = useState(false);
  const [presses, setPresses] = useState(0);
  const [todI, setTodI] = useState(() => Math.max(0, TIMES_OF_DAY.indexOf(tod)));
  const [inside, setInside] = useState(0);
  // Tapping the hero opens a small menu beside him: the bag, the Waifu, what he holds.
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  // The game stands still while the hero's menu or his bag is open.
  const menuRef = useRef(menu);
  menuRef.current = menu;

  useBagScreen("plain", {
    useTool: (id) => {
      const sc = sceneRef.current;
      if (!sc) return null;
      if (id === "horn") {
        sc.blowHorn();
        invRef.current?.setOpen(false);
        return null;
      }
      if (id === "hammer" || id === "torch" || id === "lantern") {
        invRef.current?.hold(id);
        return id === "hammer" ? "You take the hammer in hand." : id === "lantern" ? "You take the lantern in hand." : "You take the torch in hand.";
      }
      return null;
    },
  });

  useEffect(() => {
    const scene = new PlainScene(stepRef.current);
    sceneRef.current = scene;
    const g = canvasRef.current?.getContext("2d");
    if (!g) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const iv = invRef.current;
      scene.tod = todRef.current;
      scene.held = iv?.held ?? null;
      scene.robotOn = iv?.power?.id === "sloth";
      scene.paused = !startedRef.current || !!iv?.open || !!menuRef.current || scene.phase === "box" || scene.phase === "intro" || scene.phase === "boxed";
      // The courage waits while the game does.
      setCouragePaused(scene.paused);
      scene.update(dt);
      scene.draw(g, now / 1000);
      if (scene.justDefeated) {
        scene.justDefeated = false;
        stepCb.current(3);
      }
      if (scene.justReleased) {
        scene.justReleased = false;
        setLock(0);
        setLockMsg(null);
        stepCb.current(4);
      }
      if (scene.exited && !doneRef.current) {
        doneRef.current = true;
        leaveCb.current();
        return;
      }
      acc += dt;
      if (acc > 0.08) {
        acc = 0;
        const bubble = scene.relBubble;
        const next: Hud = {
          hp: scene.hp,
          courage: Math.round(scene.courage * 10) / 10,
          phase: scene.phase,
          banner: scene.banner,
          strikeOpen: scene.strikeOpen,
          diving: scene.diving,
          snakeReady: scene.snakeReady,
          afraid: scene.afraid,
          hasWeapon: scene.hasWeapon,
          fleeDone: scene.fleeDone,
          carried: scene.carried,
          terror: scene.terror,
          freddyHp: scene.freddy && scene.fight ? scene.freddy.hp : null,
          boxOpen: scene.boxOpen,
          freddyDone: scene.freddyDone,
          relWho: bubble?.who ?? "",
          relName: bubble?.name ?? "",
          relText: bubble?.text ?? "",
          relX: bubble ? Math.round(bubble.x * 1000) / 1000 : 0.5,
          relY: bubble ? Math.round(bubble.y * 1000) / 1000 : 0.3,
        };
        setHud((h) => ((Object.keys(next) as (keyof Hud)[]).every((k) => h[k] === next[k]) ? h : next));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      setCouragePaused(false);
    };
  }, []);

  // He has run all the way back across the plain: straight on to the crossroads, with no card to read.
  useEffect(() => {
    if (hud.fleeDone) onFled();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hud.fleeDone]);

  // Time spent in the box (for the way out when nothing else works).
  useEffect(() => {
    if (hud.phase !== "boxed") {
      setInside(0);
      setTalk(null);
      setSat(false);
      setPresses(0);
      return;
    }
    const id = window.setInterval(() => setInside((n) => n + 1), 1000);
    return () => window.clearInterval(id);
  }, [hud.phase]);

  const look = useDragLook({
    viewW: VIEW_W,
    viewH: VIEW_H,
    pan: (dx, dy) => sceneRef.current?.panBy(dx, dy),
    stopLook: () => {
      if (sceneRef.current) sceneRef.current.free = false;
    },
    onTap: (e) => onTap(e),
  });
  const onTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const scene = sceneRef.current;
    const cv = canvasRef.current;
    if (!scene || !cv || !startedRef.current) return;
    if (menuRef.current) {
      setMenu(null);
      return;
    }
    if (scene.paused || scene.phase === "release") return;
    const rect = cv.getBoundingClientRect();
    const wx = ((e.clientX - rect.left) / rect.width) * VIEW_W + scene.cam.x;
    const wy = ((e.clientY - rect.top) / rect.height) * VIEW_H + scene.cam.y;
    if (scene.tapStrike(wx, wy)) return;
    if (scene.tapFreddy(wx, wy)) return;
    if (scene.diving) return;
    if (Math.abs(wx - scene.hx * TS) < 12 && wy > scene.hy * TS - 14 && wy < scene.hy * TS + 10) {
      scene.path = [];
      setMenu((m) => (m ? null : { x: (scene.hx * TS - scene.cam.x) / VIEW_W, y: (scene.hy * TS - 6 - scene.cam.y) / VIEW_H }));
      return;
    }
    setMenu(null);
    scene.walkTo(Math.max(0, Math.min(PH - 1, Math.floor(wy / TS))), Math.max(0, Math.min(PW - 1, Math.floor(wx / TS))));
  };

  /** The box is open: the four lines, and then it is done. */
  const beginRelease = (lines: Line[]) => {
    setRel(lines);
    setRelI(0);
  };
  const finishRelease = () => {
    setRel(null);
    setLock(0);
    setLockMsg(null);
    stepCb.current(4);
    sceneRef.current?.releaseFromBox();
  };

  const answerLock = (i: number) => {
    const q = LOCKS[lock];
    if (i === q.right) setLockMsg({ ok: true, text: q.why });
    else setLockMsg({ ok: false, text: q.wrong });
  };
  const nextLock = () => {
    setLockMsg(null);
    if (lock + 1 >= LOCKS.length) {
      // The locks fall off one by one, the lid opens, and cowlevel and Spoon climb out: all shown on the picture.
      sceneRef.current?.startRelease();
    } else setLock(lock + 1);
  };

  const pressClock = () => {
    const n = presses + 1;
    setTodI((i) => (i + 1) % TIMES_OF_DAY.length);
    setPresses(n);
    if (n >= 7) beginRelease([...RESCUE_LINES, ...RELEASE_LINES, { who: "Dionysus", text: "Off you go, all of you. I will see you back in town. Don't be scared." }]);
  };

  const held = inv?.held ?? null;
  const tone = hud.banner?.who === "bad" ? "text-red-200" : hud.banner?.who === "waifu" ? "text-pink-200" : "text-amber-100";
  const pct = Math.round((hud.courage / COURAGE_TIME) * 100);
  const fighting = hud.freddyHp !== null;
  const inBox = hud.phase === "boxed" && !rel;
  const hatch = hud.phase === "box" && hud.boxOpen && phasmaStep >= BOXA_HINT_STEP && phasmaStep < PHASMA_DONE_STEP && !rel && !boxa;
  const q = LOCKS[Math.min(lock, LOCKS.length - 1)];
  const todLabel = TIME_LABEL[TIMES_OF_DAY[todI]];
  const line = rel ? rel[Math.min(relI, rel.length - 1)] : null;

  /** Everyone standing on the picture: speech bubbles keep off them. */
  const peopleOnPicture = (): PicBox[] => {
    const sc = sceneRef.current;
    if (!sc) return [];
    const pc = (v: number, max: number) => (v / max) * 100;
    const out: PicBox[] = [personBox(pc(sc.hx * TS - sc.cam.x, VIEW_W), pc(sc.hy * TS - sc.cam.y + 7, VIEW_H), 14, 26, VIEW_W, VIEW_H)];
    if (sc.freddy) out.push(personBox(pc(sc.freddy.x * TS - sc.cam.x, VIEW_W), pc(sc.freddy.y * TS - sc.cam.y + 7, VIEW_H), 14, 28, VIEW_W, VIEW_H));
    return out;
  };

  return (
    <CanyonFrame ratio={VIEW_W / VIEW_H} z={55} ocid="quest.plain">
      {hud.terror > terrorSeen && (
        <DeathScene
          kind="terror"
          onDone={() => {
            if (sceneRef.current) sceneRef.current.hold = false;
            setTerrorSeen(hud.terror);
          }}
        />
      )}
      {hud.carried > carrySeen && <DeathScene kind="freddyBox" onDone={() => setCarrySeen(hud.carried)} />}
      {hud.phase === "dead" && <DeathScene kind="snake" onDone={() => (onDied ?? onFled)()} />}
      <canvas
        ref={canvasRef}
        width={VIEW_W}
        height={VIEW_H}
        {...look}
        data-ocid="quest.plain.canvas"
        className="block w-full touch-none"
        style={{ imageRendering: "pixelated", aspectRatio: `${VIEW_W} / ${VIEW_H}` }}
        role="img"
        aria-label="A wide grey plain dotted with boulders, with a huge locked box at the far end. Tap the ground to walk."
      />

      {!started && <PlainVista />}

      <FrameTop>
        <BagButton />
        <span className="flex items-center gap-0.5 text-base leading-none" data-ocid="quest.plain.hp" aria-label={`${hud.hp} of ${HERO_MAX} hit points`}>
          <HeartRow hp={hud.hp} max={HERO_MAX} />
        </span>
        <span className="flex items-center gap-1.5 text-xs" data-ocid="quest.plain.courage" aria-label={`Courage ${Math.ceil(hud.courage)} seconds`}>
          <span className={hud.courage > 0 ? "text-amber-200" : "text-white/60"}>{hud.courage > 0 ? "Courage" : "Afraid"}</span>
          <span className="block h-2.5 w-20 overflow-hidden rounded-full border border-amber-200/50 bg-black/50">
            <span className="block h-full bg-amber-300" style={{ width: `${pct}%` }} />
          </span>
        </span>
        {fighting && (
          <span className="flex items-center gap-0.5 text-xs text-green-200" data-ocid="quest.plain.freddy_hp" aria-label={`Freddy has ${hud.freddyHp} of ${FREDDY_HP} hits left`}>
            Freddy
            <HeartRow hp={hud.freddyHp ?? 0} max={FREDDY_HP} full="#4ade80" className="text-xs" />
          </span>
        )}
        <span className="rounded-md border border-white/30 bg-black/50 px-2 py-0.5 text-xs text-white/85" data-ocid="quest.plain.held">
          {held ? `In hand: ${ITEM_INFO[held].name}` : "Hands empty"}
        </span>
        <span className="text-xs text-white/60">{TIME_LABEL[tod]}</span>
      </FrameTop>

      {hud.phase === "release" && hud.relWho && (
        <FrameBubble ax={hud.relX * 100} ay={hud.relY * 100} avoid={peopleOnPicture()} tone="paper" ocid="quest.plain.bubble">
          <p className="text-xs font-bold text-stone-600">{hud.relName}</p>
          <p className="text-sm leading-snug">{hud.relText}</p>
          <button type="button" onClick={() => sceneRef.current?.relNext()} data-ocid="quest.plain.bubble_next" className="mt-1 rounded-full border border-stone-500 bg-amber-100 px-3 py-0.5 text-xs font-medium text-stone-900 hover:bg-amber-200">
            Next
          </button>
        </FrameBubble>
      )}

      {menu && started && inv && !inv.open && hud.phase === "play" && (
        <div
          className="absolute z-20 w-52 rounded-lg border border-amber-200/50 bg-stone-950/90 px-2 py-2 text-white"
          style={{
            top: `${Math.min(Math.max(menu.y * 100, 30), 70)}%`,
            transform: "translateY(-50%)",
            ...(menu.x < 0.55 ? { left: `calc(${menu.x * 100}% + 26px)` } : { right: `calc(${(1 - menu.x) * 100}% + 26px)` }),
          }}
          data-ocid="quest.plain.hero_menu"
        >
          <div className="mb-1 flex items-center justify-between">
            <p className="text-xs text-amber-100">What you carry</p>
            <button type="button" onClick={() => setMenu(null)} data-ocid="quest.plain.hero_menu_close" className="rounded-full border border-white/50 px-2 py-0.5 text-xs hover:bg-white/10">
              Close
            </button>
          </div>
          <div className="flex flex-col items-stretch gap-1.5">
            <BagButton className="rounded-full border border-amber-200/60 bg-black/40 px-3 py-1 text-xs hover:bg-white/10" ocid="quest.plain.hero_bag" />
            {inv.items.includes("waifu") && (
              <button
                type="button"
                onClick={() => {
                  setMenu(null);
                  inv.use("waifu");
                }}
                data-ocid="quest.plain.hero_waifu"
                className="rounded-full border border-pink-200/60 bg-black/40 px-3 py-1 text-xs hover:bg-white/10"
              >
                Ask the Waifu to teleport you
              </button>
            )}
            <p className="text-xs text-white/70">{inv.held ? `In hand: ${ITEM_INFO[inv.held].name}` : "Your hands are empty."}</p>
            {inv.held && (
              <button type="button" onClick={() => inv.hold(null)} data-ocid="quest.plain.hero_hold_none" className="rounded-full border border-white/40 px-3 py-1 text-xs hover:bg-white/10">
                Hold nothing
              </button>
            )}
          </div>
        </div>
      )}

      <FrameBottom>
        {!started && (
          <FrameCard ocid="quest.plain.intro" compact>
            <p className="text-xs font-medium text-amber-100">The Snake Plain</p>
            <p className="text-xs leading-relaxed">The trees stop. A wide grey plain, a few lonely rocks, and far away a huge locked box. Something dark wheels in the sky.</p>
            <ul className="list-disc space-y-0.5 pl-4 text-xs leading-relaxed text-white/85">
              <li>Tap the ground to walk, and yourself for your bag. Walk south to leave.</li>
              <li>Flying snakes dive one at a time. Without courage you bolt for the crossroads. {hasHorn ? "Use the Orc horn from your bag to be brave for a minute." : "You have nothing against fear yet. Somebody in the ghost town may know what you need."}</li>
              <li>Hold a weapon from your bag and tap a snake as it dives. At one hit point, the next bite kills you.</li>
            </ul>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  startedRef.current = true;
                  setStarted(true);
                }}
                data-ocid="quest.plain.start"
                className={frameGold}
              >
                Walk onto the plain
              </button>
              <button type="button" onClick={onLeave} data-ocid="quest.plain.back" className={frameGold}>
                Back to the crossroads
              </button>
            </div>
          </FrameCard>
        )}

        {started && hud.phase === "play" && hud.snakeReady && (
          <p className="text-center text-sm font-bold text-amber-100" data-ocid="quest.plain.tap_hint">
            Tap the snake!
          </p>
        )}
        {started && hud.phase === "play" && hud.diving && !hud.strikeOpen && !hud.snakeReady && (
          <p className="text-center text-sm font-medium text-red-200" data-ocid="quest.plain.hint">
            {hud.afraid ? "You are terrified!" : "You have nothing to fight with! Take a weapon in hand from your bag."}
          </p>
        )}
        {started && hud.strikeOpen && !hud.diving && (
          <p className="text-center text-sm font-bold text-amber-100" data-ocid="quest.plain.tap_freddy">
            Strike now! Tap Freddy or his hands!
          </p>
        )}
        {started && hud.phase !== "box" && hud.phase !== "intro" && hud.phase !== "boxed" && !hud.fleeDone && !hud.strikeOpen && hud.banner && (
          <p className={`text-center text-sm ${tone}`} data-ocid="quest.plain.banner">
            {hud.banner.text}
          </p>
        )}
        {started && hud.phase === "play" && !hud.banner && !hud.diving && (
          <p className="text-center text-xs text-white/70">Tap the ground to walk. Tap yourself to open your bag. The huge box, and Freddy Longarms, are far to the north. Walk back south to leave.</p>
        )}

        {hud.phase === "intro" && (
          <>
            {(() => {
              const sc = sceneRef.current;
              // Freddy steps out at the box's door before he is drawn, so the bubble stands at the door until then.
              const f = sc?.freddy ?? { x: BOX_DOOR.c + 0.5, y: BOX_DOOR.r + 0.5 };
              const pct = (v: number, max: number) => Math.max(0, Math.min(100, (v / max) * 100));
              const ax = sc && f ? pct(f.x * TS - sc.cam.x, VIEW_W) : 50;
              const ay = sc && f ? pct(f.y * TS - sc.cam.y + 7, VIEW_H) : 40;
              const speaker = personBox(ax, ay, 14, 28, VIEW_W, VIEW_H);
              return (
                <FrameBubble ax={ax} ay={ay} speaker={speaker} avoid={peopleOnPicture()} tone="red" ocid="quest.plain.freddy_speech">
                  <p className="text-[10px] italic text-red-200/80">A man in a green jacket steps out from behind the box. He takes his hands out of his pockets, and his arms keep coming, all the way down to his knees.</p>
                  <p>
                    <span className="font-medium text-red-200">Freddy Longarms: </span>"Nobody opens that box. cowlevel and Spoon are staying right where they are. Go home, friend. Or keep them company."
                  </p>
                </FrameBubble>
              );
            })()}
            <FrameCard tone="red" ocid="quest.plain.freddy_intro">
              <ul className="list-disc space-y-0.5 pl-4 text-xs leading-snug text-white/85">
                <li>Tap his hands (or him) to knock them away before they land. A landed hit costs a heart, and at one heart you are put in the box.</li>
                <li>He can only be hit from behind. Hide behind the box and let him come looking. When he turns the corner, startled, tap him. Three hits beat him.</li>
                <li>The Waifu pillow only dazes him for three seconds, so another weapon can then hit.</li>
              </ul>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => sceneRef.current?.beginFight()} data-ocid="quest.plain.fight" className={frameGold}>
                  Stand and fight
                </button>
                <button type="button" onClick={() => sceneRef.current?.leaveBox()} data-ocid="quest.plain.freddy_back" className={frameGold}>
                  Step back
                </button>
              </div>
            </FrameCard>
          </>
        )}

        {hud.phase === "box" && !rel && hud.boxOpen && (
          <FrameCard ocid="quest.plain.box_open">
            <p className="text-xs font-medium text-amber-100">The open box</p>
            <p className="text-xs leading-relaxed">The lid stands open, the five padlocks lie in the dust, and the box is empty. cowlevel and Spoon have gone home. It is quite a big box, now that nobody is in it.</p>
            <button type="button" onClick={() => sceneRef.current?.leaveBox()} data-ocid="quest.plain.box_back" className={frameGold}>
              Step back
            </button>
          </FrameCard>
        )}

        {hatch && (
          <FrameCard ocid="quest.plain.hatch">
            <p className="text-xs font-medium text-amber-100">A hatch in the dust</p>
            <p className="text-xs leading-relaxed">At the foot of the box lies an old trapdoor with an iron ring. Cold air comes up from below, and a smell of damp wood.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setBoxa(true)} data-ocid="quest.plain.hatch_down" className={frameGold}>
                Climb down the hatch
              </button>
              <button type="button" onClick={() => sceneRef.current?.leaveBox()} data-ocid="quest.plain.hatch_back" className={frameGold}>
                Step back
              </button>
            </div>
          </FrameCard>
        )}

        {hud.phase === "box" && !rel && !hud.boxOpen && hud.freddyDone && (
          <FrameCard ocid="quest.plain.locks">
            <p className="text-xs font-medium text-amber-100">{q.title}</p>
            <p className="text-xs text-white/60">{lock} of {LOCKS.length} locks open. From inside the box, two small voices say: "Please hurry."</p>
            <p className="text-xs leading-relaxed">{q.ask}</p>
            {!lockMsg?.ok && (
              <div className="grid gap-2">
                {q.options.map((o, i) => (
                  <button key={o} type="button" onClick={() => answerLock(i)} data-ocid="quest.plain.lock_option" className={frameGold}>
                    {o}
                  </button>
                ))}
              </div>
            )}
            {lockMsg && (
              <p className={`text-xs leading-relaxed ${lockMsg.ok ? "text-green-200" : "text-red-200"}`} data-ocid="quest.plain.lock_msg">
                {lockMsg.ok ? "Click! The lock falls open. " : ""}
                {lockMsg.text}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {lockMsg?.ok && (
                <button type="button" onClick={nextLock} data-ocid="quest.plain.lock_next" className={frameGold}>
                  {lock + 1 >= LOCKS.length ? "Lift the lid" : "Next lock"}
                </button>
              )}
              <button type="button" onClick={() => sceneRef.current?.leaveBox()} data-ocid="quest.plain.box_back" className={frameGold}>
                Step back
              </button>
            </div>
          </FrameCard>
        )}

        {inBox && (
          <FrameCard tone="red" ocid="quest.plain.inside">
            <p className="text-xs font-medium text-red-200">Inside the box</p>
            <Pair rescued={false} />
            <p className="text-xs leading-relaxed">
              It is dark, it smells of old wood, and you are not alone. cowlevel and Spoon are sitting against the far wall. Outside, Freddy Longarms laughs, and his footsteps go away.
            </p>
            {talk ? (
              <div className="space-y-2" data-ocid="quest.plain.talk">
                <p className="text-xs text-amber-100">
                  {talk.who === "cow" ? "cowlevel" : "Spoon"}: {talk.stage === 0 ? BOX_TALK[talk.who].ask : BOX_TALK[talk.who].after}
                </p>
                {talk.stage === 0 ? (
                  <button type="button" onClick={() => setTalk({ who: talk.who, stage: 1 })} data-ocid="quest.plain.talk_reply" className={frameGold}>
                    {BOX_TALK[talk.who].answer}
                  </button>
                ) : (
                  <button type="button" onClick={() => setTalk(null)} data-ocid="quest.plain.talk_end" className={frameGold}>
                    Never mind
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setTalk({ who: "cow", stage: 0 })} data-ocid="quest.plain.talk_cow" className={frameGold}>
                  Talk to cowlevel
                </button>
                <button type="button" onClick={() => setTalk({ who: "spoon", stage: 0 })} data-ocid="quest.plain.talk_spoon" className={frameGold}>
                  Talk to Spoon
                </button>
              </div>
            )}
            <p className="text-xs leading-relaxed text-white/70">
              {hasChair ? `You have your folding chair. ${heroWord("A gentleman can sit anywhere. While he sits, the clock listens to him.", "A lady can sit anywhere. While she sits, the clock listens to her.")}` : "Is there a way out? The Waifu pillow could teleport you out, but she can take only you. Henry's folding chair might do something with the clock."}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {hasChair && !sat && (
                <button type="button" onClick={() => setSat(true)} data-ocid="quest.plain.sit" className={frameGold}>
                  Unfold the folding chair and sit
                </button>
              )}
              {hasChair && sat && (
                <>
                  <button type="button" onClick={pressClock} data-ocid="quest.plain.time" className="rounded-full border border-white/40 px-3 py-1 text-xs text-white/80 hover:bg-white/10" aria-label={`Time of day: ${todLabel}. Tap to change.`}>
                    {todLabel} · tap to change
                  </button>
                  <button type="button" onClick={() => setSat(false)} data-ocid="quest.plain.stand" className={frameBtn}>
                    Stand up
                  </button>
                  {presses > 0 && <span className="text-xs text-white/60">{presses} of 7</span>}
                </>
              )}
              {inside >= 25 && (
                <button
                  type="button"
                  onClick={() => {
                    setSat(false);
                    onFled();
                  }}
                  data-ocid="quest.plain.give_up"
                  className={frameGold}
                >
                  Wait for Freddy to let you go
                </button>
              )}
            </div>
          </FrameCard>
        )}

        {rel && line && (
          <FrameCard tone="pink" ocid="quest.plain.release">
            <Pair rescued />
            <p className={line.who ? "text-xs leading-relaxed text-amber-100" : "text-xs italic leading-relaxed text-white/80"} data-ocid="quest.plain.release_line">
              {line.who ? `${line.who}: ${line.text}` : line.text}
            </p>
            <button type="button" onClick={() => (relI + 1 >= rel.length ? finishRelease() : setRelI(relI + 1))} data-ocid="quest.plain.release_next" className={frameGold}>
              {relI + 1 >= rel.length ? "Done" : "Next"}
            </button>
          </FrameCard>
        )}
      </FrameBottom>
      {boxa && (
        <QuestBoxa
          card={phasmaStep < BOXA_CARD_STEP && !gotCard}
          hasCard={phasmaStep >= BOXA_CARD_STEP || gotCard}
          onEscaped={() => {
            // 11: out of the boxa with the last card paid for. 12: Phasma has gone to Solana, and the quest is over.
            onPhasma?.([questPerk(PHASMA, 11), questPerk(PHASMA, PHASMA_DONE_STEP)]);
            onDoxa?.();
            setBoxa(false);
          }}
          onCard={() => {
            setGotCard(true);
            onPhasma?.([questPerk(PHASMA, BOXA_CARD_STEP)]);
          }}
          onLeave={() => setBoxa(false)}
        />
      )}
    </CanyonFrame>
  );
}
