import { useContext, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { HostContext, type PicBox } from "./CanyonFrame";
import { ComicSkinStyle } from "./ComicSkin";
import { Typed } from "./Typewriter";
import { DockBubble, useDock } from "./DockBubble";


/**
 * Every bubble on a picture knows where the others are: a bubble keeps off the bubbles that were put up before it (so the
 * player's choices never sit on top of what the speaker is saying), on every screen size.
 */
interface Placed {
  order: number;
  rect: { x: number; y: number; w: number; h: number };
  poke: () => void;
  /** The earlier bubbles this one has to sit on (there is no room): they are hidden while it is up. */
  covers: number[];
}
const placed = new Map<HTMLElement, Map<number, Placed>>();
let nextOrder = 1;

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
  variant = "npc",
  interactive = false,
  maxW,
  hidden = false,
  info = false,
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
  /** "hero" is the player's own bubble: a cool blue, so it is plain who is who. */
  variant?: "npc" | "hero";
  /** The children are buttons: the bubble takes taps. */
  interactive?: boolean;
  /** The widest the bubble may grow, in pixels (default: under half the picture). */
  maxW?: number;
  /** Out of sight but still alive (a talk carries on while a game is played). */
  hidden?: boolean;
  /** A note (a sign, a building): on a tall screen it is a square in the middle instead of a chat bubble. */
  info?: boolean;
  children: ReactNode;
  ocid?: string;
}) {
  const host = useContext(HostContext);
  const dock = useDock();
  const ref = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const order = useRef(0);
  if (order.current === 0) order.current = nextOrder++;
  const [, force] = useState(0);
  useLayoutEffect(() => {
    // Leave the picture's list when this bubble goes away, and tell the bubbles after it to find a new place.
    if (!host) return;
    const mine = order.current;
    return () => {
      const m = placed.get(host);
      if (!m) return;
      m.delete(mine);
      for (const o of m.values()) if (o.order > mine) o.poke();
      if (m.size === 0) placed.delete(host);
    };
  }, [host]);
  // Spoken speech is written out letter by letter; the player's own choices (buttons) are not.
  const skipRef = useRef<(() => void) | null>(null);
  const [typedDone, setTypedDone] = useState(true);
  const typed = { done: typedDone, skip: () => skipRef.current?.() };
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if (!size || Math.abs(size.w - w) > 1 || Math.abs(size.h - h) > 1) setSize({ w, h });
  });
  if (dock) return <DockBubble dock={dock} variant={variant} info={info} name={name} hidden={hidden} onNext={onNext} nextLabel={nextLabel} ocid={ocid}>{children}</DockBubble>;
  if (!host) return null;
  const W = Math.max(1, host.clientWidth);
  const H = Math.max(1, host.clientHeight);
  const px = (b: PicBox) => ({ x: (b.x / 100) * W, y: (b.y / 100) * H, w: (b.w / 100) * W, h: (b.h / 100) * H });
  const sp = px(speaker);
  const tip: { x: number; y: number } = { x: sp.x + sp.w / 2, y: sp.y + sp.h * 0.34 };
  const bwMax = maxW ? Math.min(maxW, 0.8 * W) : Math.min(0.46 * W, 300);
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
  let coveredByLater = false;
  for (const o of placed.get(host)?.values() ?? []) if (o.order > order.current && o.covers.includes(order.current)) coveredByLater = true;
  const isHidden = hidden || coveredByLater;
  const earlierOrders: { order: number; rect: { x: number; y: number; w: number; h: number } }[] = [];
  const earlier: { x: number; y: number; w: number; h: number }[] = [];
  for (const o of placed.get(host)?.values() ?? [])
    if (o.order < order.current) {
      earlier.push(o.rect);
      earlierOrders.push({ order: o.order, rect: o.rect });
    }
  // The bubbles put up before this one weigh much more than a character: covering them makes the speech unreadable.
  const blocks = [sp, ...avoid.map(px), ...earlier, ...earlier, ...earlier];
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
  // On a wide (landscape) picture the tail does not cover the speaker's face: it points at the side of the head,
  // on the side the bubble is on.
  if (W > H && bt < sp.y + sp.h - 4) {
    const spc = sp.x + sp.w / 2;
    const dirx = bl + bw / 2 >= spc ? 1 : -1;
    tip.x = spc + dirx * (sp.w / 2 + 1);
  }
  {
    // Tell the picture where this bubble is, and wake the later ones when it has moved.
    let m = placed.get(host);
    if (!m) {
      m = new Map();
      placed.set(host, m);
    }
    const old = m.get(order.current);
    // Where there is no room at all (a small picture), the bubble sits over the earlier ones and they step aside.
    const covers = earlierOrders
      .filter((e) => {
        const ox = Math.min(bl + bw, e.rect.x + e.rect.w) - Math.max(bl, e.rect.x);
        const oy = Math.min(bt + bh, e.rect.y + e.rect.h) - Math.max(bt, e.rect.y);
        return ox > 0 && oy > 0 && ox * oy > 0.08 * Math.min(bw * bh, e.rect.w * e.rect.h);
      })
      .map((e) => e.order);
    const coversChanged = !old || old.covers.join() !== covers.join();
    const moved = coversChanged || Math.abs(old.rect.x - bl) > 1 || Math.abs(old.rect.y - bt) > 1 || Math.abs(old.rect.w - bw) > 1 || Math.abs(old.rect.h - bh) > 1;
    m.set(order.current, { order: order.current, rect: { x: bl, y: bt, w: bw, h: bh }, poke: () => force((n) => n + 1), covers });
    if (moved) {
      const mine = order.current;
      const later = [...m.values()].filter((o) => o.order !== mine);
      if (later.length) queueMicrotask(() => later.forEach((o) => o.poke()));
    }
  }
  // A bubble below the speaker points at the lower body (not through the head); otherwise at the head.
  if (bt > sp.y + sp.h - 4) tip.y = sp.y + sp.h * 0.75;
  // One outline for bubble and tail together: a big rounded shape with a soft, curved tail, like in a comic.
  const r = Math.max(14, Math.min(bh / 2, 30));
  const R = { l: bl, t: bt, w: bw, h: bh };
  const clampX = (v: number) => Math.max(R.l + r + 12, Math.min(R.l + R.w - r - 12, v));
  const clampY = (v: number) => Math.max(R.t + r + 12, Math.min(R.t + R.h - r - 12, v));
  type Side = "top" | "right" | "bottom" | "left";
  const side: Side = tip.y > R.t + R.h ? "bottom" : tip.y < R.t ? "top" : tip.x > R.l + R.w ? "right" : "left";
  const half = 11;
  const f = (n: number) => n.toFixed(1);
  const tail = (p1: [number, number], p2: [number, number], bend: [number, number]) => {
    const c1 = [(p1[0] + tip.x) / 2 + bend[0], (p1[1] + tip.y) / 2 + bend[1]];
    const c2 = [(p2[0] + tip.x) / 2 + bend[0], (p2[1] + tip.y) / 2 + bend[1]];
    return `L${f(p1[0])},${f(p1[1])} Q${f(c1[0])},${f(c1[1])} ${f(tip.x)},${f(tip.y)} Q${f(c2[0])},${f(c2[1])} ${f(p2[0])},${f(p2[1])} `;
  };
  const ex = clampX(tip.x);
  const ey = clampY(tip.y);
  const L = R.l, T = R.t, Rr = R.l + R.w, B = R.t + R.h;
  const path =
    `M${f(L + r)},${f(T)} ` +
    (side === "top" ? tail([ex - half, T], [ex + half, T], [6, 0]) : "") +
    `L${f(Rr - r)},${f(T)} Q${f(Rr)},${f(T)} ${f(Rr)},${f(T + r)} ` +
    (side === "right" ? tail([Rr, ey - half], [Rr, ey + half], [0, 6]) : "") +
    `L${f(Rr)},${f(B - r)} Q${f(Rr)},${f(B)} ${f(Rr - r)},${f(B)} ` +
    (side === "bottom" ? tail([ex + half, B], [ex - half, B], [-6, 0]) : "") +
    `L${f(L + r)},${f(B)} Q${f(L)},${f(B)} ${f(L)},${f(B - r)} ` +
    (side === "left" ? tail([L, ey + half], [L, ey - half], [0, -6]) : "") +
    `L${f(L)},${f(T + r)} Q${f(L)},${f(T)} ${f(L + r)},${f(T)} Z`;
  const ink = "#241a12";
  const font = '"Comic Neue", "Comic Sans MS", "Chalkboard SE", "Marker Felt", "Trebuchet MS", sans-serif';
  return createPortal(
    <>
      <ComicSkinStyle />
      <svg className="pointer-events-none absolute inset-0 z-20" width={W} height={H} style={{ visibility: size && !isHidden ? "visible" : "hidden" }} aria-hidden="true">
        <defs>
          <linearGradient id={`comic-paper-${variant}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor={variant === "hero" ? "#cfe6ff" : "#fff0cf"} />
          </linearGradient>
        </defs>
        <path d={path} transform="translate(3 4)" fill="rgba(0,0,0,0.32)" />
        <path d={path} fill={`url(#comic-paper-${variant})`} stroke={ink} strokeWidth="3" strokeLinejoin="round" />
      </svg>
      <div
        ref={ref}
        role={onNext ? "button" : undefined}
        tabIndex={onNext ? 0 : undefined}
        onClick={() => {
          // The first tap finishes the sentence; the next one goes on.
          if (!typed.done) typed.skip();
          else onNext?.();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            if (!typed.done) typed.skip();
            else onNext?.();
          }
        }}
        className={`comic-skin ${W < 560 ? "comic-compact" : ""} absolute z-[21] ${(onNext || interactive || !typed.done) && !isHidden ? "pointer-events-auto" : "pointer-events-none"} ${onNext || !typed.done ? "cursor-pointer" : ""}`}
        style={{
          left: bl,
          top: bt,
          width: "max-content",
          maxWidth: bwMax,
          padding: W < 560 ? "6px 16px 7px" : "10px 22px 11px",
          visibility: size && !isHidden ? "visible" : "hidden",
          color: ink,
          fontFamily: font,
          fontSize: W < 560 ? 13 : 15,
          lineHeight: 1.25,
          fontWeight: 600,
        }}
        data-ocid={ocid}
      >
        {name && (
          <p style={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase", color: variant === "hero" ? "#1d4f8a" : "#8a4b14", marginBottom: 2 }}>{name}</p>
        )}
        <Typed skipRef={skipRef} onDone={setTypedDone}>{children}</Typed>
        {onNext && (
          <p style={{ visibility: typed.done ? "visible" : "hidden", display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 6, marginTop: 3, fontSize: 11, color: "#6b4a2a" }}>
            {nextLabel}
            <span
              className="animate-pulse"
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 20, height: 20, borderRadius: 10, background: ink, color: "#fff0cf", fontSize: 10, paddingLeft: 2 }}
              aria-hidden="true"
            >
              ▶
            </span>
          </p>
        )}
      </div>
    </>,
    host,
  );
}


/**
 * What the player can say, as comic bubbles of his own with a tail to the hero: big, tappable choices placed on the
 * picture next to the hero, not small buttons at the bottom.
 */
export function ComicChoices({
  hero,
  avoid = [],
  options,
  extra,
  name = "You",
  ocid,
}: {
  hero: PicBox;
  avoid?: PicBox[];
  options: { label: string; onPick: () => void; ocid?: string }[];
  /** More to show under the buttons (a field to type into, say). */
  extra?: ReactNode;
  name?: string;
  ocid?: string;
}) {
  return (
    <ComicBubble speaker={hero} avoid={avoid} name={name} variant="hero" interactive ocid={ocid} maxW={options.length >= 5 ? 460 : undefined}>
      <div className={options.length >= 5 ? "comic-choices-grid" : undefined}>
        {options.map((o) => (
          <button key={o.label} type="button" className="comic-choice" onClick={o.onPick} data-ocid={o.ocid}>
            {o.label}
          </button>
        ))}
      </div>
      {extra}
    </ComicBubble>
  );
}
