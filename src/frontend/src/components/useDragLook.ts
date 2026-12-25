import { useRef } from "react";
import type { PointerEvent } from "react";

/**
 * Drag the picture to look around (like in the ghost town); a plain tap still goes on to `onTap`.
 * `pan` moves the camera by canvas pixels; `stopLook` hands the camera back to the hero.
 */
export function useDragLook(opts: {
  viewW: number;
  viewH: number;
  pan: (dx: number, dy: number) => void;
  stopLook: () => void;
  onTap: (e: PointerEvent<HTMLCanvasElement>) => void;
}) {
  const drag = useRef<{ id: number; sx: number; sy: number; lx: number; ly: number; moved: boolean } | null>(null);
  return {
    onPointerDown: (e: PointerEvent<HTMLCanvasElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
    },
    onPointerMove: (e: PointerEvent<HTMLCanvasElement>) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 10) return;
      d.moved = true;
      const rect = e.currentTarget.getBoundingClientRect();
      opts.pan(-((e.clientX - d.lx) / rect.width) * opts.viewW, -((e.clientY - d.ly) / rect.height) * opts.viewH);
      d.lx = e.clientX;
      d.ly = e.clientY;
    },
    onPointerUp: (e: PointerEvent<HTMLCanvasElement>) => {
      const d = drag.current;
      drag.current = null;
      if (d && d.id === e.pointerId && !d.moved) {
        opts.stopLook();
        opts.onTap(e);
      }
    },
    onPointerCancel: () => {
      drag.current = null;
    },
  };
}
