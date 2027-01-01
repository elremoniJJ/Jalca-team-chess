import { useEffect, useRef, useState } from "react";
import { CLIFF, CROSS, RH, RW, RoadScene, SIGN_SPOT, SIGN_STAND } from "../lib/quest/forum/road";
import { READINGS } from "../lib/quest/forum/readings";
import { VH, VW, drawCrow, drawDark, drawVista } from "../lib/quest/forum/vista";
import { CanyonDescent } from "./CanyonDescent";
import { CanyonFloor } from "./CanyonFloor";
import { SnakePlain } from "./SnakePlain";
import { BagButton, useBagScreen, useInventory } from "./InventoryBag";
import { ITEM_INFO, gearMissing, type ItemId } from "../lib/quest/inventory";
import { CanyonFrame, FrameBottom, FrameCard, FrameTop, frameBtn, frameGold } from "./CanyonFrame";
import { VIEW_H, VIEW_W, TIME_LABEL, type TimeOfDay } from "../lib/quest/forum/scene";
import { TS } from "../lib/quest/forum/world";

interface CanyonRoadProps {
  tod: TimeOfDay;
  /** Back to the ghost town. */
  onBack: () => void;
  /** The hero has reached the edge of the canyon (recorded once). */
  onEdge: () => void;
  /** The climber has reached the bottom of the wall (recorded once). */
  onBottom: () => void;
  /** The Waifu has been found; she takes the hero home. */
  onFound: () => void;
  /** The hero has the rope from Henry_Suso, so the way down is open to him. */
  hasRope: boolean;
  /** The spikes he has left, and a spike being used. */
  spikesLeft?: number;
  onSpikes?: (left: number) => void;
  /** The hero carries the stool (it can be swung on the wall). */
  hasChair?: boolean;
  /** The climber died on the wall: back to the quest boxes. */
  onDied?: () => void;
  /** How far the Dionysus quest has got (3: Freddy beaten, 4: cowlevel and Spoon freed). */
  dionysusStep: number;
  /** How far Phasma's quest has got (9 or more: the way down into the boxa is open). */
  phasmaStep?: number;
  /** A step of Phasma's quest happened in the boxa. */
  onPhasma?: (perks: string[]) => void;
  onDoxa?: () => void;
  /** The Snake Plain reached a step of the Dionysus quest. */
  onDionysus: (n: 3 | 4) => void;
  /** The hero has read the signpost at the crossroads (the Waifu will remember it). */
  onRead: () => void;
  /** The Waifu took the hero to the signpost: begin there. */
  startAtCross?: boolean;
}

type Look = "none" | "view" | "down" | "crow";

/** Seconds of staring into the dark before the crow comes up. */
const STARE = 5;
const CROW_TIME = 1.6;

