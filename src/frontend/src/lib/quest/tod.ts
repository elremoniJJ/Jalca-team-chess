import { timeOfDayAt, TONES, type TimeOfDay } from "./forum/scene";

export type { TimeOfDay };

/**
 * The time of day in Stage 1 is the one on the player's device, exactly like the ICP ghost town (dawn 5-9, midday 9-16,
 * dusk 16-19, night 19-5). `?tod=dusk` in the address previews another.
 */
export function questTod(): TimeOfDay {
  try {
    const q = new URLSearchParams(window.location.search).get("tod");
    if (q === "dawn" || q === "midday" || q === "dusk" || q === "night") return q;
  } catch {
    // No window: the clock decides.
  }
  return timeOfDayAt(new Date());
}

/** A light that glows at dusk and at night: a warm window, a fire, a candle. */
export interface Glow {
  x: number;
  y: number;
  r: number;
  color: string;
}

/** Where the windows of the village houses are on a level map (pixels), so they can glow. */
export function windowSpots(map: string[], lv: number): Glow[] {
  const out: Glow[] = [];
  if (lv >= 3) {
    // The doors of the homes: lanterns and candles glow when it is dim.
    for (let r = 0; r < 16; r++) for (let c = 0; c < 16; c++) if (map[r][c] === "U") out.push({ x: c * 16 + 8, y: r * 16 + 9, r: 24, color: lv === 6 ? "rgba(255,150,60,.5)" : "rgba(255,200,100,.45)" });
    return out;
  }
  for (let r = 0; r < 16; r++) {
    for (let c = 0; c < 16; c++) {
      if (map[r][c] !== "H") continue;
      const bot = map[r + 1]?.[c] !== "H";
      const l = map[r]?.[c - 1] !== "H";
      if (bot && !l) out.push({ x: c * 16 + 8, y: r * 16 + 8, r: 22, color: "rgba(255,190,90,.55)" });
    }
  }
  return out;
}

/**
 * The colour of the time of day over a picture of `size` pixels, like the ghost town: veils, a little light in the day,
 * glowing lights at dusk and night, then a soft dark edge. `strength` 1 is outdoors; rooms take less.
 */
export function paintTone(g: CanvasRenderingContext2D, tod: TimeOfDay, t: number, lights: Glow[], size = 256, strength = 1, lift = true): void {
  const tone = TONES[tod];
  g.save();
  g.globalAlpha = strength;
  for (const veil of tone.veils) {
    g.fillStyle = veil;
    g.fillRect(0, 0, size, size);
  }
  if (tone.lift && lift) {
    g.globalCompositeOperation = "lighter";
    g.fillStyle = tone.lift;
    g.fillRect(0, 0, size, size);
  }
  g.globalAlpha = Math.min(1, tone.glow);
  g.globalCompositeOperation = "lighter";
  for (const l of lights) {
    const flick = 0.88 + 0.12 * Math.sin(t * 0.7 + l.x * 0.3);
    const grad = g.createRadialGradient(l.x, l.y, 1, l.x, l.y, l.r * flick);
    grad.addColorStop(0, l.color);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
  }
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = strength;
  const vg = g.createRadialGradient(size / 2, size / 2, size * 0.35, size / 2, size / 2, size * 0.72);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, tone.vignette);
  g.fillStyle = vg;
  g.fillRect(0, 0, size, size);
  g.restore();
}
