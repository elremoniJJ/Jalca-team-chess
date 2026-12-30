import { ComicSkinStyle } from "./ComicSkin";
import { Typed } from "./Typewriter";
import { createContext, useContext, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { createPortal } from "react-dom";
import { Dock, DockBubble, DockContext, useDock, usePortrait } from "./DockBubble";

/** The picture of the frame: speech bubbles are placed on it, wherever the speaker stands. */
export const HostContext = createContext<HTMLDivElement | null>(null);

/**
 * The frame for the canyon screens (and the Quest screens to come): the picture is as large as the screen allows, and
 * everything the player needs (buttons, bars, notes, talk cards) sits on top of the picture, so nobody has to scroll.
 */
interface CanyonFrameProps {
  /** Width divided by height of the picture. */
  ratio: number;
  maxW?: number;
  z?: number;
  ocid: string;
  children: ReactNode;
}

export function CanyonFrame({ ratio, maxW = 1200, z = 50, ocid, children }: CanyonFrameProps) {
  const style: CSSProperties = { zIndex: z };
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const [dock, setDock] = useState<HTMLDivElement | null>(null);
  const portrait = usePortrait();
  return (
    <div className={`fixed inset-0 flex ${portrait ? "flex-col items-center" : "items-center justify-center"} bg-black text-white`} style={style} data-ocid={ocid}>
      <div ref={setHost} className="relative shrink-0 overflow-hidden rounded-lg" style={{ width: `min(100vw, ${maxW}px, calc(100dvh * ${ratio}))` }}>
        <HostContext.Provider value={host}>
          <DockContext.Provider value={portrait ? dock : null}>{children}</DockContext.Provider>
        </HostContext.Provider>
      </div>
      {/* On a tall screen, talk and notes go here, under the picture. */}
      <Dock setEl={setDock} className="min-h-0 flex-1" />
    </div>
  );
}

/** A bar across the top of the picture. Keeps clear of the Speed run button in the top right corner. */
export function FrameTop({ children }: { children: ReactNode }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-center gap-2 bg-gradient-to-b from-black/80 to-transparent px-2 pb-4 pt-2 pr-44 text-sm">
      <div data-frame-hud="top" className="pointer-events-none flex flex-wrap items-center gap-2 [&_button]:pointer-events-auto [&_a]:pointer-events-auto [&_input]:pointer-events-auto [&_select]:pointer-events-auto [&_label]:pointer-events-auto">{children}</div>
    </div>
  );
}

/** A bar across the bottom of the picture, for the buttons. */
export function FrameBottom({ children }: { children: ReactNode }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex flex-col gap-2 bg-gradient-to-t from-black/85 via-black/50 to-transparent px-2 pb-2 pt-8">
      <div data-frame-hud="bottom" className="pointer-events-none flex flex-col gap-2 [&_button]:pointer-events-auto [&_a]:pointer-events-auto [&_input]:pointer-events-auto [&_select]:pointer-events-auto [&_label]:pointer-events-auto">{children}</div>
    </div>
  );
}

/** A card of text and choices over the picture. */
export function FrameCard({ children, tone = "gold", ocid, compact = true }: { children: ReactNode; tone?: "gold" | "red" | "pink"; ocid?: string; compact?: boolean }) {
  const dock = useDock();
  const c = tone === "red" ? "border-red-300/50 bg-red-950/75" : tone === "pink" ? "border-pink-200/50 bg-fuchsia-950/75" : compact ? "border-amber-200/40 bg-stone-950/70" : "border-amber-200/50 bg-stone-950/85";
  const size = compact ? "max-h-[38dvh] space-y-1.5 px-3 py-2 text-xs" : "max-h-[70dvh] space-y-2 px-4 py-3";
  if (dock) {
    // On a tall screen the note is a square, in the middle of the strip under the picture.
    return createPortal(
      <div className="flex w-full justify-center py-1">
        <div
          className={`pointer-events-auto aspect-square w-[min(88%,380px)] overflow-y-auto rounded-lg border space-y-2 px-4 py-3 text-sm ${c.replace(/\/\d+/g, "")} ${tone === "gold" ? "bg-stone-900" : ""}`}
          data-ocid={ocid}
        >
          {children}
        </div>
      </div>,
      dock,
    );
  }
  return (
    <div className={`pointer-events-auto overflow-y-auto rounded-lg border ${size} ${c}`} data-ocid={ocid}>
      {children}
    </div>
  );
}

