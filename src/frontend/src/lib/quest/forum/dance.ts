/**
 * The dancing of a party: while a dopamine shot's song plays, everyone on a map sways, hops and squashes to the beat.
 * It only needs the y of someone's feet, so any sprite can do it: the picture is sheared and squashed round the feet.
 */
import { partyInfo, type PartyMood } from "../powers";

const FREQ: Record<PartyMood, number> = { happy: 2.2, neon: 2.0, metal: 2.7, chill: 0.8 };
const HOP: Record<PartyMood, number> = { happy: 4, neon: 3, metal: 5, chill: 1 };
const SWAY: Record<PartyMood, number> = { happy: 0.12, neon: 0.1, metal: 0.04, chill: 0.17 };

/** Draws one thing as a dancer (feet at y, `i` makes each dancer a little different). */
export function dancing(g: CanvasRenderingContext2D, y: number, i: number, draw: () => void) {
  const info = partyInfo();
  if (!info) {
    draw();
    return;
  }
  const m = info.mood;
  const t = (typeof performance !== "undefined" ? performance.now() : Date.now()) / 1000;
  const ph = t * FREQ[m] * Math.PI * 2 + i * 1.3;
  const hop = Math.round(m === "chill" ? Math.sin(ph) * HOP[m] : -Math.abs(Math.sin(ph)) * HOP[m]);
  // Whole pixels only: shearing or stretching the little squares would open gaps between them.
  const side = Math.round(Math.sin(ph / 2) * SWAY[m] * 14);
  g.save();
  g.translate(side, hop);
  void y;
  draw();
  g.restore();
}

interface Entry {
  y: number;
  dance?: boolean;
  draw: (g: CanvasRenderingContext2D) => void;
}

/** Sort a map's things from back to front and draw them; the ones marked `dance` dance during a party. */
export function drawSorted(g: CanvasRenderingContext2D, list: Entry[]) {
  list.sort((a, b) => a.y - b.y);
  let i = 0;
  for (const it of list) {
    if (it.dance) dancing(g, it.y, i++, () => it.draw(g));
    else it.draw(g);
  }
}
