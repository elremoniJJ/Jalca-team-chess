import { useEffect, useRef } from "react";
import {
  type Brain,
  type FightState,
  type Input,
  NO_INPUT,
  START_HP,
  brainInput,
  newBrain,
  newFight,
  stepFight,
} from "../lib/quest/fight-engine";
import { type FighterLook, paintFighter, paintShadow } from "../lib/quest/fighter-art";
import { paintHouseRoom, roomGlows } from "../lib/quest/house-art";
import { paintTone, questTod } from "../lib/quest/tod";
import { crocLookOf, paintCroc, paintRiverBackdrop, paintWaterFront } from "../lib/quest/croc-art";
import { heroIsFemale } from "../lib/quest/hero-gender";
import type { HouseDef } from "../lib/quest/houses";
import { MovePad, type PadVector } from "./MovePad";

const W = 960;
const H = 540;
/** One unit of a fighter is U canvas pixels. */
const U = 10;
const FEET = 492;
const OVER_FRAMES = 84;
const STEP_MS = 1000 / 60;

const unitX = (x: number) => 20 + x * U;

/**
 * The break-in fight between the player and the angry owner of the house. The pad walks, jumps (up) and crouches
 * (down); the three buttons on the right punch, kick and block. Each fighter has 2 health points, and the player must
 * get close to land a blow.
 */
/** The river crocodile has five health points to the player's two, and is faster in the water. */
export const CROC_HP = 5;
const CROC_FOE = { name: "Crocodile", body: "#3f6b3a", hair: "#3f6b3a", female: false, cyclops: false } as unknown as NonNullable<HouseDef["owner"]>;