export const frameBtn = "rounded-lg border border-white/50 bg-black/50 px-2.5 py-1.5 text-xs hover:bg-white/10 disabled:opacity-40";
export const frameGold = "rounded-lg border border-amber-200/70 bg-black/50 px-2.5 py-1.5 text-left text-xs hover:bg-white/10 disabled:opacity-40";

/** A rectangle on the picture, in percent of its width and height. */
export interface PicBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * A speech bubble on the picture, with its tail pointing at whoever is speaking. (ax, ay) is the speaker's head, in
 * percent of the picture. Written where a card would be, it is drawn on the picture itself.
 *
 * It never covers a character: `avoid` lists everyone standing on the picture (the speaker and the hero too), and the
 * bubble tries above, below, beside and finally the corners of the picture until it finds a place that covers none of
 * them. It also keeps off the bar at the top, where the hit points are.
 */
export function FrameBubble({
  ax,
  ay,
  speaker,
  prefer = "above",
  avoid = [],
  children,
  tone = "gold",
  ocid,
}: {
  ax: number;
  ay: number;
  /** The speaker's box, when he is drawn on the picture: the bubble opens above, below or beside it, never over it. */
  speaker?: PicBox;
  prefer?: "above" | "below";
  avoid?: PicBox[];
  children: ReactNode;
  tone?: "gold" | "red" | "pink" | "paper" | "hero";
  ocid?: string;
}) {
  const skipRef = useRef<(() => void) | null>(null);
  const host = useContext(HostContext);
  const dock = useDock();
  const ref = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!size || Math.abs(size.w - w) > 1 || Math.abs(size.h - h) > 1) setSize({ w, h });
  });
  if (dock) return <DockBubble dock={dock} variant={tone === "hero" ? "hero" : "npc"} ocid={ocid}>{children}</DockBubble>;
  if (!host) return null;
  const W = Math.max(1, host.clientWidth), H = Math.max(1, host.clientHeight);
  const bwMax = Math.min(0.92 * W, 440);
  const bw = size ? Math.min(size.w, bwMax) : bwMax;
  const bh = size ? Math.min(size.h, 0.46 * H) : 0;
  const sp = speaker ? { x: (speaker.x / 100) * W, y: (speaker.y / 100) * H, w: (speaker.w / 100) * W, h: (speaker.h / 100) * H } : null;
  const px = sp ? { x: sp.x + sp.w / 2, y: sp.y + sp.h / 2 } : { x: (ax / 100) * W, y: (ay / 100) * H };
  const topY = sp ? sp.y : px.y;
  const botY = sp ? sp.y + sp.h : px.y;
  const sideL = sp ? sp.x : px.x;
  const sideR = sp ? sp.x + sp.w : px.x;
  // The real bars on the picture (top and bottom): a bubble must never cover the buttons in them.
  const hostBox = host.getBoundingClientRect();
  const hudBox = (which: "top" | "bottom") => {
    const el = host.querySelector(`[data-frame-hud="${which}"]`);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.height < 2) return null;
    return { x: r.left - hostBox.left, y: r.top - hostBox.top, w: r.width, h: r.height };
  };
  const topBox = hudBox("top");
  const botBox = hudBox("bottom");
  const hudH = Math.max(64, 0.12 * H, topBox ? topBox.y + topBox.h + 4 : 0);
  const panelY = botBox ? botBox.y - 4 : H;
  const blocks = [{ x: 0, y: 0, w: W, h: hudH }, ...(botBox ? [{ x: 0, y: panelY, w: W, h: H - panelY }] : []), ...avoid.map((b) => ({ x: (b.x / 100) * W, y: (b.y / 100) * H, w: (b.w / 100) * W, h: (b.h / 100) * H }))];
  const clampL = (v: number) => Math.max(6, Math.min(W - bw - 6, v));
  const clampT = (v: number) => Math.max(hudH + 4, Math.min(panelY - bh - 6, v));
  const overlap = (l: number, t: number) => {
    let sum = 0;
    for (const b of blocks) {
      const ox = Math.min(l + bw, b.x + b.w) - Math.max(l, b.x);
      const oy = Math.min(t + bh, b.y + b.h) - Math.max(t, b.y);
      if (ox > 0 && oy > 0) sum += ox * oy;
    }
    return sum;
  };
  type Cand = { l: number; t: number; side: "above" | "below" | "right" | "left" | "none" };
  const cands: Cand[] = [
    { l: clampL(px.x - bw / 2), t: topY - 10 - bh, side: "above" },
    { l: clampL(px.x - bw / 2), t: botY + (sp ? 10 : 34), side: "below" },
    { l: sideR + 12, t: px.y - bh / 2, side: "right" },
    { l: sideL - 12 - bw, t: px.y - bh / 2, side: "left" },
    { l: 6, t: hudH + 4, side: "none" },
    { l: W - bw - 6, t: hudH + 4, side: "none" },
    { l: 6, t: H - bh - 6, side: "none" },
    { l: W - bw - 6, t: H - bh - 6, side: "none" },
  ].map((c) => ({ ...c, l: clampL(c.l), t: clampT(c.t) }) as Cand);
  if (prefer === "below") [cands[0], cands[1]] = [cands[1], cands[0]];
  let best = cands[0];
  let bestScore = Infinity;
  for (const c of cands) {
    const sc = overlap(c.l, c.t);
    if (sc < bestScore) {
      bestScore = sc;
      best = c;
      if (sc === 0) break;
    }
  }
  const ink = "#241a12";
  const [paperTop, paperBot, tailFill] = {
    gold: ["#ffffff", "#fff0cf", "#fff6e2"],
    paper: ["#ffffff", "#fff0cf", "#fff6e2"],
    red: ["#fff4f2", "#ffd2cc", "#ffe3df"],
    pink: ["#fff4fa", "#ffd0ea", "#ffe2f1"],
    hero: ["#ffffff", "#cfe6ff", "#e4f0ff"],
  }[tone];
  const tx = Math.max(12, Math.min(bw - 12, px.x - best.l));
  const ty = Math.max(12, Math.min(bh - 12, px.y - best.t));
  const tailPos: CSSProperties | null =
    best.side === "above" ? { left: tx, bottom: -6 } : best.side === "below" ? { left: tx, top: -6 } : best.side === "right" ? { left: -6, top: ty } : best.side === "left" ? { right: -6, top: ty } : null;
  const tailEdges: CSSProperties =
    best.side === "above" ? { borderTop: 0, borderLeft: 0 } : best.side === "below" ? { borderRight: 0, borderBottom: 0 } : best.side === "right" ? { borderTop: 0, borderRight: 0 } : { borderBottom: 0, borderLeft: 0 };
  return createPortal(
    <div
      ref={ref}
      className="comic-skin pointer-events-auto absolute z-20 max-h-[46%] space-y-1.5 px-4 py-2.5 text-sm leading-snug"
      style={{
        left: best.l,
        top: best.t,
        width: "max-content",
        maxWidth: bwMax,
        visibility: size ? "visible" : "hidden",
        background: `linear-gradient(${paperTop}, ${paperBot})`,
        border: `3px solid ${ink}`,
        borderRadius: 22,
        boxShadow: "3px 4px 0 rgba(0,0,0,0.35)",
        overflow: "visible",
      }}
      data-ocid={ocid}
      onClick={() => {
        skipRef.current?.();
      }}
    >
      <ComicSkinStyle />
      <Typed skipRef={skipRef} className="space-y-1.5">{children}</Typed>
      {tailPos && (
        <span
          aria-hidden="true"
          className="absolute h-3.5 w-3.5 -translate-x-1/2 rotate-45"
          style={{ ...tailPos, background: tailFill, border: `3px solid ${ink}`, ...tailEdges }}
        />
      )}
    </div>,
    host,
  );
}

/** Where someone stands on the picture, as a box a bubble must keep off: feet at (cx, feet), in percent. */
export function personBox(cx: number, feet: number, widthPx: number, heightPx: number, viewW: number, viewH: number): PicBox {
  const w = ((widthPx + 6) / viewW) * 100;
  const h = ((heightPx + 6) / viewH) * 100;
  return { x: cx - w / 2, y: feet - h, w, h };
}
