import { useEffect, useRef, useState } from "react";
import { LOOKS } from "../lib/quest/forum/art";
import { questPerk } from "../lib/quest/forum/errands";
import {
  CH,
  CW,
  FLOOR_Y,
  PHASMA,
  WINDOW_SECS,
  drawActor,
  drawGlass,
  drawHouse,
  drawPhasma,
  drawScare,
  drawSquare,
  drawWindow,
  drawWindowGhost,
  phasmaStep,
} from "../lib/quest/forum/phasma";
import { CanyonFrame, FrameBottom, frameBtn, personBox, type PicBox } from "./CanyonFrame";
import { ComicBubble, ComicChoices } from "./ComicBubble";

type Who = "hero" | "phasma" | "cow" | "spoon" | "dio";
type Scene = "window" | "house" | "square";
interface Node {
  who: Who;
  text: string;
  next?: string;
  /** What the hero can say (when `who` is "hero"). */
  choices?: { label: string; to: string }[];
  /** Goes on by itself after this many seconds. */
  auto?: number;
  /** Something that happens when this line comes up. */
  act?: "toSquare" | "phasmaIn" | "heroJoin" | "dioIn" | "phasmaOut" | "end" | "lantern";
  /** Taken instead of `next` when the hero has already saved cowlevel and Spoon. */
  nextFreed?: string;
}

const NAME: Record<Who, string> = { hero: "You", phasma: "Phasma", cow: "cowlevel", spoon: "Spoon", dio: "Dionysus" };

const SCRIPT: Record<string, Node> = {
  // ---- In the house, the first time ----
  h1: { who: "phasma", text: "Where are they?! ...Oh. A visitor. Mind the mess. I cannot find my cards.", next: "h2" },
  h2: { who: "hero", text: "", choices: [{ label: "Where did you last put them?", to: "h3" }] },
  h3: { who: "phasma", text: "I did not put them anywhere. I came to pick them up, but cowlevel hid them somewhere in this house.", next: "h4" },
  h4: { who: "hero", text: "", choices: [{ label: "Isn't this your house?", to: "h5" }] },
  h5: { who: "phasma", text: "It used to be. I gave it to Spoon, because I am moving to Solana.", next: "h6" },
  h6: { who: "phasma", text: "Spoon says he does not know where the cards are. cowlevel may have hidden them as a joke. And now neither of them can be found.", next: "h6b", nextFreed: "h7" },
  // Not saved yet.
  h6b: { who: "hero", text: "", choices: [{ label: "I'll try to find them.", to: "h6c" }] },
  h6c: { who: "phasma", text: "Please do. It will help.", next: "end1" },
  // Saved already, or saved later.
  h7: { who: "hero", text: "", choices: [{ label: "They are not missing. I saved them from Freddy Longarms.", to: "h8" }] },
  h8: { who: "phasma", text: "What? Really?!", act: "toSquare", next: "sq1" },
  // ---- Back in the house with no news ----
  p1: { who: "phasma", text: "Any news of cowlevel and Spoon? I still cannot find my cards.", next: "p1b" },
  p1b: { who: "hero", text: "", choices: [{ label: "Not yet. I'll keep looking.", to: "p1c" }] },
  p1c: { who: "phasma", text: "Hurry. My ship will not wait for ever.", next: "end0" },
  // ---- Back in the house after the lantern ----
  p2: { who: "phasma", text: "They are hidden somewhere in the dark of this house. Your lantern should show you.", next: "end0" },
  // ---- The square ----
  sq1: { who: "phasma", text: "..!", auto: 1.4, act: "phasmaIn", next: "sq2" },
  sq2: { who: "cow", text: "...", auto: 1.3, next: "sq3" },
  sq3: { who: "spoon", text: "..?", auto: 1.3, act: "heroJoin", next: "sq4" },
  sq4: { who: "phasma", text: "Just tell me where they are.", next: "sq5" },
  sq5: { who: "cow", text: "...", auto: 1.4, next: "sq6" },
  sq6: { who: "spoon", text: "I really do not know where they are.", next: "sq7" },
  sq7: { who: "hero", text: "", choices: [{ label: "Did you hide Phasma's cards?", to: "sq8" }, { label: "(Let them talk.)", to: "sq8b" }] },
  sq8b: { who: "phasma", text: "cowlevel. Did you hide them?", next: "sq8" },
  sq8: { who: "cow", text: "Maybe.", next: "sq9" },
  sq9: { who: "phasma", text: "Spoon said you did!", next: "sq10" },
  sq10: { who: "spoon", text: "Perhaps cowlevel should be the one to tell us.", next: "sq11" },
  sq11: { who: "cow", text: "You are going to leave. Phasma is going to leave!", next: "sq12" },
  sq12: { who: "spoon", text: "We do not want him to leave. That is true.", act: "dioIn", next: "sq13" },
  sq13: { who: "dio", text: "Let him go. The world outside this ghost town is big, and good to explore. Perhaps he will come back one day.", next: "sq14" },
  sq14: { who: "cow", text: "...Fine.", next: "sq15" },
  sq15: { who: "cow", text: "The cards told me they did not want to leave.", next: "sq16" },
  sq16: { who: "phasma", text: "Don't lie! Cards don't speak!", next: "sq17" },
  sq17: { who: "cow", text: "They do, if you listen carefully. And I cannot remember exactly where I hid them.", next: "sq18" },
  sq18: { who: "phasma", text: "ARGH!", auto: 1.8, act: "phasmaOut", next: "sq19" },
  sq19: { who: "cow", text: "Sorry. If you want to help him leave our happy ghost town, this lantern could help. They were hidden well. In the dark.", next: "sq20" },
  sq20: { who: "hero", text: "", choices: [{ label: "Take the lantern.", to: "sq21" }] },
  sq21: { who: "cow", text: "Good luck. Mind the dark.", act: "lantern", next: "end2" },
};