export function QuestFight({ house, croc, onResult }: { house?: HouseDef; croc?: boolean; onResult: (r: "win" | "lose") => void }) {
  const foe = croc ? CROC_FOE : (house?.owner as NonNullable<HouseDef["owner"]>);
  const cv = useRef<HTMLCanvasElement | null>(null);
  const pad = useRef<PadVector>({ x: 0, y: 0 });
  const keys = useRef({ left: false, right: false, up: false, down: false, block: false });
  const queued = useRef({ punch: false, kick: false });
  const done = useRef(onResult);
  done.current = onResult;

  useEffect(() => {
    const c = cv.current?.getContext("2d");
    if (!c) return;
    c.imageSmoothingEnabled = false;
    const st: FightState = newFight();
    const brain: Brain = newBrain();
    if (croc) {
      st.b.hp = CROC_HP;
      st.b.h = 9;
      st.b.spd = 1.35;
    }
    const female = heroIsFemale();
    const me: FighterLook = { tunic: "#2b6cc4", skin: "#f1c9a0", hair: female ? "#2a1a14" : "#3a2416", bow: female ? "#d85a8a" : undefined };
    const them: FighterLook = { tunic: foe.body, skin: foe.cyclops ? "#c9b87a" : "#e8b98a", hair: foe.hair, cyclops: foe.cyclops };
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let ended = false;
    const onKey = (e: KeyboardEvent, down: boolean) => {
      const k = e.key.toLowerCase();
      const set = (name: "left" | "right" | "up" | "down" | "block") => {
        keys.current[name] = down;
        e.preventDefault();
      };
      if (k === "arrowleft" || k === "a") set("left");
      else if (k === "arrowright" || k === "d") set("right");
      else if (k === "arrowup" || k === "w") set("up");
      else if (k === "arrowdown" || k === "s") set("down");
      else if (k === "l" || k === "c") set("block");
      else if ((k === "j" || k === "z") && down) {
        queued.current.punch = true;
        e.preventDefault();
      } else if ((k === "k" || k === "x") && down) {
        queued.current.kick = true;
        e.preventDefault();
      }
    };
    const kd = (e: KeyboardEvent) => onKey(e, true);
    const ku = (e: KeyboardEvent) => onKey(e, false);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);

    const playerInput = (started: boolean): Input => {
      const k = keys.current;
      const v = pad.current;
      const x = (k.right ? 1 : 0) - (k.left ? 1 : 0) || (Math.abs(v.x) > 0.35 ? Math.sign(v.x) : 0);
      const inp: Input = {
        dx: started ? x : 0,
        up: started && (k.up || v.y < -0.55),
        down: started && (k.down || v.y > 0.55),
        punch: started && queued.current.punch,
        kick: started && queued.current.kick,
        block: started && k.block,
      };
      queued.current.punch = false;
      queued.current.kick = false;
      return inp;
    };

    const hearts = (x: number, n: number, rtl: boolean, max = START_HP) => {
      for (let i = 0; i < max; i++) {
        const hx = rtl ? x - i * 44 : x + i * 44;
        c.fillStyle = "#0b0b10";
        c.fillRect(hx - 4, 64, 40, 36);
        c.fillStyle = i < n ? "#d23a3a" : "#3a3a44";
        c.fillRect(hx, 68, 32, 28);
        if (i < n) {
          c.fillStyle = "#f28a8a";
          c.fillRect(hx + 4, 72, 8, 8);
        }
      }
    };

    // The room behind the fight is the room of the house itself, drawn at four times its size.
    const room = document.createElement("canvas");
    room.width = 256;
    room.height = 256;
    const rc = room.getContext("2d") as CanvasRenderingContext2D;
    const tod = questTod();
    const draw = (now: number) => {
      c.imageSmoothingEnabled = false;
      if (croc) {
        paintRiverBackdrop(c, W, H, now);
        paintFighter(c, st.a, unitX(st.a.x), FEET, U, me, female, st.tick);
        paintCroc(c, unitX(st.b.x) - st.b.face * 7 * U, FEET - 15, st.b.face, U, crocLookOf(st.b, st.tick));
        paintWaterFront(c, W, FEET - 28, H, now);
      } else {
        paintHouseRoom(rc, house as HouseDef, now, tod);
        paintTone(rc, tod, now / 140, tod === "midday" ? [] : roomGlows(house as HouseDef), 256, 0.7);
        c.drawImage(room, 8, 0, 240, 135, 0, 0, W, H);
        paintShadow(c, st.a, unitX(st.a.x), FEET, U);
        paintShadow(c, st.b, unitX(st.b.x), FEET, U);
        paintFighter(c, st.a, unitX(st.a.x), FEET, U, me, female, st.tick);
        paintFighter(c, st.b, unitX(st.b.x), FEET, U, them, foe.female, st.tick + 3);
      }
      for (const s of st.sparks) {
        const r = (14 - s.life) * 2 + 6;
        c.fillStyle = s.blocked ? "#9fd0ee" : "#ffe27a";
        const sx = unitX(s.x);
        const sy = FEET - s.y * U;
        c.fillRect(Math.round(sx - r), Math.round(sy - 3), r * 2, 6);
        c.fillRect(Math.round(sx - 3), Math.round(sy - r), 6, r * 2);
        c.fillStyle = "#ffffff";
        c.fillRect(Math.round(sx - 8), Math.round(sy - 8), 16, 16);
      }
      // Names and health.
      c.font = "bold 30px sans-serif";
      c.textBaseline = "top";
      c.fillStyle = "#0b0b10";
      c.fillText("You", 26, 22);
      c.fillText(foe.name, W - 26 - c.measureText(foe.name).width, 22);
      c.fillStyle = "#f4f0e6";
      c.fillText("You", 24, 20);
      c.fillText(foe.name, W - 28 - c.measureText(foe.name).width, 20);
      hearts(24, st.a.hp, false);
      hearts(W - 56, st.b.hp, true, croc ? CROC_HP : START_HP);
      if (st.tick < 70) {
        c.font = "bold 84px sans-serif";
        c.textAlign = "center";
        const word = st.tick < 40 ? "Get ready" : "Fight!";
        c.fillStyle = "#0b0b10";
        c.fillText(word, W / 2 + 4, 184);
        c.fillStyle = "#ffe27a";
        c.fillText(word, W / 2, 180);
        c.textAlign = "left";
      }
      if (st.winner) {
        c.font = "bold 84px sans-serif";
        c.textAlign = "center";
        const word = st.winner === "a" ? "You win!" : "You lose!";
        c.fillStyle = "#0b0b10";
        c.fillText(word, W / 2 + 4, 184);
        c.fillStyle = st.winner === "a" ? "#9be07a" : "#f28a8a";
        c.fillText(word, W / 2, 180);
        c.textAlign = "left";
      }
      void now;
    };

    const frame = (now: number) => {
      acc += Math.min(100, now - last);
      last = now;
      while (acc >= STEP_MS) {
        acc -= STEP_MS;
        const started = st.tick >= 70;
        stepFight(st, playerInput(started), started ? brainInput(brain, st.b, st.a) : NO_INPUT);
      }
      draw(now);
      if (st.winner && st.over >= OVER_FRAMES && !ended) {
        ended = true;
        done.current(st.winner === "a" ? "win" : "lose");
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  }, [foe, house, croc]);

  const round =
    "flex size-[84px] touch-none select-none items-center justify-center rounded-full border-4 border-[#0b0b10] text-base font-bold shadow-lg active:scale-95";
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85" data-ocid="quest.fight">
      <div className="relative w-full max-w-[1100px]">
        <canvas
          ref={cv}
          width={W}
          height={H}
          aria-label={`A fight against ${foe.name}`}
          className="block w-full"
          style={{ imageRendering: "pixelated" }}
        />
        <MovePad id="fight" onVector={(v) => (pad.current = v)} />
        <div className="pointer-events-none fixed bottom-6 right-5 z-40 flex items-end gap-3">
          <button
            type="button"
            data-ocid="quest.fight.block"
            className={`${round} pointer-events-auto bg-sky-400 text-sky-950`}
            onPointerDown={() => {
              keys.current.block = true;
            }}
            onPointerUp={() => {
              keys.current.block = false;
            }}
            onPointerCancel={() => {
              keys.current.block = false;
            }}
            onPointerLeave={() => {
              keys.current.block = false;
            }}
          >
            Block
          </button>
          <div className="flex flex-col gap-3">
            <button
              type="button"
              data-ocid="quest.fight.kick"
              className={`${round} pointer-events-auto bg-orange-400 text-orange-950`}
              onPointerDown={() => {
                queued.current.kick = true;
              }}
            >
              Kick
            </button>
            <button
              type="button"
              data-ocid="quest.fight.punch"
              className={`${round} pointer-events-auto bg-rose-400 text-rose-950`}
              onPointerDown={() => {
                queued.current.punch = true;
              }}
            >
              Punch
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
