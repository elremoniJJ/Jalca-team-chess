import { useEffect, useRef } from "react";
import { drawPickup } from "../lib/quest/forum/maze-art";

/** The go-go dancer, small, dancing beside the piece she turned (bottom right corner of its square). */
export function DancerBadge() {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    let raf = 0;
    const draw = (now: number) => {
      g.clearRect(0, 0, 30, 44);
      g.imageSmoothingEnabled = false;
      g.save();
      g.translate(15, 42);
      drawPickup(g, "lust", 0, 0, now / 1000);
      g.restore();
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <canvas
      ref={ref}
      width={30}
      height={44}
      aria-label="The go-go dancer"
      className="pointer-events-none absolute -bottom-0.5 -right-0.5 z-10 h-[62%] w-auto"
      style={{ imageRendering: "pixelated" }}
    />
  );
}
