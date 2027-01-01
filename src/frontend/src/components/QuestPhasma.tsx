import { useEffect, useRef, useState } from "react";
import { questPerk } from "../lib/quest/forum/errands";
import {
  CH,
  CW,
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
  drawGlass,
  drawScare,
  drawWindow,
  drawWindowGhost,
  phasmaStep,
} from "../lib/quest/forum/phasma";
import { DOOR, HERO_START, ISO_H, ISO_SPOTS, ISO_W, P, drawIsoHouse, isFree, onDoor, route, unproject } from "../lib/quest/forum/phasma-iso";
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
      ? step0 >= 10
        ? "p10"
        : step0 >= 9
          ? "p9"
          : step0 >= 2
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
  const walkRef = useRef<{ id: SpotId | null; path: [number, number][]; out?: boolean } | null>(null);
  const [speaking, setSpeaking] = useState(true);
  const [node, setNode] = useState<string>(first);
  const [, force] = useState(0);
  // In the house everything is in floor tiles (the isometric room); the window scene uses the flat picture.
  const VW = mode === "house" ? ISO_W : CW;
  const VH = mode === "house" ? ISO_H : CH;
  const hero = useRef({ x: HERO_START.x, y: HERO_START.y, face: 1 });
  const phasma = useRef({ x: 5, y: 1.6, face: -1 });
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
    const sp2 = ISO_SPOTS[id];
    const path = route(hero.current.x, hero.current.y, sp2.sx, sp2.sy);
    walkRef.current = { id, path: path.length ? path : [[sp2.sx, sp2.sy]] };
    setWalking(id);
  };
  // A tap on the floor walks the hero there.
  const tapFloor = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (mode !== "house" || speaking || walkRef.current || hunt) return;
    const r = e.currentTarget.getBoundingClientRect();
    const sx = ((e.clientX - r.left) / r.width) * ISO_W;
    const sy = ((e.clientY - r.top) / r.height) * ISO_H;
    // The door: walk to it and go out.
    if (onDoor(sx, sy)) {
      const path = route(hero.current.x, hero.current.y, DOOR.stand.x, DOOR.stand.y);
      walkRef.current = { id: null, path: path.length ? path : [[DOOR.stand.x, DOOR.stand.y]], out: true };
      return;
    }
    const [tx, ty] = unproject(sx, sy);
    if (!isFree(tx, ty)) return;
    if (tx < 0.6 && ty > DOOR.y0 - 0.3 && ty < DOOR.y1 + 0.3) {
      const path = route(hero.current.x, hero.current.y, DOOR.stand.x, DOOR.stand.y);
      if (path.length) walkRef.current = { id: null, path, out: true };
      return;
    }
    const path = route(hero.current.x, hero.current.y, tx, ty);
    if (path.length) walkRef.current = { id: null, path };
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
      g.clearRect(0, 0, VW, VH);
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
        const tx = talking ? 4.6 : 4 + 2 * Math.sin(t * 0.3);
        const ty = talking ? 1.7 : 1.5 + 0.6 * Math.cos(t * 0.23);
        const dx = tx - p.x;
        const dy = ty - p.y;
        const dl = Math.hypot(dx, dy);
        if (dl > 0.03) {
          const m = Math.min(dl, 0.9 * dt);
          p.x += (dx / dl) * m;
          p.y += (dy / dl) * m;
          p.face = dx - dy < 0 ? -1 : 1;
        }
        // The hero walks along a route round the furniture, to a tapped spot or a hiding place.
        const wk = walkRef.current;
        let stepping = 0;
        if (wk) {
          const next = wk.path[0];
          if (!next) {
            walkRef.current = null;
            setWalking(null);
            if (wk.id) setHunt(wk.id);
            else if (wk.out) closeRef.current();
          } else {
            const ex = next[0] - hero.current.x;
            const ey = next[1] - hero.current.y;
            const el = Math.hypot(ex, ey);
            const m = 2.2 * dt;
            if (el <= m) {
              hero.current.x = next[0];
              hero.current.y = next[1];
              wk.path.shift();
            } else {
              hero.current.x += (ex / el) * m;
              hero.current.y += (ey / el) * m;
            }
            hero.current.face = ex - ey < 0 ? -1 : 1;
            stepping = 1 + (Math.floor(t * 8) % 2);
          }
        }
        const arrows = litRef.current && !walkRef.current && !speakingRef.current ? SPOTS.filter((sp) => !spotFound(ownedRef.current, sp.id)).map((sp) => sp.id) : [];
        drawIsoHouse(g, t, litRef.current, { hero: { ...hero.current, step: stepping }, phasma: p }, arrows);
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
    const [px, py] = P(a.x, a.y);
    return personBox((px / ISO_W) * 100, (py / ISO_H) * 100, 12, 20, ISO_W, ISO_H);
  };

  const spotBox = (id: SpotId) => {
    const a = ISO_SPOTS[id];
    const [px, py] = P(a.ax, a.ay, a.az);
    return { left: `${((px - 12) / ISO_W) * 100}%`, top: `${((py - 18) / ISO_H) * 100}%`, width: `${(24 / ISO_W) * 100}%`, height: `${(30 / ISO_H) * 100}%` };
  };
  const n = SCRIPT[node];
  const showLine = mode === "house" && !!n && speaking;
  return (
    <CanyonFrame ratio={VW / VH} z={70} ocid="quest.phasma">
      <canvas ref={cv} width={VW} height={VH} onClick={tapFloor} className="block w-full" style={{ imageRendering: "pixelated", aspectRatio: `${VW} / ${VH}` }} aria-label="Phasma's house" data-ocid="quest.phasma.canvas" />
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
            style={spotBox(sp.id)}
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
