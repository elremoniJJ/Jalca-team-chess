import { useEffect, useRef, useState } from "react";
import { LOOKS } from "../lib/quest/forum/art";
import { questPerk } from "../lib/quest/forum/errands";
import {
  CH,
  CW,
  FLOOR_Y,
  NAME,
  PHASMA,
  SCRIPT,
  SPOTS,
  type SpotId,
  cardsFound,
  cardsGiven,
  givenPerk,
  spotFound,
  WINDOW_SECS,
  type Who,
  drawActor,
  drawGlass,
  drawHouse,
  drawPhasma,
  drawScare,
  drawWindow,
  drawWindowGhost,
  phasmaStep,
} from "../lib/quest/forum/phasma";
import { CanyonFrame, FrameBottom, frameBtn, personBox, type PicBox } from "./CanyonFrame";
import { CardHunt } from "./CardHunt";
import { ComicBubble, ComicChoices } from "./ComicBubble";
import type { ItemId } from "../lib/quest/inventory";

type Scene = "window" | "house";

interface Props {
  mode: Scene;
  owned: string[];
  /** cowlevel and Spoon are out of the box. */
  freed: boolean;
  /** The tool in the hero's hand: a torch or a lantern lights the room. */
  held?: ItemId | null;
  onRecord: (perks: string[]) => void;
  /** Phasma runs out to the square: the rest of the talk is played on the town map itself. */
  onCut: () => void;
  /** The scene is over. `scared` is true when the window show ended in the fright. */
  onClose: (scared?: boolean) => void;
}

