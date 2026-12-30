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
import { ComicBubble, ComicChoices } from "./ComicBubble";

type Scene = "window" | "house";

interface Props {
  mode: Scene;
  owned: string[];
  /** cowlevel and Spoon are out of the box. */
  freed: boolean;
  onRecord: (perks: string[]) => void;
  /** Phasma runs out to the square: the rest of the talk is played on the town map itself. */
  onCut: () => void;
  /** The scene is over. `scared` is true when the window show ended in the fright. */
  onClose: (scared?: boolean) => void;
}

/** Phasma's window show, and the inside of his house. (The talk with cowlevel and Spoon happens on the map.) */
export function QuestPhasma({ mode, owned, freed, onRecord, onCut, onClose }: Props) {
  const cv = useRef<HTMLCanvasElement | null>(null);
  const step0 = phasmaStep(owned);
  const first = mode === "house" ? (step0 >= 2 ? "p2" : step0 >= 1 ? (freed ? "h7" : "p1") : "h1") : "";
  const [node, setNode] = useState<string>(first);
  const [, force] = useState(0);
  const hero = useRef({ x: 46, y: FLOOR_Y });
  const phasma = useRef({ x: 170, y: FLOOR_Y - 4, tx: 170, face: -1 });
  const t0 = useRef(performance.now());
  const [wDone, setWDone] = useState(false);
  const [wLine, setWLine] = useState(false);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const scaredRef = useRef(false);

  const go = (id: string) => {
    if (id === "end0") return onClose();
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
    go(n.next ?? "end0");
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
        drawHouse(g, t, step0 >= 2, { x: hero.current.x + 8, y: FLOOR_Y });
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
  const showLine = mode === "house" && !!n;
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