/** The picture at the edge: the view across the canyon, the dark below, the crow. Draws only while shown. */
function Vista({ mode, onStare, onCrowDone }: { mode: "view" | "down" | "crow"; onStare: () => void; onCrowDone: () => void }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const cbs = useRef({ onStare, onCrowDone });
  cbs.current = { onStare, onCrowDone };
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    let raf = 0;
    const t0 = performance.now();
    let fired = false;
    const loop = (now: number) => {
      const t = now / 1000;
      const sec = (now - t0) / 1000;
      if (mode === "view") drawVista(g, t);
      else if (mode === "down") {
        drawDark(g, t, sec);
        if (sec >= STARE && !fired) {
          fired = true;
          cbs.current.onStare();
        }
      } else {
        drawDark(g, t, 5);
        const p = Math.min(1, sec / CROW_TIME);
        drawCrow(g, p, t);
        if (p >= 1 && !fired) {
          fired = true;
          cbs.current.onCrowDone();
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [mode]);
  return (
    <canvas
      ref={ref}
      width={VW}
      height={VH}
      data-ocid="quest.canyon.vista"
      className="absolute inset-0 h-full w-full"
      style={{ imageRendering: "pixelated" }}
      role="img"
      aria-label={mode === "view" ? "The vast canyon seen from its edge." : "A darkness with no bottom."}
    />
  );
}

/**
 * The canyon road, west of the ghost town: a path between dead trees to a crossroads, and the left turn
 * (south) to the edge of the massive canyon. Walks like the town: tap the path to go there. At the edge: a view of
 * the canyon, and, with Henry's rope, the way down.
 */
export function CanyonRoad({ tod, onBack, onEdge, onBottom, onFound, hasRope, spikesLeft, onSpikes, hasChair, onDied, dionysusStep, phasmaStep, onPhasma, onDoxa, onDionysus, onRead, startAtCross }: CanyonRoadProps) {
  const [climbing, setClimbing] = useState(false);
  const [floor, setFloor] = useState(false);
  // The Snake Plain, north of the crossroads.
  const [plain, setPlain] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const floorHp = useRef<number | undefined>(undefined);
  const sceneRef = useRef<RoadScene | null>(null);
  const [look, setLook] = useState<Look>("none");
  const lookRef = useRef<Look>("none");
  lookRef.current = look;
  const busyRef = useRef(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  // The signpost at the crossroads is being read, and a walk to it is under way.
  const [reading, setReading] = useState(false);
  const readingRef = useRef(false);
  readingRef.current = reading;
  const goReadRef = useRef(false);
  const readCb = useRef(onRead);
  readCb.current = onRead;
  const backRef = useRef(onBack);
  backRef.current = onBack;
  const edgeCb = useRef(onEdge);
  edgeCb.current = onEdge;
  const todRef = useRef(tod);
  todRef.current = tod;
  // The bag: where the hero stands (for putting things down), and what lies close enough to pick up.
  const inv = useInventory();
  const invRef = useRef(inv);
  invRef.current = inv;
  const [nearIds, setNearIds] = useState<ItemId[]>([]);
  // Tapping the hero opens a small menu beside him: the bag, things to pick up, what he holds.
  const [heroMenu, setHeroMenu] = useState(false);
  useBagScreen("road", {
    spot: () => {
      const s = sceneRef.current;
      if (!s) return null;
      const t = s.tile();
      return { map: "r", r: t.r, c: t.c };
    },
  });

  useEffect(() => {
    const scene = new RoadScene();
    sceneRef.current = scene;
    if (startAtCross) {
      scene.hx = SIGN_STAND.c + 0.5;
      scene.hy = SIGN_STAND.r + 0.5;
      scene.face = -1;
      scene.snapCamera();
    }
    const g = canvasRef.current?.getContext("2d");
    if (!g) return;
    let raf = 0;
    let last = performance.now();
    let left = false;
    let said = "";
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      scene.tod = todRef.current;
      const iv = invRef.current;
      if (iv) {
        scene.dropped = iv.ground.filter((x) => x.spot.map === "r").map((x) => ({ id: x.id, r: x.spot.r, c: x.spot.c }));
        scene.held = iv.held;
        scene.robotOn = iv.power?.id === "sloth";
        const n = iv.near("r", scene.hx, scene.hy);
        setNearIds((p) => (p.join() === n.join() ? p : n));
      }
      if (lookRef.current === "none" && !busyRef.current) {
        const arrived = scene.update(dt);
        const t = scene.tile();
        if (goReadRef.current && (arrived || !scene.path.length)) {
          goReadRef.current = false;
          if (Math.abs(t.r - SIGN_SPOT.r) <= 1 && Math.abs(t.c - SIGN_SPOT.c) <= 1) {
            scene.path = [];
            setReading(true);
            readCb.current();
          }
        }
        if (t.c >= RW - 1 && !left) {
          left = true;
          backRef.current();
          return;
        }
        if (t.r <= 1 && t.c >= 19 && t.c <= 20) {
          scene.path = [];
          setPlain(true);
          busyRef.current = true;
        }
        if (t.r >= CLIFF - 1) {
          scene.path = [];
          setLook("view");
          lookRef.current = "view";
          edgeCb.current();
        }
        let m = "";
        if (t.r <= 12 && t.c <= 8) m = "A fallen tree lies across the road. This is not the way.";
        else if (t.c >= 19 && t.c <= 20 && t.r <= 7) m = "The trees thin out ahead, and the sky over them is full of wings.";
        else if (Math.abs(t.r - SIGN_SPOT.r) <= 2 && Math.abs(t.c - SIGN_SPOT.c) <= 2) m = "A signpost stands at the crossroads. Tap it to read it.";
        if (m !== said) {
          said = m;
          setMsg(m || null);
        }
      }
      scene.draw(g, now / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(null), 6000);
    return () => clearTimeout(id);
  }, [note]);

  const onTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const scene = sceneRef.current;
    const cv = canvasRef.current;
    if (!scene || !cv || lookRef.current !== "none") return;
    const rect = cv.getBoundingClientRect();
    const wx = ((e.clientX - rect.left) / rect.width) * VIEW_W + scene.cam.x;
    const wy = ((e.clientY - rect.top) / rect.height) * VIEW_H + scene.cam.y;
    if (Math.abs(wx - scene.hx * TS) < 10 && wy > scene.hy * TS - 10 && wy < scene.hy * TS + 9) {
      scene.path = [];
      setHeroMenu((o) => !o);
      return;
    }
    setHeroMenu(false);
    const c = Math.max(0, Math.min(RW - 1, Math.floor(wx / TS)));
    const r = Math.max(0, Math.min(RH - 1, Math.floor(wy / TS)));
    // Tapping the signpost (or the ground right under it): walk up to it and read it.
    if (c === SIGN_SPOT.c && (r === SIGN_SPOT.r || r === SIGN_SPOT.r - 1)) {
      const t = scene.tile();
      if (Math.abs(t.r - SIGN_SPOT.r) <= 1 && Math.abs(t.c - SIGN_SPOT.c) <= 1) {
        scene.path = [];
        setReading(true);
        readCb.current();
      } else if (scene.walkTo(SIGN_STAND.r, SIGN_STAND.c)) goReadRef.current = true;
      return;
    }
    goReadRef.current = false;
    scene.walkTo(r, c);
  };

  /** Back from the edge, onto the path a few squares from the cliff. */
  const stepBack = (rowsBack: number) => {
    const scene = sceneRef.current;
    if (scene) {
      scene.hy = CLIFF - rowsBack + 0.5;
      scene.path = [];
      scene.snapCamera();
    }
    lookRef.current = "none";
    setLook("none");
  };

  const crowDone = () => {
    stepBack(7);
    setNote("A crow bursts up out of the dark and swipes a knife at your face. You stagger back from the edge, and do not stop until you are on the path again.");
  };

  busyRef.current = climbing || floor || plain || reading;
  const sc0 = sceneRef.current;
  const heroX = sc0 ? (sc0.hx * TS - sc0.cam.x) / VIEW_W : 0.5;
  const heroY = sc0 ? (sc0.hy * TS - 6 - sc0.cam.y) / VIEW_H : 0.5;
  // Climbing down needs the whole kit in the bag.
  const missing = inv ? gearMissing(inv.items) : [];

  return (
    <CanyonFrame ratio={VIEW_W / VIEW_H} ocid="quest.canyon">
      <canvas
        ref={canvasRef}
        width={VIEW_W}
        height={VIEW_H}
        onPointerUp={onTap}
        data-ocid="quest.canyon.canvas"
        className="block w-full touch-none"
        style={{ imageRendering: "pixelated", aspectRatio: `${VIEW_W} / ${VIEW_H}` }}
        role="img"
        aria-label="A path between dead trees. Tap the path to walk. At the crossroads, turn left."
      />
      {look !== "none" && <Vista mode={look} onStare={() => setLook("crow")} onCrowDone={crowDone} />}

      <FrameTop>
        <BagButton />
        <span className="text-white/70">The canyon road · {TIME_LABEL[tod]}</span>
      </FrameTop>

      {heroMenu && inv && look === "none" && !inv.open && !climbing && !floor && sc0 && (
        <div
          className="absolute z-20 max-h-[85%] w-52 overflow-y-auto rounded-lg border border-amber-200/50 bg-stone-950/90 px-2 py-2 text-white"
          style={{
            top: `${Math.min(Math.max(heroY * 100, 30), 70)}%`,
            transform: "translateY(-50%)",
            ...(heroX < 0.55 ? { left: `calc(${heroX * 100}% + 26px)` } : { right: `calc(${(1 - heroX) * 100}% + 26px)` }),
          }}
          data-ocid="quest.canyon.hero_menu"
        >
          <div className="mb-1 flex items-center justify-between">
            <p className="text-xs text-amber-100">What you carry</p>
            <button type="button" onClick={() => setHeroMenu(false)} data-ocid="quest.canyon.hero_menu_close" className="rounded-full border border-white/50 px-2 py-0.5 text-xs hover:bg-white/10">
              Close
            </button>
          </div>
          <div className="flex flex-col items-stretch gap-1.5">
            <BagButton className="rounded-full border border-amber-200/60 bg-black/40 px-3 py-1 text-xs hover:bg-white/10" ocid="quest.canyon.hero_bag" />
            {nearIds.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  inv.pickUp(id);
                  setHeroMenu(false);
                }}
                data-ocid="quest.canyon.hero_pickup"
                className="rounded-full border border-emerald-200/70 bg-black/40 px-3 py-1 text-xs hover:bg-white/10"
              >
                Pick up the {ITEM_INFO[id].name}
              </button>
            ))}
            {inv.items.includes("waifu") && (
              <button
                type="button"
                onClick={() => {
                  inv.use("waifu");
                  setHeroMenu(false);
                }}
                data-ocid="quest.canyon.hero_waifu"
                className="rounded-full border border-pink-200/60 bg-black/40 px-3 py-1 text-xs hover:bg-white/10"
              >
                Ask the Waifu to teleport you
              </button>
            )}
            <p className="text-xs text-white/70">{inv.held ? `In hand: ${ITEM_INFO[inv.held].name}` : "Your hands are empty."}</p>
            {inv.held && (
              <button type="button" onClick={() => inv.hold(null)} data-ocid="quest.canyon.hero_hold_none" className="rounded-full border border-white/40 px-3 py-1 text-xs hover:bg-white/10">
                Hold nothing
              </button>
            )}
          </div>
        </div>
      )}

      <FrameBottom>
        {look === "none" && nearIds.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2" data-ocid="quest.canyon.pickups">
            {nearIds.map((id) => (
              <button key={id} type="button" onClick={() => inv?.pickUp(id)} data-ocid="quest.canyon.pickup" className={frameGold}>
                Pick up the {ITEM_INFO[id].name}
              </button>
            ))}
          </div>
        )}
        {look === "none" && reading && (
          <FrameCard ocid="quest.canyon.sign">
            <p className="text-xs font-medium text-amber-100">{READINGS.crossroads.title}</p>
            {READINGS.crossroads.text.map((line) => (
              <p key={line} className="text-xs leading-relaxed">
                {line}
              </p>
            ))}
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setReading(false)} data-ocid="quest.canyon.sign_close" className={frameGold}>
                Close
              </button>
            </div>
          </FrameCard>
        )}
        {look === "none" && !reading && msg && <p className="text-center text-sm text-amber-100" data-ocid="quest.canyon.note">{msg}</p>}
        {look === "none" && !reading && !msg && !note && (
          <p className="text-center text-xs text-white/70">
            {hasRope ? "Tap the path to walk. Henry said: west, and at the crossroads turn left. The way back to town is east. Tap yourself to open your bag." : "Tap the path to walk. The way back to town is east. Tap yourself to open your bag."}
          </p>
        )}
        {look === "none" && note && (
          <p className="rounded-lg border border-red-300/40 bg-red-950/80 px-3 py-2 text-center text-sm text-red-100" data-ocid="quest.canyon.crow_note">
            {note}
          </p>
        )}

        {look === "view" && (
          <FrameCard ocid="quest.canyon.edge">
            <p className="text-xs font-medium text-amber-100">The edge of the canyon</p>
            <p className="text-xs leading-relaxed">
              {hasRope
                ? "The ground simply stops. The canyon runs away to the left and to the right, further than you can see, and the far wall is only a smudge in the haze. Somewhere below is Henry's Waifu. You check the rope, the ten anchor spikes, the hammer and the torch."
                : "You stop at the very edge, and for a while you only look. The canyon runs away to the left and to the right, further than you can see, and the far side is a smudge of colour in the haze. It is vast. You cannot tell how deep it is, and the light does not reach the bottom. Nobody could climb down there without a rope."}
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setLook("down")} data-ocid="quest.canyon.look_down" className={frameGold}>
                Look down
              </button>
              <button type="button" onClick={() => stepBack(4)} data-ocid="quest.canyon.turn_back" className={frameGold}>
                Turn back
              </button>
            </div>
          </FrameCard>
        )}

        {look === "down" && (
          <FrameCard ocid="quest.canyon.down">
            <p className="text-xs leading-relaxed">
              You lean over and look down. There is only darkness, and a cold air coming up out of it. You keep looking. Something down there seems to be looking back.
            </p>
            {hasRope && missing.length > 0 && (
              <p className="text-xs text-amber-100" data-ocid="quest.canyon.missing">
                You cannot climb down without your {missing.map((i) => ITEM_INFO[i].name.toLowerCase()).join(", ")}. Henry keeps spares, and anything you put down lies where you left it.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {hasRope && (
                <button
                  type="button"
                  disabled={missing.length > 0}
                  onClick={() => {
                    setClimbing(true);
                    setLook("none");
                    lookRef.current = "none";
                  }}
                  data-ocid="quest.canyon.climb"
                  className={frameGold}
                >
                  Climb down
                </button>
              )}
              <button type="button" onClick={() => stepBack(4)} data-ocid="quest.canyon.stay" className={frameGold}>
                Step back
              </button>
            </div>
          </FrameCard>
        )}
      </FrameBottom>

      {climbing && !floor && (
        <CanyonDescent
          onBack={() => {
            setClimbing(false);
            setLook("view");
            lookRef.current = "view";
          }}
          onBottom={onBottom}
          spikes={spikesLeft}
          onSpikes={onSpikes}
          hasChair={hasChair}
          onDied={onDied}
          onFloor={(hp) => {
            floorHp.current = hp;
            setClimbing(false);
            setFloor(true);
          }}
        />
      )}
      {plain && (
        <SnakePlain
          tod={tod}
          step={dionysusStep}
          onStep={onDionysus}
          phasmaStep={phasmaStep}
          onPhasma={onPhasma}
          onDoxa={onDoxa}
          onLeave={() => {
            const s = sceneRef.current;
            if (s) {
              s.hx = 19.5;
              s.hy = 3.5;
              s.path = [];
              s.snapCamera();
            }
            setPlain(false);
          }}
          onDied={onDied}
          onFled={() => {
            const s = sceneRef.current;
            if (s) {
              s.hx = CROSS.c + 0.5;
              s.hy = CROSS.r + 0.5;
              s.path = [];
              s.snapCamera();
            }
            setPlain(false);
          }}
        />
      )}
      {floor && (
        <CanyonFloor
          startHp={floorHp.current}
          onLeave={() => {
            setFloor(false);
            setLook("view");
            lookRef.current = "view";
          }}
          onFound={onFound}
          onDied={onDied}
        />
      )}
    </CanyonFrame>
  );
}
