import { useEffect, useRef, useState } from "react";
import { BH, BW, BeachScene, type BeachHud } from "../lib/quest/forum/beach";
import { SLIP_LIMIT, boatsCome, fudStyle } from "../lib/quest/forum/fud";
import { ITEM_INFO, type ItemId } from "../lib/quest/inventory";
import { TIMES_OF_DAY, TIME_LABEL, type TimeOfDay } from "../lib/quest/forum/scene";
import { BagButton, useBagScreen, useInventory } from "./InventoryBag";
import { CanyonFrame, FrameBottom, FrameBubble, FrameCard, FrameTop, frameBtn, frameGold, personBox, type PicBox } from "./CanyonFrame";

export interface DuskResult {
  success: boolean;
  fuss: boolean;
  slipped: number;
  kills: number;
  mistakes: number;
  /** He left the beach before the dusk was over. */
  abandoned: boolean;
}

interface FudBeachProps {
  tod: TimeOfDay;
  /** The player turned the hours (only the folding chair can). */
  onTod: (t: TimeOfDay) => void;
  hasChair: boolean;
  /** Dusks won in a row, and how many the errand asks for now. */
  streak: number;
  goal: number;
  /** A dusk is over (won, or lost, or given up). */
  onDusk: (r: DuskResult) => void;
  /** Back to the town. */
  onLeave: () => void;
}

const WEAPONS: ItemId[] = ["club", "waifu", "hammer", "chair"];
const SAFE: ItemId[] = ["club", "waifu"];

/**
 * The beach east of the ghost town. At dusk the boats of the bards row in. Tap a bard to walk up to him and read his
 * song: club it if it is an exaggeration, hear him out if it is the truth.
 */
