import { useEffect, useRef, useState } from "react";
import type { Tod } from "../lib/login-scene";

const FLICKER = "@keyframes qdFlicker{0%,100%{transform:scale(1,1);opacity:1}30%{transform:scale(.9,1.12);opacity:.9}60%{transform:scale(1.08,.94);opacity:1}80%{transform:scale(.95,1.08);opacity:.92}}";

const SKY: Record<Tod, { sky: string; orb: string; moon: boolean; ground: string; house: string; lit: boolean }> = {
  night: { sky: "#121a30", orb: "#e8e2c0", moon: true, ground: "#0b0f0a", house: "#1e2228", lit: true },
  dusk: { sky: "#7a5878", orb: "#ffb070", moon: false, ground: "#1a1518", house: "#2a2028", lit: true },
  dawn: { sky: "#c79a8a", orb: "#f3d9a0", moon: false, ground: "#3a3a2c", house: "#4a4038", lit: false },
  midday: { sky: "#7fb2d8", orb: "#fff1a8", moon: false, ground: "#4a5a34", house: "#6a5a4a", lit: false },
};

function Torch({ lit, h = 26 }: { lit: boolean; h?: number }) {
  return (
    <div className="flex flex-col items-center" aria-hidden="true">
      <div className="relative mb-0.5 w-3 rounded-[50%]" style={{ height: h * 0.7, background: lit ? "#ff9a2a" : "transparent", animation: lit ? "qdFlicker 1.1s infinite" : undefined, transformOrigin: "50% 100%" }}>
        {lit && <div className="absolute inset-x-[3px] bottom-[2px] h-3 rounded-[50%] bg-[#ffe27a]" />}
      </div>
      <div className="h-2 w-4 rounded-sm bg-[#2a2a2a]" />
    </div>
  );
}

/** The ghost town seen through the doorway, at the player's time of day. */
function Town({ tod }: { tod: Tod }) {
  const s = SKY[tod];
  return (
    <svg viewBox="0 0 150 210" width="100%" height="100%" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="150" height="210" fill={s.sky} />
      <circle cx="105" cy="52" r="10" fill={s.orb} />
      {s.moon && <circle cx="110" cy="48" r="9" fill={s.sky} />}
      {s.moon && [[30, 60], [70, 40], [100, 84], [46, 30]].map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="2" height="2" fill="#e6ead8" />)}
      <rect y="140" width="150" height="70" fill={s.ground} />
      <rect x="14" y="118" width="26" height="30" fill={s.house} />
      <polygon points="10,118 27,102 44,118" fill={s.house} />
      <rect x="58" y="108" width="34" height="40" fill={s.house} />
      <polygon points="54,108 75,90 96,108" fill={s.house} />
      <rect x="104" y="124" width="26" height="24" fill={s.house} />
      <polygon points="100,124 117,110 134,124" fill={s.house} />
      <rect x="24" y="128" width="6" height="8" fill={s.lit ? "#ffb84a" : "#2a2a2a"} />
      <rect x="78" y="122" width="6" height="8" fill={s.lit ? "#ffb84a" : "#2a2a2a"} />
      <rect x="64" y="122" width="6" height="8" fill="#2a2a2a" />
    </svg>
  );
}

type Phase = "closed" | "opening" | "diving" | "fading";

/**
 * The closed door of the ghost town. A tap opens it onto the town, the camera dives through the doorway, and
 * `onEnter` is called when the screen has gone dark, so the game starts out of the dark. With reduced motion the
 * door simply fades out. `onStart` is called at the first tap (the rest of the screen fades away).
 */
