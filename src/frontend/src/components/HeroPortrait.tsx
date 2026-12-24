import { useEffect, useRef } from "react";
import { LOOKS, drawPerson, type Look } from "../lib/quest/forum/art";

/** A small picture of the Quest hero, male or female, for the login page. */
export function HeroPortrait({ female, scale = 3 }: { female: boolean; scale?: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    g.clearRect(0, 0, 16, 18);
    const look: Look = { ...LOOKS.hero, extra: female ? "longhair" : "none" };
    drawPerson(g, look, 8, 16, 1, 0, 0);
  }, [female]);
  return <canvas ref={ref} width={16} height={18} aria-hidden="true" style={{ width: 16 * scale, height: 18 * scale, imageRendering: "pixelated" }} />;
}
