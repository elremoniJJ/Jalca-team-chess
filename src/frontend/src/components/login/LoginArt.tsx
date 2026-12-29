import { type ReactNode, useEffect, useRef } from "react";
import { readHeroGender } from "../../lib/quest/hero-gender";
import { type Tod, drawBalloon, drawHeroSwap, drawBattleCast, loginClock, drawBattleScene, drawCrow, drawQuestCast, drawMist, drawQuestScene, drawWall, frameColor, torchesLit } from "../../lib/login-scene";

const dprOf = () => Math.min(2, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1);
const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** The old stone wall behind every login page. Drawn once for the size of the screen and the time of day. */
export function LoginWall({ tod }: { tod: Tod }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    let timer = 0;
    const paint = () => {
      const dpr = dprOf();
      const w = Math.max(1, Math.round(window.innerWidth * dpr));
      const h = Math.max(1, Math.round(window.innerHeight * dpr));
      cv.width = w;
      cv.height = h;
      const g = cv.getContext("2d");
      if (!g) return;
      drawWall(g, w, h, tod, Math.max(0.8, Math.min(1.4, (window.innerWidth / 960) * dpr)));
    };
    paint();
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(paint, 150);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      window.clearTimeout(timer);
    };
  }, [tod]);
  return <canvas ref={ref} aria-hidden="true" className="fixed inset-0 z-0 h-full w-full" />;
}

export type ArchMood = "plain" | "faded" | "glow";

/** A stone archway looking onto one of the two worlds. The Quest world has a crow with a knife flying across it. */
export function Arch({ side, tod, mood = "plain", className = "", female }: { side: "quest" | "battle"; tod: Tod; mood?: ArchMood; className?: string; female?: boolean }) {
  const isFemale = female ?? readHeroGender() === "female";
  const femaleRef = useRef(isFemale);
  femaleRef.current = isFemale;
  const box = useRef<HTMLDivElement | null>(null);
  const cv = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const el = box.current;
    const c = cv.current;
    if (!el || !c) return;
    let raf = 0;
    let layer: HTMLCanvasElement | null = null;
    let last = 0;
    const still = reducedMotion();
    let shownFemale = femaleRef.current;
    let swapAt = -10;
    const build = () => {
      const dpr = dprOf();
      const w = Math.max(1, Math.round(el.clientWidth * dpr));
      const h = Math.max(1, Math.round(el.clientHeight * dpr));
      c.width = w;
      c.height = h;
      layer = document.createElement("canvas");
      layer.width = w;
      layer.height = h;
      const g = layer.getContext("2d");
      if (!g) return;
      if (side === "quest") drawQuestScene(g, w, h, tod, false);
      else drawBattleScene(g, w, h, tod, false);
      last = 0;
      frame(performance.now());
    };
    const frame = (now: number) => {
      const g = c.getContext("2d");
      if (g && layer && (last === 0 || now - last > 70)) {
        last = now;
        const t = still ? 0 : loginClock();
        g.drawImage(layer, 0, 0);
        if (side === "quest") {
          drawBalloon(g, c.width, c.height, t, tod);
          if (femaleRef.current !== shownFemale) {
            shownFemale = femaleRef.current;
            swapAt = t;
          }
          drawQuestCast(g, c.width, c.height, t, shownFemale);
          drawHeroSwap(g, c.width, c.height, (t - swapAt) / 0.5);
          drawCrow(g, c.width, c.height, t + 4);
        } else drawBattleCast(g, c.width, c.height, t);
        if (mood === "faded") drawMist(g, c.width, c.height);
      }
      if (!still) raf = requestAnimationFrame(frame);
    };
    build();
    const ro =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            cancelAnimationFrame(raf);
            build();
          });
    ro?.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [side, tod, mood]);
  const glow = mood === "glow" ? "0 0 0 3px #e8c86a, 0 0 28px 8px rgba(232,184,58,.75)" : "0 6px 18px rgba(0,0,0,.5)";
  return (
    <div
      ref={box}
      className={`relative overflow-hidden rounded-t-[999px] ${className}`}
      style={{ border: `10px solid ${mood === "glow" ? "#e8c86a" : frameColor(tod)}`, borderBottomWidth: 14, boxShadow: glow }}
    >
      <canvas ref={cv} aria-hidden="true" className="block h-full w-full" />
    </div>
  );
}

const FLICKER = `@keyframes jalcaFlicker{0%,100%{transform:scale(1,1);opacity:1}30%{transform:scale(.9,1.12);opacity:.9}60%{transform:scale(1.08,.94);opacity:1}80%{transform:scale(.95,1.08);opacity:.92}}`;

function Torch({ lit, tod }: { lit: boolean; tod: Tod }) {
  return (
    <div className="relative flex h-24 w-6 flex-col items-center justify-end" aria-hidden="true">
      {lit && (
        <>
          <div className="absolute -top-8 h-24 w-24 rounded-full" style={{ background: "radial-gradient(circle,rgba(255,170,60,.45),rgba(255,170,60,0) 70%)" }} />
          <div className="relative mb-0.5 h-5 w-3 rounded-[50%] bg-[#ff9a2a]" style={{ animation: "jalcaFlicker 1.1s infinite" }}>
            <div className="absolute inset-x-[3px] bottom-[2px] h-3 rounded-[50%] bg-[#ffe27a]" />
          </div>
        </>
      )}
      <div className="h-2 w-4 rounded-sm bg-[#2a2a2a]" />
      <div className="h-8 w-1.5 bg-[#4a3420]" />
      <span className="sr-only">{tod}</span>
    </div>
  );
}

/** An archway with its carved keystone, its pillars and its two torches (lit at dusk and at night). */
export function Door({
  side,
  tod,
  mood = "plain",
  icon,
  className = "h-[260px] w-[290px]",
  female,
  children,
}: { side: "quest" | "battle"; tod: Tod; mood?: ArchMood; icon: string; className?: string; female?: boolean; children?: ReactNode }) {
  const lit = torchesLit(tod);
  const stone = frameColor(tod);
  return (
    <div className="flex flex-col items-center">
      <style>{FLICKER}</style>
      <div className="relative">
        <div
          className="absolute left-1/2 z-10 -translate-x-1/2 rounded-b-md border border-[#6a5a3a] bg-[#b8a67a] px-3 pb-1 pt-0.5 text-lg text-[#3a2e18]"
          style={{ top: -22, clipPath: "polygon(0 0,100% 0,88% 100%,12% 100%)" }}
          aria-hidden="true"
        >
          {icon}
        </div>
        <div className="flex items-end gap-2">
          <div className="hidden flex-col items-center sm:flex">
            <Torch lit={lit} tod={tod} />
            <div className="h-36 w-4 rounded-sm" style={{ background: stone, boxShadow: "inset 3px 0 0 rgba(255,255,255,.25), inset -3px 0 0 rgba(0,0,0,.3)" }} />
          </div>
          <Arch side={side} tod={tod} mood={mood} className={className} female={female} />
          <div className="hidden flex-col items-center sm:flex">
            <Torch lit={lit} tod={tod} />
            <div className="h-36 w-4 rounded-sm" style={{ background: stone, boxShadow: "inset 3px 0 0 rgba(255,255,255,.25), inset -3px 0 0 rgba(0,0,0,.3)" }} />
          </div>
        </div>
      </div>
      {children}
    </div>
  );
}