/** Phasma's window show, and the inside of his house. (The talk with cowlevel and Spoon happens on the map.) */
export function QuestPhasma({ mode, owned, freed, held = null, onRecord, onCut, onClose }: Props) {
  const cv = useRef<HTMLCanvasElement | null>(null);
  const step0 = phasmaStep(owned);
  const found0 = cardsFound(owned);
  const given0 = cardsGiven(owned);
  // With the lantern taken: cards in the hero's pocket are handed over first, else Phasma says how many are missing.
  const first =
    mode === "house"
      ? step0 >= 2
        ? found0 > given0
          ? `g${found0}`
          : given0 === 0
            ? "p2"
            : `p${given0 + 3}`
        : step0 >= 1
          ? freed
            ? "h7"
            : "p1"
          : "h1"
      : "";
  const lit = held === "torch" || held === "lantern";
  const litRef = useRef(lit);
  litRef.current = lit;
  const [hunt, setHunt] = useState<SpotId | null>(null);
  const [walking, setWalking] = useState<SpotId | null>(null);
  const walkRef = useRef<{ id: SpotId; x: number } | null>(null);
  const [speaking, setSpeaking] = useState(true);
  const [node, setNode] = useState<string>(first);
  const [, force] = useState(0);
  const hero = useRef({ x: 46, y: FLOOR_Y });
  const phasma = useRef({ x: 170, y: FLOOR_Y - 4, tx: 170, face: -1 });
  const t0 = useRef(performance.now());
  const [wDone, setWDone] = useState(false);
  const [wLine, setWLine] = useState(false);
  const ownedRef = useRef(owned);
  ownedRef.current = owned;
  const speakingRef = useRef(true);
  speakingRef.current = speaking;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const scaredRef = useRef(false);

  const handOver = (id: string) => {
    // g1..g3: Phasma is given the cards found so far.
    const k = Number(id.slice(1));
    const rec: string[] = [];
    for (let i = given0 + 1; i <= k; i++) rec.push(givenPerk(i));
    if (rec.length) onRecord(rec);
  };
  const go = (id: string) => {
    if (id === "end0") {
      // With the lantern taken the hero may look round the house; before that, the visit is over.
      if (step0 >= 2) {
        setSpeaking(false);
        return;
      }
      return onClose();
    }
    if (id === "end1") {
      // Met, and promised to look for cowlevel and Spoon.
      if (step0 < 1) onRecord([questPerk(PHASMA, 1)]);
      return onClose();
    }
    if (!SCRIPT[id]) return onClose();
    setNode(id);
  };

  const advance = (id: string) => {
    const n = SCRIPT[id];
    if (!n || n.choices) return;
    if (n.act === "toSquare") {
      // "What? Really?!": he runs out. From here the talk is on the town map.
      if (step0 < 1) onRecord([questPerk(PHASMA, 1)]);
      onCut();
      return;
    }
    if (/^g[123]$/.test(id)) handOver(id);
    go(n.next ?? "end0");
  };

  const search = (id: SpotId) => {
    const sp = SPOTS.find((x) => x.id === id);
    if (!sp || walkRef.current || hunt) return;
    walkRef.current = { id, x: sp.hx };
    setWalking(id);
  };
  const cardFound = (id: SpotId) => {
    const sp = SPOTS.find((x) => x.id === id);
    if (!sp) return;
    const had = cardsFound(owned);
    onRecord([`fq-${PHASMA}-${sp.n}`]);
    setHunt(null);
    // The card goes straight to Phasma, who is waiting in the room.
    const k = had + 1;
    setSpeaking(true);
    setNode(`g${k}`);
  };

  // Draw.
  useEffect(() => {
    const c = cv.current;
    const g = c?.getContext("2d");
    if (!c || !g) return;
    g.imageSmoothingEnabled = false;
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = (now - t0.current) / 1000;
      g.clearRect(0, 0, CW, CH);
      if (mode === "window") {
        drawWindow(g, t);
        const [l0, l1] = WINDOW_SECS.ltr;
        const [r0, r1] = WINDOW_SECS.rtl;
        if (t >= l0 && t < l1) drawWindowGhost(g, (t - l0) / (l1 - l0), Math.min(1, (l1 - t) / 0.9, (t - l0) / 0.6), t, 1);
        else if (t >= r0 && t < r1) drawWindowGhost(g, 1 - (t - r0) / (r1 - r0), Math.min(1, (r1 - t) / 0.9, (t - r0) / 0.6), t, -1);
        drawGlass(g, t);
        if (t >= WINDOW_SECS.scare) {
          const k = t - WINDOW_SECS.scare;
          drawScare(g, Math.min(1, k), t);
          if (k < 0.25) {
            g.fillStyle = `rgba(255,255,255,${0.8 - k * 3})`;
            g.fillRect(0, 0, CW, CH);
          }
        }
        if (t > WINDOW_SECS.scare + 0.2) setWLine((v) => (v ? v : true));
        // The fright lasts a second and a half, then the player is back in play.
        if (t > WINDOW_SECS.scare + 1.5 && !scaredRef.current) {
          scaredRef.current = true;
          setWDone(true);
          closeRef.current(true);
        }
      } else {
        // Phasma drifts about the room until he is spoken to.
        const p = phasma.current;
        const n = SCRIPT[node];
        const talking = n?.who === "phasma" || n?.who === "hero";
        p.tx = talking ? 150 : 110 + 100 * (0.5 + 0.5 * Math.sin(t * 0.5));
        const d = p.tx - p.x;
        if (Math.abs(d) > 0.5) {
          p.x += Math.sign(d) * Math.min(Math.abs(d), 22 * dt);
          p.face = d < 0 ? -1 : 1;
        }
        // The hero walks to a hiding place that was tapped, and starts to search it.
        const wk = walkRef.current;
        if (wk) {
          const dx = wk.x - hero.current.x;
          if (Math.abs(dx) > 1) hero.current.x += Math.sign(dx) * Math.min(Math.abs(dx), 80 * dt);
          else {
            walkRef.current = null;
            setWalking(null);
            setHunt(wk.id);
          }
        }
        drawHouse(g, t, litRef.current, { x: hero.current.x + 8, y: FLOOR_Y });
        // Little arrows to the hiding places, shown only in the lantern's light.
        if (litRef.current && !walkRef.current) {
          for (const sp of SPOTS) {
            if (spotFound(ownedRef.current, sp.id) || speakingRef.current) continue;
            const bob = Math.round(Math.sin(t * 5 + sp.x) * 2);
            g.fillStyle = "#f6d24a";
            for (let i = 0; i < 4; i++) {
              g.fillRect(sp.x - 3 + i, sp.y - 12 + bob + i, 1, 2);
              g.fillRect(sp.x + 3 - i, sp.y - 12 + bob + i, 1, 2);
            }
            g.fillRect(sp.x, sp.y - 18 + bob, 1, 6);
          }
        }
        drawActor(g, LOOKS.hero, hero.current.x, hero.current.y, 1, 0);
        drawPhasma(g, p.x, p.y, p.face, t);
      }
      // Keep the bubbles on the people who walk about.
      if (Math.floor(t * 10) !== Math.floor((t - dt) * 10)) force((v) => v + 1);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // biome-ignore lint/correctness/useExhaustiveDependencies: the loop reads refs; only the node changes who may roam
  }, [node]);

  const box = (who: Who): PicBox => {
    const a = who === "hero" ? hero.current : phasma.current;
    return personBox((a.x / CW) * 100, (a.y / CH) * 100, 30, 45, CW, CH);
  };

  const n = SCRIPT[node];
  const showLine = mode === "house" && !!n && speaking;
  return (
    <CanyonFrame ratio={CW / CH} z={70} ocid="quest.phasma">
      <canvas ref={cv} width={CW} height={CH} className="block w-full" style={{ imageRendering: "pixelated", aspectRatio: `${CW} / ${CH}` }} aria-label="Phasma's house" data-ocid="quest.phasma.canvas" />
      {mode === "window" && wLine && (
        <div className="pointer-events-none absolute inset-x-0 z-10 flex justify-center" style={{ top: "50%" }} data-ocid="quest.phasma.shout">
          <style>{`
            @keyframes phasmaSplat { 0% { transform: scale(3.2) rotate(-6deg); opacity: 0; filter: blur(8px) url(#phasmaJag); }
              35% { transform: scale(0.9) rotate(2deg); opacity: 1; } 55% { transform: scale(1.08) rotate(-1deg); } 100% { transform: scale(1) rotate(0); opacity: 1; } }
            @keyframes phasmaShiver { 0%,100% { transform: translate(0,0); } 25% { transform: translate(1px,-1px); } 75% { transform: translate(-1px,1px); } }
          `}</style>
          <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
            <filter id="phasmaJag" x="-10%" y="-20%" width="120%" height="140%">
              <feTurbulence type="fractalNoise" baseFrequency="0.07 0.12" numOctaves="2" seed="4" result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale="4" />
            </filter>
          </svg>
          <p
            style={{
              fontFamily: '"Creepster", "Nosifer", Impact, fantasy',
              fontSize: "clamp(2.2rem, 9vw, 6.2rem)",
              letterSpacing: "0.04em",
              lineHeight: 1,
              textAlign: "center",
              fontWeight: 400,
              WebkitTextStroke: "7px #eceef4",
              paintOrder: "stroke fill",
              color: "#07050a",
              textShadow: "2px 3px 0 #3b0b16",
              filter: "url(#phasmaJag) drop-shadow(0 0 5px rgba(0,0,0,0.85))",
              animation: "phasmaSplat 0.55s cubic-bezier(.2,.8,.3,1.2) both, phasmaShiver 0.12s linear 0.6s infinite",
            }}
          >
            Where are they?!
          </p>
        </div>
      )}
      {showLine && n.who !== "hero" && (
        <ComicBubble key={node} speaker={box(n.who)} avoid={[box("hero")]} name={NAME[n.who]} onNext={() => advance(node)} ocid="quest.phasma.line">
          {n.text}
        </ComicBubble>
      )}
      {showLine && n.who === "hero" && n.choices && (
        <ComicChoices
          key={node}
          hero={box("hero")}
          avoid={[box("phasma")]}
          options={n.choices.map((c) => ({ label: c.label, onPick: () => go(c.to), ocid: "quest.phasma.choice" }))}
        />
      )}
      {mode === "house" && lit && !speaking && !walking && !hunt &&
        SPOTS.filter((sp) => !spotFound(owned, sp.id)).map((sp) => (
          <button
            key={sp.id}
            type="button"
            aria-label={`Search ${sp.label}`}
            className="absolute z-20 rounded-full"
            style={{ left: `${((sp.x - 14) / CW) * 100}%`, top: `${((sp.y - 22) / CH) * 100}%`, width: `${(28 / CW) * 100}%`, height: `${(34 / CH) * 100}%` }}
            onClick={() => search(sp.id)}
            data-ocid={`quest.phasma.spot.${sp.id}`}
          />
        ))}
      {hunt && <CardHunt spot={hunt} onFound={() => cardFound(hunt)} onLeave={() => setHunt(null)} />}
      <FrameBottom>
        <div className="flex justify-end">
          {mode === "window" && (
            <button type="button" className={frameBtn} onClick={() => onClose()} data-ocid="quest.phasma.back">
              {wDone ? "Step back" : "Step back from the window"}
            </button>
          )}
          {mode === "house" && (
            <button type="button" className={frameBtn} onClick={() => onClose()} data-ocid="quest.phasma.leave">
              Leave the house
            </button>
          )}
        </div>
      </FrameBottom>
    </CanyonFrame>
  );
}
