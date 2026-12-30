import { useEffect, useRef, useState } from "react";
import { CX, CY, DH, DW, drawDescent } from "../lib/quest/forum/descent-art";
import { BagButton, useBagScreen } from "./InventoryBag";
import { CanyonFrame, FrameBottom, FrameCard, FrameTop, frameBtn, frameGold } from "./CanyonFrame";
import { DeathScene } from "./DeathScene";
import { DEPTH, MAX_HP, type Descent, anchor, cuttable, exposed, newDescent, segAt, setTool, step, swingAt, swingSide } from "../lib/quest/forum/descent";
import { HeartRow } from "./Hearts";

interface CanyonDescentProps {
  /** Leave the wall and go back to the canyon edge. */
  onBack: () => void;
  /** The climber has reached the bottom of the wall (called once). */
  onBottom: () => void;
  /** Walk on from the bottom of the wall onto the canyon floor. */
  /** Go on to the canyon floor, with the hit points he has now. */
  onFloor?: (hp: number) => void;
  /** The spikes the climber has when he starts (what is left of Henry's kit). */
  spikes?: number;
  /** A spike was used: this many are left. */
  onSpikes?: (left: number) => void;
  /** The hero carries Henry's stool, so it can be swung too. */
  hasChair?: boolean;
  /** The climber died on the wall and the fall is over: back to the quest boxes. */
  onDied?: () => void;
}

interface Hud {
  depth: number;
  grip: number;
  hp: number;
  spikes: number;
  tool: "hammer" | "torch" | "chair";
  torchLit: boolean;
  douse: number;
  phase: "play" | "falling" | "won" | "dead";
  why: string;
  arrival: string;
  note: string;
  onCrack: boolean;
  exposed: number;
  cut: boolean;
}


const snap = (s: Descent): Hud => ({
  depth: s.depth,
  grip: s.grip,
  hp: s.hp,
  spikes: s.spikes,
  tool: s.tool,
  torchLit: s.torchLit,
  douse: s.douse,
  phase: s.phase,
  why: s.why,
  arrival: s.arrival,
  note: s.noteT > 0 ? s.note : "",
  onCrack: segAt(s.wall, s.depth).kind === "crack",
  exposed: exposed(s),
  cut: cuttable(s),
});

/**
 * The descent of Henry's side quest: 200 metres of canyon wall on a rope. Hold Down to go down (slowly, to keep
 * your grip), put spikes between two large rocks, tap the crows with the hammer, and light the way with the torch.
 */
