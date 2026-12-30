import { useEffect, useRef } from "react";
import { type PartyMood, partyInfo } from "../lib/quest/powers";

/**
 * The colour of a dopamine party: waves washed over the whole picture. They are blended as colour only (the light and
 * dark of the picture underneath stay as they are), so every outline and the game itself stay as clear as ever.
 */
const PALETTE: Record<PartyMood, string[]> = {
  happy: ["#ffd23f", "#ff7eb6", "#ff9f43", "#5ad2ff", "#9be15d"],
  neon: ["#00f0ff", "#ff2bd6", "#7a5cff", "#00ffa3"],
  metal: ["#b00020", "#ff2a1a", "#3a0008", "#7a0010"],
  chill: ["#2fb8a8", "#9a8cff", "#6fd3c8", "#c6b8ff"],
};
const ALPHA: Record<PartyMood, number> = { happy: 0.6, neon: 0.62, metal: 0.62, chill: 0.5 };
const SPEED: Record<PartyMood, number> = { happy: 1.2, neon: 1.6, metal: 2.2, chill: 0.35 };

/** The height of a wave at x (0..1 across), for the style of the mood. */
function wave(m: PartyMood, x: number, t: number, k: number): number {
  const p = x * (m === "chill" ? 2.2 : 3.4) + t * SPEED[m] + k * 1.7;
  switch (m) {
    case "happy":
      return Math.sin(p * 2) * 0.6 + Math.sin(p * 3.3 + 1) * 0.25;
    case "chill":
      return Math.sin(p) * 0.7 + Math.sin(p * 0.5 + 2) * 0.3;
    case "metal": {
      // Jagged teeth: a sharp triangle wave.
      const q = (p * 1.6) % 2;
      return (q < 1 ? q : 2 - q) * 2 - 1;
    }
    default: {
      // Neon: smooth swells with spikes riding on them.
      const q = (p * 2.4) % 2;
      return Math.sin(p * 1.5) * 0.5 + (q < 1 ? q : 2 - q) * 0.5 - 0.25;
    }
  }
}

export function PartyWaves({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (!active) return;
    const cv = ref.current;
    if (!cv) return;
    const g = cv.getContext("2d");
    if (!g) return;
    let raf = 0;
    let last = 0;
    const draw = (ms: number) => {
      raf = requestAnimationFrame(draw);
      if (ms - last < 33) return;
      last = ms;
      const info = partyInfo();
      const w = cv.width;
      const h = cv.height;
      g.clearRect(0, 0, w, h);
      if (!info) return;
      const m = info.mood;
      const t = ms / 1000;
      const cols = PALETTE[m];
      const bands = m === "chill" ? 5 : 7;
      const step = m === "metal" ? 6 : 8;
      for (let b = 0; b < bands; b++) {
        const base = ((b + 0.5) / bands) * h;
        const amp = (h / bands) * (m === "metal" ? 0.95 : m === "chill" ? 0.8 : 0.75);
        g.beginPath();
        g.moveTo(0, h);
        for (let x = 0; x <= w; x += step) g.lineTo(x, base + wave(m, x / w, t, b) * amp);
        g.lineTo(w, h);
        g.closePath();
        g.globalAlpha = ALPHA[m] * (m === "chill" ? 0.7 : 0.55);
        g.fillStyle = cols[b % cols.length];
        g.fill();
      }
      g.globalAlpha = 1;
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [active]);
  if (!active) return null;
  return (
    <canvas
      ref={ref}
      width={240}
      height={140}
      aria-hidden="true"
      data-ocid="quest.party"
      className="pointer-events-none absolute inset-0 z-[5] h-full w-full"
      style={{ mixBlendMode: "color" }}
    />
  );
}