export function QuestDoor({ tod, w, h, onStart, onEnter }: { tod: Tod; w: number; h: number; onStart: () => void; onEnter: () => void }) {
  const [phase, setPhase] = useState<Phase>("closed");
  const timers = useRef<number[]>([]);
  const enterRef = useRef(onEnter);
  enterRef.current = onEnter;
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const still = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const lit = SKY[tod].lit;

  const go = () => {
    if (phase !== "closed") return;
    onStart();
    const at = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));
    if (still) {
      setPhase("fading");
      at(500, () => enterRef.current());
      return;
    }
    setPhase("opening");
    at(1300, () => setPhase("diving"));
    at(2700, () => setPhase("fading"));
    at(3400, () => enterRef.current());
  };

  const open = phase !== "closed";
  const pillar = "w-3 rounded-sm";
  return (
    <>
      <style>{FLICKER}</style>
      <div className="flex items-end gap-2" style={{ position: "relative", zIndex: phase === "diving" || phase === "fading" ? 40 : 1 }}>
        <div className="flex flex-col items-center">
          <Torch lit={lit} />
          <div className={pillar} style={{ height: h * 0.62, background: "#8a8070", boxShadow: "inset 3px 0 0 rgba(255,255,255,.22), inset -3px 0 0 rgba(0,0,0,.3)" }} />
        </div>
        <div
          role="button"
          tabIndex={0}
          aria-label="Enter the ghost town"
          data-ocid="quest.log.enter"
          onClick={go}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              go();
            }
          }}
          className="relative cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
          style={{
            width: w,
            height: h,
            perspective: 700,
            transformOrigin: "50% 58%",
            transform: phase === "diving" || phase === "fading" ? "scale(7)" : "none",
            transition: phase === "diving" ? "transform 1.6s cubic-bezier(.5,0,.9,.6)" : undefined,
          }}
        >
          <div className="absolute inset-0 overflow-hidden bg-[#121a30]" style={{ border: "10px solid #8a8070", borderBottomWidth: 14, borderRadius: "999px 999px 0 0", boxShadow: "0 6px 18px rgba(0,0,0,.5)" }}>
            <Town tod={tod} />
            {(["l", "r"] as const).map((side) => (
              <div
                key={side}
                className="absolute bottom-0 top-0"
                style={{
                  width: "50%",
                  [side === "l" ? "left" : "right"]: 0,
                  background: "#4a3420",
                  backgroundImage: "repeating-linear-gradient(90deg,transparent 0 17px,#35240f 17px 19px)",
                  transformOrigin: side === "l" ? "0 50%" : "100% 50%",
                  transform: open ? `rotateY(${side === "l" ? -105 : 105}deg)` : "none",
                  transition: "transform 1.1s ease-in-out",
                  borderRight: side === "l" ? "1px solid #2a1c08" : undefined,
                  borderLeft: side === "r" ? "1px solid #2a1c08" : undefined,
                }}
              >
                <div className="absolute inset-x-0 h-[7px] bg-[#2a2a2a]" style={{ top: "22%" }} />
                <div className="absolute inset-x-0 h-[7px] bg-[#2a2a2a]" style={{ top: "70%" }} />
                <span className="absolute h-3 w-3 rounded-full border-2 border-[#c8a24a]" style={{ top: "52%", [side === "l" ? "right" : "left"]: 6 }} />
              </div>
            ))}
          </div>
          <div
            className="absolute rounded-[3px] border-2 border-[#e8c86a] bg-[#c8a24a] px-1 py-2 text-center font-medium text-[#2a1c08] [font-family:Cinzel,Georgia,serif]"
            style={{ left: 4, right: 4, bottom: h * 0.1, fontSize: w < 160 ? 12 : 14, opacity: open ? 0 : 1, transition: "opacity .4s" }}
          >
            Enter the ghost town
          </div>
        </div>
        <div className="flex flex-col items-center">
          <Torch lit={lit} />
          <div className={pillar} style={{ height: h * 0.62, background: "#8a8070", boxShadow: "inset 3px 0 0 rgba(255,255,255,.22), inset -3px 0 0 rgba(0,0,0,.3)" }} />
        </div>
      </div>
      {phase === "fading" && <div className="pointer-events-none fixed inset-0 z-[70] bg-[#0b0f0a]" style={{ animation: "qdFade .6s ease-out both" }} />}
      <style>{"@keyframes qdFade{from{opacity:0}to{opacity:1}}"}</style>
    </>
  );
}
