import { useContext, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { HostContext, type PicBox } from "./CanyonFrame";

/**
 * A speech bubble like in a comic: a round, pale bubble with a little pointed tail aimed at the head of whoever is
 * speaking, so it is plain who talks. When `onNext` is given, a small arrow at the bottom right asks the player to
 * tap (the bubble itself is the button) to go on to the next speaker or to end the talk.
 */
export function ComicBubble({
  speaker,
  name,
  avoid = [],
  onNext,
  nextLabel = "Next",
  children,
  ocid,
}: {
  /** The speaker's box on the picture. The tail points at the top of it. */
  speaker: PicBox;
  name?: string;
  /** Everybody else standing on the picture: the bubble keeps off them (and off the speaker). */
  avoid?: PicBox[];
  onNext?: () => void;
  nextLabel?: string;
  children: ReactNode;
  ocid?: string;
}) {
  const host = useContext(HostContext);
  const ref = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if (!size || Math.abs(size.w - w) > 1 || Math.abs(size.h - h) > 1) setSize({ w, h });
  });
  if (!host) return null;
  const W = Math.max(1, host.clientWidth);
  const H = Math.max(1, host.clientHeight);
  const px = (b: PicBox) => ({ x: (b.x / 100) * W, y: (b.y / 100) * H, w: (b.w / 100) * W, h: (b.h / 100) * H });
  const sp = px(speaker);
  const tip: { x: number; y: number } = { x: sp.x + sp.w / 2, y: sp.y + sp.h * 0.34 };
  const bwMax = Math.min(0.46 * W, 300);
  const bw = size ? Math.min(size.w, bwMax) : bwMax;
  const bh = size ? size.h : 0;
  // The bars on the picture, which a bubble must not cover.
  const hostBox = host.getBoundingClientRect();
  const hud = (which: "top" | "bottom") => {
    const el = host.querySelector(`[data-frame-hud="${which}"]`);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return r.height < 2 ? null : { x: r.left - hostBox.left, y: r.top - hostBox.top, w: r.width, h: r.height };
  };
  const top = hud("top");
  const bot = hud("bottom");
  const minT = Math.max(0.1 * H, top ? top.y + top.h + 4 : 0);
  const maxB = bot ? bot.y - 4 : H - 6;
  const blocks = [sp, ...avoid.map(px)];
  const clampL = (v: number) => Math.max(6, Math.min(W - bw - 6, v));
  const clampT = (v: number) => Math.max(minT, Math.min(maxB - bh, v));
  const overlap = (l: number, t: number) => {
    let sum = 0;
    for (const b of blocks) {
      const ox = Math.min(l + bw, b.x + b.w) - Math.max(l, b.x);
      const oy = Math.min(t + bh, b.y + b.h) - Math.max(t, b.y);
      if (ox > 0 && oy > 0) sum += ox * oy;
    }
    return sum;
  };
  // Candidates close to the speaker first: above (centred, then leaning left or right), beside, then below.
  const gap = 18;
  const cands = [
    [tip.x - bw / 2, sp.y - gap - bh],
    [tip.x - bw * 0.8, sp.y - gap - bh],
    [tip.x - bw * 0.2, sp.y - gap - bh],
    [sp.x + sp.w + 14, sp.y + sp.h / 2 - bh / 2],
    [sp.x - 14 - bw, sp.y + sp.h / 2 - bh / 2],
    [tip.x - bw / 2, sp.y + sp.h + gap],
    [tip.x - bw * 0.8, sp.y + sp.h + gap],
    [tip.x - bw * 0.2, sp.y + sp.h + gap],
  ].map(([l, t]) => [clampL(l), clampT(t)] as const);
  let best = cands[0];
  let bestScore = Infinity;
  for (const c of cands) {
    // A little extra cost for being far from the speaker, so a free spot nearby wins.
    const far = Math.hypot(c[0] + bw / 2 - tip.x, c[1] + bh / 2 - tip.y) / 40;
    const sc = overlap(c[0], c[1]) + far;
    if (sc < bestScore) {
      bestScore = sc;
      best = c;
    }
  }
  const [bl, bt] = best;
  // A bubble below the speaker points at the lower body (not through the head); otherwise at the head.
  if (bt > sp.y + sp.h - 4) tip.y = sp.y + sp.h * 0.75;
  // The tail: from the nearest edge of the bubble to the speaker's head.
  const cx = Math.max(bl + 20, Math.min(bl + bw - 20, tip.x));
  const cy = Math.max(bt + 20, Math.min(bt + bh - 20, tip.y));
  let base: [number, number, number, number];
  if (tip.y > bt + bh) base = [cx - 9, bt + bh, cx + 9, bt + bh];
  else if (tip.y < bt) base = [cx - 9, bt, cx + 9, bt];
  else if (tip.x > bl + bw) base = [bl + bw, cy - 9, bl + bw, cy + 9];
  else base = [bl, cy - 9, bl, cy + 9];
  const ink = "#2b2118";
  const paper = "#fff6e2";
  const tipPt = tip;
  return createPortal(
    <>
      <div
        ref={ref}
        role={onNext ? "button" : undefined}
        tabIndex={onNext ? 0 : undefined}
        onClick={onNext}
        onKeyDown={(e) => {
          if (onNext && (e.key === "Enter" || e.key === " ")) onNext();
        }}
        className={`absolute z-20 space-y-1 rounded-[26px] border-2 px-4 py-2.5 text-sm leading-snug shadow-lg ${onNext ? "pointer-events-auto cursor-pointer" : "pointer-events-none"}`}
        style={{ left: bl, top: bt, width: "max-content", maxWidth: bwMax, visibility: size ? "visible" : "hidden", background: paper, borderColor: ink, color: "#2a2018" }}
        data-ocid={ocid}
      >
        {name && <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-600">{name}</p>}
        {children}
        {onNext && (
          <p className="flex items-center justify-end gap-1 pt-0.5 text-[11px] font-medium text-stone-600">
            {nextLabel}
            <span className="inline-block animate-pulse text-base leading-none text-stone-800" aria-hidden="true">
              ▶
            </span>
          </p>
        )}
      </div>
      <svg className="pointer-events-none absolute inset-0 z-[21]" width={W} height={H} style={{ visibility: size ? "visible" : "hidden" }} aria-hidden="true">
        <polygon points={`${base[0]},${base[1]} ${base[2]},${base[3]} ${tipPt.x},${tipPt.y}`} fill={paper} stroke={ink} strokeWidth="2" strokeLinejoin="round" />
        <line x1={base[0]} y1={base[1]} x2={base[2]} y2={base[3]} stroke={paper} strokeWidth="4" />
      </svg>
    </>,
    host,
  );
}