interface Actor {
  x: number;
  y: number;
  tx: number;
  face: number;
  speed: number;
  show: boolean;
}
const mk = (x: number, y: number, face = 1): Actor => ({ x, y, tx: x, face, speed: 60, show: true });

interface Props {
  mode: "window" | "house";
  owned: string[];
  /** cowlevel and Spoon are out of the box. */
  freed: boolean;
  onRecord: (perks: string[]) => void;
  /** The hero takes the lantern (the town sees to a full bag). */
  onLantern: () => void;
  onClose: (scared?: boolean) => void;
}

export function QuestPhasma({ mode, owned, freed, onRecord, onLantern, onClose }: Props) {
  const cv = useRef<HTMLCanvasElement | null>(null);
  const step0 = phasmaStep(owned);
  const [scene, setScene] = useState<Scene>(mode);
  const sceneRef = useRef<Scene>(mode);
  const first = mode === "house" ? (step0 >= 2 ? "p2" : step0 >= 1 ? (freed ? "h7" : "p1") : "h1") : "";
  const [node, setNode] = useState<string>(first);
  const [, force] = useState(0);
  const actors = useRef({
    hero: mk(46, FLOOR_Y, 1),
    phasma: mk(170, FLOOR_Y - 4, -1),
    cow: { ...mk(200, 140, -1), show: false },
    spoon: { ...mk(232, 142, -1), show: false },
    dio: { ...mk(350, 146, -1), show: false },
  });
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
    if (id === "end2") return onClose();
    const n = SCRIPT[id];
    if (!n) return onClose();
    const a = actors.current;
    switch (n.act) {
      case "toSquare":
        if (step0 < 1) onRecord([questPerk(PHASMA, 1)]);
        break;
      case "phasmaIn":
        a.phasma.show = true;
        a.phasma.x = -30;
        a.phasma.y = 150;
        a.phasma.tx = 120;
        a.phasma.speed = 110;
        a.phasma.face = 1;
        break;
      case "heroJoin":
        a.hero.tx = 150;
        a.hero.speed = 50;
        a.phasma.tx = 128;
        break;
      case "dioIn":
        a.dio.show = true;
        a.dio.tx = 268;
        a.dio.speed = 55;
        break;
      case "phasmaOut":
        a.phasma.tx = -40;
        a.phasma.speed = 140;
        a.phasma.face = -1;
        break;
      case "lantern":
        onRecord([questPerk(PHASMA, 2)]);
        onLantern();
        break;
    }
    setNode(id);
  };

  // The move from the house to the square: the cast is set out again, the picture changes.
  const enterSquareCast = () => {
    const a = actors.current;
    a.hero = mk(70, 150, 1);
    a.phasma = { ...mk(-30, 150, 1), show: false };
    a.cow = { ...mk(196, 142, -1), show: true };
    a.spoon = { ...mk(228, 144, -1), show: true };
    a.dio = { ...mk(350, 146, -1), show: false };
  };

  const advance = (n: Node) => {
    if (n.choices) return;
    const dest = (freed && n.nextFreed) || n.next || "end0";
    if (n.act === "toSquare") {
      enterSquareCast();
      sceneRef.current = "square";
      setScene("square");
    }
    go(dest);
  };

  // Automatic lines.
  useEffect(() => {
    const n = SCRIPT[node];
    if (!n?.auto) return;
    const id = window.setTimeout(() => advance(n), n.auto * 1000);
    return () => window.clearTimeout(id);
    // biome-ignore lint/correctness/useExhaustiveDependencies: one timer per line
  }, [node]);

  // Draw.
  useEffect(() => {
    const c = cv.current;
    const g = c?.getContext("2d");
    if (!c || !g) return;
    g.imageSmoothingEnabled = false;
    let raf = 0;
    let last = performance.now();
    const hold = (v: Actor, dt: number) => {
      const d = v.tx - v.x;
      if (Math.abs(d) > 0.5) {
        v.x += Math.sign(d) * Math.min(Math.abs(d), v.speed * dt);
        v.face = d < 0 ? -1 : 1;
      }
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = (now - t0.current) / 1000;
      const a = actors.current;
      for (const v of [a.hero, a.phasma, a.cow, a.spoon, a.dio]) hold(v, dt);
      const sc = sceneRef.current;
      g.clearRect(0, 0, CW, CH);
      if (sc === "window") {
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
      } else if (sc === "house") {
        // Phasma drifts about the room until he is spoken to.
        const talking = SCRIPT[node]?.who === "phasma" || SCRIPT[node]?.who === "hero";
        a.phasma.tx = talking ? 150 : 110 + 100 * (0.5 + 0.5 * Math.sin(t * 0.5));
        a.phasma.speed = 22;
        drawHouse(g, t, step0 >= 2, { x: a.hero.x + 8, y: FLOOR_Y });
        drawActor(g, LOOKS.hero, a.hero.x, a.hero.y, a.hero.face, 0);
        drawPhasma(g, a.phasma.x, a.phasma.y, a.phasma.face, t);
      } else {
        drawSquare(g, t);
        const order = [
          { y: a.hero.y, f: () => drawActor(g, LOOKS.hero, a.hero.x, a.hero.y, a.hero.face, Math.abs(a.hero.tx - a.hero.x) > 1 ? 1 + (Math.floor(t * 8) % 2) : 0) },
          { y: a.cow.y, f: () => a.cow.show && drawActor(g, LOOKS.cow, a.cow.x, a.cow.y, a.cow.face, 0) },
          { y: a.spoon.y, f: () => a.spoon.show && drawActor(g, LOOKS.spoon, a.spoon.x, a.spoon.y, a.spoon.face, 0) },
          { y: a.dio.y, f: () => a.dio.show && drawActor(g, LOOKS.dionysus, a.dio.x, a.dio.y, a.dio.face, Math.abs(a.dio.tx - a.dio.x) > 1 ? 1 + (Math.floor(t * 8) % 2) : 0) },
          { y: a.phasma.y, f: () => a.phasma.show && a.phasma.x > -20 && drawPhasma(g, a.phasma.x, a.phasma.y, a.phasma.face, t, 2.6, 1, Math.abs(a.phasma.tx - a.phasma.x) > 1 ? 1 + (Math.floor(t * 10) % 2) : 0) },
        ].sort((p, q) => p.y - q.y);
        for (const o of order) o.f();
      }
      // The window show ends by itself after a while: let the player step back.
      if (sc === "window") {
        if (t > WINDOW_SECS.scare + 0.2) setWLine((v) => (v ? v : true));
        // The fright lasts a second and a half, then the player is back in play.
        if (t > WINDOW_SECS.scare + 1.5 && !scaredRef.current) {
          scaredRef.current = true;
          setWDone(true);
          closeRef.current(true);
        }
      }
      // Keep the bubbles on the people who walk about.
      if (Math.floor(t * 10) !== Math.floor((t - dt) * 10)) force((n) => n + 1);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // biome-ignore lint/correctness/useExhaustiveDependencies: the loop reads refs; only the node changes who may roam
  }, [node]);

  const box = (who: Who): PicBox => {
    const a = actors.current[who];
    return personBox((a.x / CW) * 100, (a.y / CH) * 100, 26, 40, CW, CH);
  };
  const others = (who: Who): PicBox[] => (["hero", "phasma", "cow", "spoon", "dio"] as Who[]).filter((w) => w !== who && actors.current[w].show !== false && actors.current[w].x > -10 && actors.current[w].x < CW + 10).map(box);

  const n = SCRIPT[node];
  const showLine = scene !== "window" && !!n;
  return (
    <CanyonFrame ratio={CW / CH} z={70} ocid="quest.phasma">
      <canvas ref={cv} width={CW} height={CH} className="block w-full" style={{ imageRendering: "pixelated", aspectRatio: `${CW} / ${CH}` }} aria-label="Phasma's house" data-ocid="quest.phasma.canvas" />
      {scene === "window" && wLine && (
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
              // Dark, jagged colour inside a grey outline.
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
        <ComicBubble
          key={node}
          speaker={box(n.who)}
          avoid={others(n.who)}
          name={n.text.length > 4 ? NAME[n.who] : undefined}
          onNext={n.auto ? undefined : () => advance(n)}
          ocid="quest.phasma.line"
        >
          {n.text}
        </ComicBubble>
      )}
      {showLine && n.who === "hero" && n.choices && (
        <ComicChoices
          key={node}
          hero={box("hero")}
          avoid={others("hero")}
          options={n.choices.map((c) => ({ label: c.label, onPick: () => go(c.to), ocid: "quest.phasma.choice" }))}
        />
      )}
      <FrameBottom>
        <div className="flex justify-end">
          {scene === "window" && (
            <button type="button" className={frameBtn} onClick={() => onClose()} data-ocid="quest.phasma.back">
              {wDone ? "Step back" : "Step back from the window"}
            </button>
          )}
          {scene === "house" && (
            <button type="button" className={frameBtn} onClick={() => onClose()} data-ocid="quest.phasma.leave">
              Leave the house
            </button>
          )}
        </div>
      </FrameBottom>
    </CanyonFrame>
  );
}