export function FudBeach({ tod, onTod, hasChair, streak, goal, onDusk, onLeave }: FudBeachProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<BeachScene | null>(null);
  const inv = useInventory();
  const invRef = useRef(inv);
  invRef.current = inv;
  const todRef = useRef(tod);
  todRef.current = tod;
  const streakRef = useRef(streak);
  streakRef.current = streak;
  const duskCb = useRef(onDusk);
  duskCb.current = onDusk;
  const leaveCb = useRef(onLeave);
  leaveCb.current = onLeave;
  const reported = useRef(false);
  const doneRef = useRef(false);
  const [run, setRun] = useState(0);
  const [armed, setArmed] = useState(false);
  const [hud, setHud] = useState<BeachHud>({
    phase: "calm", wave: 0, waves: 3, onBeach: 0, slipped: 0, fuss: false, mistakes: 0, kills: 0, clubbed: 0, heardOut: 0, card: null, banner: "", bannerTone: "info", success: false,
  });
  const held = inv?.held ?? null;
  const heldRef = useRef(held);
  heldRef.current = held;

  useBagScreen("beach", {});

  const report = (r: DuskResult) => {
    if (reported.current) return;
    reported.current = true;
    duskCb.current(r);
  };

  useEffect(() => {
    reported.current = false;
    const scene = new BeachScene(todRef.current, streakRef.current);
    sceneRef.current = scene;
    const g = canvasRef.current?.getContext("2d");
    if (!g) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      scene.held = heldRef.current;
      scene.robotOn = invRef.current?.power?.id === "sloth";
      scene.paused = !!invRef.current?.open || scene.cardBard !== null;
      if (scene.tod !== todRef.current) scene.setTod(todRef.current);
      scene.update(dt);
      scene.draw(g);
      if (scene.phase === "verdict" && !reported.current) {
        report({ success: scene.success, fuss: scene.fuss, slipped: scene.slipped, kills: scene.kills, mistakes: scene.mistakes, abandoned: false });
      }
      if (scene.exited && !doneRef.current) {
        doneRef.current = true;
        if (scene.phase === "play") report({ success: false, fuss: scene.slipped > SLIP_LIMIT, slipped: scene.slipped, kills: scene.kills, mistakes: scene.mistakes, abandoned: true });
        leaveCb.current();
        return;
      }
      acc += dt;
      if (acc > 0.08) {
        acc = 0;
        const next = scene.hud();
        setHud((h) => ((Object.keys(next) as (keyof BeachHud)[]).every((k) => (k === "card" ? h.card?.id === next.card?.id : h[k] === next[k])) ? h : next));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [run]);

  const onTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const scene = sceneRef.current;
    const cv = canvasRef.current;
    if (!scene || !cv || scene.paused) return;
    const rect = cv.getBoundingClientRect();
    scene.tap(((e.clientX - rect.left) / rect.width) * BW, ((e.clientY - rect.top) / rect.height) * BH);
  };

  const choose = (action: "club" | "hear") => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (action === "club") {
      let w = invRef.current?.held ?? null;
      if (!w && invRef.current?.items.includes("club")) {
        w = "club";
        invRef.current.hold("club");
      }
      scene.held = w;
    }
    scene.choose(action);
  };

  const pc = (v: number, max: number) => (v / max) * 100;
  const people = (): PicBox[] => {
    const sc = sceneRef.current;
    if (!sc) return [];
    const out: PicBox[] = [personBox(pc(sc.hx, BW), pc(sc.hy, BH), 22, 36, BW, BH)];
    for (const b of sc.bards) {
      if (b.state === "slipped" || b.state === "boarded" || b.state === "dead" || (b.state === "land" && !b.started)) continue;
      out.push(personBox(pc(b.x, BW), pc(b.y, BH), 22, 36, BW, BH));
    }
    return out;
  };

  const sc = sceneRef.current;
  const cardBard = hud.card && sc ? sc.bards.find((b) => b.id === hud.card?.id) : null;
  const heldName = held ? ITEM_INFO[held].name : null;
  const heavy = held === "hammer" || held === "chair";
  const canClub = (held && WEAPONS.includes(held)) || !!inv?.items.includes("club");
  const goalLeft = Math.max(0, goal - streak);

  const nextDusk = () => {
    setRun((r) => r + 1);
    setArmed(false);
  };
  const leave = () => {
    const s = sceneRef.current;
    if (s && s.phase === "play" && !armed) {
      setArmed(true);
      return;
    }
    if (s) s.exited = true;
    if (s) s.abandoned = s.phase === "play";
  };
  const turnHours = () => onTod(TIMES_OF_DAY[(TIMES_OF_DAY.indexOf(tod) + 1) % TIMES_OF_DAY.length]);

  return (
    <CanyonFrame ratio={BW / BH} ocid="quest.beach">
      <canvas
        ref={canvasRef}
        width={BW}
        height={BH}
        onPointerDown={onTap}
        data-ocid="quest.beach.canvas"
        className="block h-auto w-full touch-none"
        style={{ aspectRatio: `${BW} / ${BH}` }}
        role="img"
        aria-label="A beach at dusk. Boats of bards row in. Tap a bard to walk up to him and hear his song."
      />
      <FrameTop>
        <button type="button" onClick={leave} data-ocid="quest.beach.leave" className={frameBtn}>
          {armed ? "Tap again to give up this dusk" : hud.phase === "play" ? "Give up and go back" : "Back to town"}
        </button>
        <BagButton className={frameBtn} />
        <span className="rounded-full border border-white/30 bg-black/40 px-2 py-0.5 text-xs" data-ocid="quest.beach.held">
          {heldName ? `In hand: ${heldName}` : "Hands empty"}
        </span>
        {hud.phase === "play" && (
          <span className="rounded-full border border-white/30 bg-black/40 px-2 py-0.5 text-xs" data-ocid="quest.beach.status">
            Boats {hud.wave}/{hud.waves} · Slipped {hud.slipped}/{SLIP_LIMIT + 1}
          </span>
        )}
        <span className="rounded-full border border-amber-200/40 bg-black/40 px-2 py-0.5 text-xs text-amber-100" data-ocid="quest.beach.streak">
          Peaceful dusks in a row: {streak}/{goal}
        </span>
      </FrameTop>

      {hud.banner && (
        <div className="pointer-events-none absolute inset-x-0 top-[13%] flex justify-center px-3" data-ocid="quest.beach.banner">
          <p
            className={`max-w-[85%] rounded-lg border px-3 py-1.5 text-center text-xs shadow-lg ${
              hud.bannerTone === "good" ? "border-emerald-200/60 bg-emerald-950/85 text-emerald-50" : hud.bannerTone === "bad" ? "border-red-300/60 bg-red-950/85 text-red-50" : "border-amber-200/50 bg-stone-950/85 text-amber-50"
            }`}
          >
            {hud.banner}
          </p>
        </div>
      )}

      {hud.card && cardBard && (
        <FrameBubble
          ax={pc(cardBard.x, BW)}
          ay={pc(cardBard.y - 36, BH)}
          speaker={personBox(pc(cardBard.x, BW), pc(cardBard.y, BH), 22, 36, BW, BH)}
          avoid={people()}
          tone="paper"
          ocid="quest.beach.bubble"
        >
          <p className="text-[11px] italic text-stone-600">The bard sings:</p>
          <p className="text-sm leading-snug" style={fudStyle(hud.card.fud)} data-ocid="quest.beach.song">
            &ldquo;{hud.card.line}&rdquo;
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            <button
              type="button"
              disabled={!canClub}
              onClick={() => choose("club")}
              data-ocid="quest.beach.club"
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold disabled:opacity-40 ${heavy ? "border-red-400 bg-red-100 text-red-900" : "border-stone-700 bg-stone-200 text-stone-900"} hover:brightness-95`}
            >
              {heavy ? `Hit him with the ${heldName}` : "Club him"}
            </button>
            <button type="button" onClick={() => choose("hear")} data-ocid="quest.beach.hear" className="rounded-lg border border-stone-700 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-900 hover:brightness-95">
              Hear him out
            </button>
          </div>
          {!canClub && <p className="text-[11px] text-red-700">You have nothing to club with. Take the fudder club from your bag.</p>}
          {heavy && <p className="text-[11px] text-red-700">Too heavy! That would not stun him. It would do worse.</p>}
        </FrameBubble>
      )}

      <FrameBottom>
        {hud.phase === "calm" && (
          <FrameCard ocid="quest.beach.calm">
            <p>The beach is quiet. The bards row in only at dusk, from about four to seven in the evening.</p>
            <div className="flex flex-wrap gap-2 pt-1">
              {hasChair ? (
                <button type="button" onClick={turnHours} data-ocid="quest.beach.time" className={frameGold}>
                  Sit on the chair and turn the hours: now {TIME_LABEL[tod]}
                </button>
              ) : (
                <span className="text-white/70">Come back at dusk, or find a way to turn the hours.</span>
              )}
              <button type="button" onClick={leave} data-ocid="quest.beach.calm_back" className={frameBtn}>
                Back to town
              </button>
            </div>
          </FrameCard>
        )}
        {hud.phase === "intro" && (
          <FrameCard ocid="quest.beach.intro">
            <p>
              Dusk. Boats of bards are coming in over the sea. Tap a bard to walk up to him and read his song. <b>An exaggeration: club him.</b>{" "}
              <b>The truth: hear him out.</b> Do not let {SLIP_LIMIT + 1} bards reach the town.
            </p>
            <p className="text-amber-100">{heavy ? `Careful: you hold the ${heldName}. Hold the fudder club instead.` : held && SAFE.includes(held) ? `In hand: ${heldName}. Good.` : "Take the fudder club in hand (open the Bag and tap Hold)."}</p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button type="button" onClick={() => sceneRef.current?.start()} data-ocid="quest.beach.begin" className={frameGold}>
                Begin the dusk
              </button>
              {hasChair && (
                <button type="button" onClick={turnHours} data-ocid="quest.beach.time" className={frameBtn}>
                  Turn the hours: now {TIME_LABEL[tod]}
                </button>
              )}
            </div>
          </FrameCard>
        )}
        {hud.phase === "verdict" && (
          <FrameCard ocid="quest.beach.verdict" tone={hud.success ? "gold" : "red"} compact={false}>
            {hud.success ? (
              <>
                <p className="text-sm font-semibold text-amber-100">A peaceful dusk.</p>
                <p className="text-sm">
                  {hud.clubbed} clubbed, {hud.heardOut} heard out, {hud.slipped} slipped by.{" "}
                  {hud.mistakes > 0 ? `You made ${hud.mistakes} mistake${hud.mistakes > 1 ? "s" : ""}, but the town is safe.` : "No mistakes."}
                </p>
                <p className="text-sm text-amber-100">
                  Peaceful dusks in a row: {streak}/{goal}.{goalLeft === 0 ? " Go and tell Lorimer." : ` ${goalLeft} more to go.`}
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-red-100">Fudders in the town!</p>
                <p className="text-sm">
                  {hud.slipped} bards got into the town centre and made a fuss. Lorimer had to leave his work to chase them away. {hud.mistakes > 0 ? `You struck the wrong bard ${hud.mistakes} time${hud.mistakes > 1 ? "s" : ""}, and that brought more boats. ` : ""}
                  Your run of peaceful dusks starts again.
                </p>
              </>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              {boatsCome(tod) ? (
                <button type="button" onClick={nextDusk} data-ocid="quest.beach.again" className={frameGold}>
                  {hud.success ? "Next dusk" : "Try again"}
                </button>
              ) : hasChair ? (
                <button type="button" onClick={turnHours} data-ocid="quest.beach.time" className={frameGold}>
                  Turn the hours to dusk: now {TIME_LABEL[tod]}
                </button>
              ) : null}
              <button type="button" onClick={leave} data-ocid="quest.beach.done" className={frameBtn}>
                Back to town
              </button>
            </div>
          </FrameCard>
        )}
      </FrameBottom>
    </CanyonFrame>
  );
}
