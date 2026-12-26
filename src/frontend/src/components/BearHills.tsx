import { carriedPickup } from "../lib/quest/distractions";
import { useEffect, useRef, useState } from "react";
import { BearScene, HERO_HP, HH, HW, type HillsHud } from "../lib/quest/forum/bears";
import { ERRANDS, errandStep } from "../lib/quest/forum/errands";
import { collectionFromPerks } from "../lib/quest/forum/rewards";
import type { TimeOfDay } from "../lib/quest/forum/scene";
import { ForumErrand } from "./ForumErrand";
import { DeathScene } from "./DeathScene";
import { CanyonFrame, FrameBottom, FrameBubble, FrameCard, FrameTop, frameBtn, frameGold, personBox, type PicBox } from "./CanyonFrame";
import { HeartRow } from "./Hearts";

interface BearHillsProps {
  tod: TimeOfDay;
  /** The perks the player owns (their Conjuring spells, and how far Jerry has been talked round). */
  owned: string[];
  /** A step of Jerry's errand was reached (he agrees to come). */
  onStep: (npc: string, n: number) => void;
  /** The hero walked out of the hills with Jerry behind him. */
  onRescued: () => void;
  /** Back to the town on his own. */
  onLeave: () => void;
  /** A bear got him: the death scene has played; he wakes in the ghost town. */
  onDied: () => void;
}

const LEVELS = ["Basic", "Skilled", "Advanced", "Mastery", "OP"];
const PIECE = ["pawn", "knight", "bishop", "rook", "queen"];
const noop = () => {};

/**
 * The Bear Hills, north of the ghost town. Jerry fights the bears alone; the hero helps with his Conjuring spells
 * (tap a spell, then tap a spot: a chess piece grows there and the bears go after it) and walks Jerry home.
 */