export function CanyonDescent({ onBack, onBottom, onFloor, spikes, onSpikes, hasChair, onDied }: CanyonDescentProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<Descent>(newDescent(undefined, spikes));
  const diedCb = useRef(onDied);
  diedCb.current = onDied;
  const diedSent = useRef(false);
  const spikesCb = useRef(onSpikes);
  spikesCb.current = onSpikes;
  const spikesSeen = useRef(game.current.spikes);
  const down = useRef(false);
  const [deathScene, setDeathScene] = useState(false);
  const [started, setStarted] = useState(false);
  const startedRef = useRef(false);
  const [hud, setHud] = useState<Hud>(() => snap(game.current));
  const reported = useRef(false);
  const bottomCb = useRef(onBottom);
  bottomCb.current = onBottom;
  // The bag is open on the wall too: the hammer and the torch can be taken in hand from it.
  useBagScreen("wall", {
    useTool: (id) => {
      if (id === "hammer" || id === "torch" || id === "lantern" || id === "chair") {
        setTool(game.current, id === "lantern" ? "torch" : id);
        return id === "hammer" ? "You take the hammer in hand." : id === "lantern" ? "You take the lantern in hand." : id === "torch" ? "You take the torch in hand." : "You take the stool in hand. It is clumsy, but it hits hard.";
      }
      return null;
    },
  });

  useEffect(() => {
    const g = canvasRef.current?.getContext("2d");
    if (!g) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = game.current;
      if (startedRef.current) step(s, dt, { down: down.current });
      drawDescent(g, s, now / 1000);
      acc += dt;
      if (acc > 0.08) {
        acc = 0;
        setHud(snap(s));
      }
      if (s.spikes !== spikesSeen.current) {
        spikesSeen.current = s.spikes;
        spikesCb.current?.(s.spikes);
      }
      if (s.phase === "dead" && !diedSent.current) {
        diedSent.current = true;
        setDeathScene(true);
      }
      if (s.phase === "won" && !reported.current) {
        reported.current = true;
        bottomCb.current();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Keyboard, for a computer: Down or Space to climb down, A anchor, H hammer, T torch.
  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === " ") down.current = true;
      else if (e.key === "a") anchor(game.current);
      else if (e.key === "h") setTool(game.current, "hammer");
      else if (e.key === "t") setTool(game.current, "torch");
    };
    const ku = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === " ") down.current = false;
    };
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    return () => {
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  }, []);

  const begin = () => {
    startedRef.current = true;
    setStarted(true);
  };
  const onTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cv = canvasRef.current;
    if (!cv || !startedRef.current) return;
    const r = cv.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * DW - CX;
    const y = ((e.clientY - r.top) / r.height) * DH - CY;
    swingAt(game.current, x, y);
  };

  const playing = started && hud.phase === "play";
  const gripColour = hud.grip > 55 ? "bg-emerald-400" : hud.grip > 25 ? "bg-amber-400" : "bg-red-500";
  const tool = (on: boolean) => (on ? "bg-white/25 ring-2 ring-amber-200" : "");

  return (
    <CanyonFrame ratio={DW / DH} maxW={1100} z={60} ocid="quest.descent">
      {deathScene && <DeathScene kind="wall" onDone={() => diedCb.current?.()} />}
      <canvas
        ref={canvasRef}
        width={DW}
        height={DH}
        onPointerDown={onTap}
        data-ocid="quest.descent.canvas"
        className="block w-full touch-none"
        style={{ imageRendering: "pixelated", aspectRatio: `${DW} / ${DH}` }}
        role="img"
        aria-label="The canyon wall seen from behind the climber hanging on a rope. Tap a crow to hit it."
      />

      {playing && (
        <>
          {([-1, 1] as const).map((side) => (
            <button
              key={side}
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                swingSide(game.current, side);
              }}
              onContextMenu={(e) => e.preventDefault()}
              data-ocid={side < 0 ? "quest.descent.swing_left" : "quest.descent.swing_right"}
              aria-label={side < 0 ? "Swing at the crow on the left" : "Swing at the crow on the right"}
              className={`absolute top-[34%] z-20 touch-none select-none rounded-full border-2 border-white/50 bg-black/45 px-2.5 py-3 text-xs leading-tight text-white/90 active:bg-white/25 ${side < 0 ? "left-1.5" : "right-1.5"}`}
            >
              {side < 0 ? "◀ Swing" : "Swing ▶"}
            </button>
          ))}
        </>
      )}

      <FrameTop>
        {(hud.phase === "play" || hud.phase === "won") && (
          <button type="button" onClick={onBack} data-ocid="quest.descent.back" className={frameBtn}>
            Climb back up
          </button>
        )}
        <BagButton />
        <span className="tabular-nums text-white/80">
          {Math.floor(hud.depth)} m / {DEPTH} m
        </span>
        <span className="flex items-center gap-1 text-xs text-white/70">
          Grip
          <span className="inline-block h-3 w-24 rounded bg-white/20" data-ocid="quest.descent.grip">
            <span className={`block h-3 rounded ${gripColour}`} style={{ width: `${Math.max(0, Math.min(100, hud.grip))}%` }} />
          </span>
        </span>
        <span className="text-base leading-none text-red-300" data-ocid="quest.descent.hp" aria-label={`${hud.hp} hit points`}>
          <HeartRow hp={hud.hp} max={MAX_HP} />
        </span>
        <span className="text-xs text-white/80" data-ocid="quest.descent.spikes">
          Spikes {hud.spikes}
        </span>
        <span className={`text-xs ${hud.cut ? "text-red-300" : "text-emerald-300"}`} data-ocid="quest.descent.rope">
          Rope above: {Math.round(hud.exposed)} m {hud.cut ? "(crows can cut it)" : "(safe)"}
        </span>
      </FrameTop>

      <FrameBottom>
        {hud.note && (
          <p className="text-center text-sm text-amber-100" aria-live="polite" data-ocid="quest.descent.note">
            {hud.note}
          </p>
        )}
        {playing && hud.tool === "torch" && (
          <p className="text-center text-xs text-white/70">The torch is lit, so the hammer is put away. Swinging the torch too often puts it out ({Math.round(hud.douse)}%).</p>
        )}

        {playing && (
          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${hasChair ? 7 : 5}, minmax(0, 1fr))` }}>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                down.current = true;
              }}
              onPointerUp={() => {
                down.current = false;
              }}
              onPointerLeave={() => {
                down.current = false;
              }}
              onPointerCancel={() => {
                down.current = false;
              }}
              onContextMenu={(e) => e.preventDefault()}
              data-ocid="quest.descent.down"
              className="col-span-2 touch-none select-none rounded-xl border-2 border-amber-200/80 bg-amber-100/15 px-3 py-4 text-base font-medium hover:bg-amber-100/25"
            >
              Hold to go down
            </button>
            <button
              type="button"
              onClick={() => anchor(game.current)}
              disabled={hud.spikes <= 0}
              data-ocid="quest.descent.anchor"
              className={`rounded-xl border-2 px-2 py-2 text-sm ${hud.onCrack ? "border-emerald-300 bg-emerald-300/20 text-emerald-100" : "border-white/40 bg-black/40"} disabled:opacity-40`}
            >
              Anchor
              <span className="block text-[11px] text-white/70">{hud.onCrack ? "a crack: it holds" : "loose rock"}</span>
            </button>
            <button type="button" onClick={() => setTool(game.current, "hammer")} data-ocid="quest.descent.hammer" className={`${frameGold} text-center ${tool(hud.tool === "hammer")}`}>
              Hammer
            </button>
            <button
              type="button"
              onClick={() => setTool(game.current, "torch")}
              disabled={!hud.torchLit}
              data-ocid="quest.descent.torch"
              className={`${frameGold} text-center ${tool(hud.tool === "torch")}`}
            >
              {hud.torchLit ? "Torch" : "Torch (out)"}
            </button>
            {hasChair && (
              <button type="button" onClick={() => setTool(game.current, "chair")} data-ocid="quest.descent.chair" className={`${frameGold} text-center ${tool(hud.tool === "chair")}`}>
                Stool
              </button>
            )}
          </div>
        )}

        {!started && (
          <FrameCard ocid="quest.descent.intro">
            <p className="text-xs font-medium text-amber-100">Down the wall</p>
            <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed">
              <li>Hold the big button to go down: the longer you hold, the faster you go. Fast loses grip, slow rests it. If your grip is gone, you slip.</li>
              <li>Small rocks give more grip than large ones. Spikes only hold in a crack between two large rocks.</li>
              <li>Crows with knives stab you. Tap one to swing at it with the hammer, the torch or the stool; every swing costs grip. The Swing buttons at the sides hit the nearest crow on that side.</li>
              <li>A crow that goes for the rope cannot be reached by hand. If the rope is 20 m or more unprotected, only a spike you hammer in will save it. If it cuts the rope, you fall all the way to the floor: 10 m costs 1 hit point, 20 m costs 3, 30 m costs 7 and 40 m or more costs 10.</li>
              <li>It gets darker as you go down. The torch lights the way, but you cannot use the hammer with it.</li>
            </ul>
            <button type="button" onClick={begin} data-ocid="quest.descent.start" className={frameGold}>
              Start climbing down
            </button>
          </FrameCard>
        )}

        {hud.phase === "won" && (
          <FrameCard ocid="quest.descent.won">
            <p className="text-xs font-medium text-amber-100">The bottom of the wall</p>
            {hud.arrival && (
              <p className="text-xs font-medium text-red-200" data-ocid="quest.descent.arrival">
                {hud.arrival}
              </p>
            )}
            <p className="text-xs leading-relaxed">
              Your boots touch firm ground. It is pitch dark down here, and somewhere in it is Henry's Waifu. You relight the torch,
              if it went out. You take the hammer in your other hand. The rope stays behind on the wall. {hud.spikes > 0 ? `The ${hud.spikes} spikes you did not use are still in your bag.` : ""}
            </p>
            <div className="flex flex-wrap gap-2">
              {onFloor && (
                <button type="button" onClick={() => onFloor(hud.hp)} data-ocid="quest.descent.floor" className={frameGold}>
                  Walk into the dark
                </button>
              )}
              <button type="button" onClick={onBack} data-ocid="quest.descent.done" className={frameBtn}>
                Back to the canyon edge
              </button>
            </div>
          </FrameCard>
        )}
      </FrameBottom>
    </CanyonFrame>
  );
}