export function BearHills({ tod, owned, onStep, onRescued, onLeave, onDied }: BearHillsProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<BearScene | null>(null);
  const ownedRef = useRef(owned);
  ownedRef.current = owned;
  const cbs = useRef({ onRescued, onLeave });
  cbs.current = { onRescued, onLeave };
  const doneRef = useRef(false);
  const [hud, setHud] = useState<HillsHud | null>(null);
  const [talking, setTalking] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [aim, setAim] = useState<number | null>(null);
  const [dead, setDead] = useState(false);
  const aimRef = useRef<number | null>(null);
  aimRef.current = aim;
  const talkRef = useRef(false);
  talkRef.current = talking;

  const conjuring = collectionFromPerks(owned).spells.filter((s) => s.school === "Conjuring");
  const jerryStep = errandStep(owned, "jerry");

  useEffect(() => {
    const scene = new BearScene(tod);
    sceneRef.current = scene;
    const g = canvasRef.current?.getContext("2d");
    if (!g) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      scene.paused = talkRef.current;
      scene.robotOn = carriedPickup(ownedRef.current)?.id === "sloth";
      scene.update(dt);
      scene.draw(g);
      if (scene.talkRequest) {
        scene.talkRequest = false;
        setTalking(true);
        setChoosing(false);
        setAim(null);
      }
      if (scene.phase === "dead" && !doneRef.current) {
        doneRef.current = true;
        setDead(true);
      }
      if (scene.exited && !doneRef.current) {
        doneRef.current = true;
        if (scene.rescued) cbs.current.onRescued();
        else cbs.current.onLeave();
        return;
      }
      acc += dt;
      if (acc > 0.08) {
        acc = 0;
        const next = scene.hud();
        setHud((h) => (h && (Object.keys(next) as (keyof HillsHud)[]).every((k) => h[k] === next[k]) ? h : next));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // biome-ignore lint/correctness/useExhaustiveDependencies: one scene per visit
  }, []);

  const onTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const scene = sceneRef.current;
    const cv = canvasRef.current;
    if (!scene || !cv || scene.paused) return;
    const rect = cv.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * HW;
    const y = ((e.clientY - rect.top) / rect.height) * HH;
    const a = aimRef.current;
    if (a !== null) {
      const res = scene.cast(a, x, y);
      if (res === "ok") {
        setAim(null);
        scene.setBanner("A piece grows from the ground. The bears go after it!", "good");
      } else if (res === "far") scene.setBanner("Too far from you. Conjure nearer.", "info");
      else if (res === "wait") scene.setBanner("The spell has not recovered yet.", "info");
      else scene.setBanner("Two pieces are enough for now.", "info");
      return;
    }
    scene.tap(x, y);
  };

  const pc = (v: number, max: number) => (v / max) * 100;
  const sc = sceneRef.current;
  const people = (): PicBox[] => {
    if (!sc) return [];
    const out: PicBox[] = [personBox(pc(sc.hx, HW), pc(sc.hy, HH), 22, 36, HW, HH), personBox(pc(sc.jx, HW), pc(sc.jy, HH), 22, 40, HW, HH)];
    for (const b of sc.bears) out.push(personBox(pc(b.x, HW), pc(b.y, HH), 60, 40, HW, HH));
    return out;
  };

  const leave = () => {
    if (sceneRef.current) sceneRef.current.exited = true;
  };

  return (
    <CanyonFrame ratio={HW / HH} ocid="quest.hills">
      <canvas
        ref={canvasRef}
        width={HW}
        height={HH}
        onPointerDown={onTap}
        data-ocid="quest.hills.canvas"
        className="block h-auto w-full touch-none"
        style={{ aspectRatio: `${HW} / ${HH}` }}
        role="img"
        aria-label="The Bear Hills at dusk. Jerry fights bears. Conjure chess pieces to draw the bears away."
      />
      <FrameTop>
        <button type="button" onClick={leave} data-ocid="quest.hills.leave" className={frameBtn}>
          Back to town
        </button>
        <span className="rounded-full border border-white/30 bg-black/40 px-2 py-0.5 text-xs" data-ocid="quest.hills.hp">
          Your health: <HeartRow hp={hud?.hp ?? HERO_HP} max={HERO_HP} className="align-middle text-sm" />
        </span>
        <span className="rounded-full border border-amber-200/40 bg-black/40 px-2 py-0.5 text-xs text-amber-100" data-ocid="quest.hills.jerry">
          {hud?.followed ? "Jerry is following you" : "Jerry is fighting the bears"}
        </span>
      </FrameTop>

      {hud?.banner && (
        <div className="pointer-events-none absolute inset-x-0 top-[13%] flex justify-center px-3" data-ocid="quest.hills.banner">
          <p className="max-w-[85%] rounded-lg border border-amber-200/50 bg-stone-950/85 px-3 py-1.5 text-center text-xs text-amber-50 shadow-lg">{hud.banner}</p>
        </div>
      )}

      {talking && sc && (
        <FrameBubble ax={pc(sc.jx, HW)} ay={pc(sc.jy - 44, HH)} speaker={personBox(pc(sc.jx, HW), pc(sc.jy, HH), 22, 40, HW, HH)} avoid={people()} tone="gold" ocid="quest.hills.talk">
          <p className="text-[11px] italic text-amber-100/80">Jerry Banfield</p>
          <ForumErrand
            errand={ERRANDS.jerry}
            step={jerryStep}
            owned={owned}
            bag={[]}
            onStep={(n) => {
              onStep("jerry", n);
              const s = sceneRef.current;
              if (s) {
                s.follow = true;
                s.jstate = "follow";
              }
            }}
            onItem={noop}
            onPlay={noop}
            onGive={noop}
            onTake={noop}
            onKit={noop}
          />
          <button
            type="button"
            onClick={() => {
              setTalking(false);
              // Once he has agreed to come, talking to him again gets him moving after the hero.
              const s = sceneRef.current;
              if (s && errandStep(ownedRef.current, "jerry") >= 1 && s.jstate !== "hide") {
                s.follow = true;
                s.jstate = "follow";
              }
            }}
            data-ocid="quest.hills.talk_close"
            className="rounded-lg border border-white/50 px-3 py-1.5 text-xs hover:bg-white/10"
          >
            Back to the fight
          </button>
        </FrameBubble>
      )}

      {!talking && !dead && (
        <FrameBottom>
          {choosing ? (
            <FrameCard ocid="quest.hills.spells">
              <p>Choose a Conjuring spell, then tap where the piece should grow. A stronger spell holds the bears longer.</p>
              <div className="flex flex-wrap gap-2 pt-1">
                {conjuring.map((s) => {
                  const lv = LEVELS.indexOf(s.level);
                  return (
                    <button
                      key={s.name}
                      type="button"
                      onClick={() => {
                        setAim(lv);
                        setChoosing(false);
                      }}
                      data-ocid="quest.hills.spell"
                      className={frameGold}
                    >
                      {s.name} · {PIECE[Math.max(0, lv)]}
                    </button>
                  );
                })}
                <button type="button" onClick={() => setChoosing(false)} className={frameBtn}>
                  Cancel
                </button>
              </div>
            </FrameCard>
          ) : (
            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              {aim !== null ? (
                <>
                  <span className="rounded-full border border-amber-200/60 bg-black/60 px-2.5 py-1 text-xs text-amber-100" data-ocid="quest.hills.aim">
                    Tap the ground to conjure a {PIECE[aim]}
                  </span>
                  <button type="button" onClick={() => setAim(null)} className={frameBtn}>
                    Cancel
                  </button>
                </>
              ) : conjuring.length === 0 ? (
                <span className="rounded-lg border border-red-300/50 bg-black/60 px-2.5 py-1.5 text-xs text-red-100" data-ocid="quest.hills.nospell">
                  You know no Conjuring spell, so you cannot draw the bears away. Win one at chess first.
                </span>
              ) : (
                <button type="button" onClick={() => setChoosing(true)} disabled={(hud?.cooldown ?? 0) > 0} data-ocid="quest.hills.conjure" className={frameGold}>
                  {(hud?.cooldown ?? 0) > 0 ? `Conjure (${Math.ceil(hud?.cooldown ?? 0)}s)` : "Conjure a chess piece"}
                </button>
              )}
              {hud?.nearJerry && (
                <button type="button" onClick={() => sceneRef.current && (sceneRef.current.talkRequest = true)} data-ocid="quest.hills.talk_btn" className={frameBtn}>
                  Talk to Jerry
                </button>
              )}
              <span className="rounded-full border border-white/30 bg-black/50 px-2 py-0.5 text-[11px] text-white/80">The way home is the bottom of the map.</span>
            </div>
          )}
        </FrameBottom>
      )}
      {dead && <DeathScene kind="bears" onDone={onDied} />}
    </CanyonFrame>
  );
}
