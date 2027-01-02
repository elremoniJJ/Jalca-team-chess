import { useEffect, useRef, useState } from "react";

/** One scroll in the binder. */
export interface ScrollPage {
  name: string;
  /** The spell's picture (the one from the arena's spell list), or null when it has none. */
  image: string | null;
  /** A short line about what the spell does, e.g. "Skilled: summons a bishop". */
  blurb?: string;
}

/** Old paper, not one flat colour: stains and fibres over a yellow-white base, darker towards the edges. */
const NOISE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' seed='7'/><feColorMatrix values='0 0 0 0 0.45  0 0 0 0 0.32  0 0 0 0 0.15  0 0 0 0.55 0'/></filter><rect width='220' height='220' filter='url(%23n)'/></svg>\")";
const BLOTCH =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='b'><feTurbulence type='fractalNoise' baseFrequency='0.012' numOctaves='2' seed='3'/><feColorMatrix values='0 0 0 0 0.62  0 0 0 0 0.45  0 0 0 0 0.2  0 0 0 1.1 -0.35'/></filter><rect width='300' height='300' filter='url(%23b)'/></svg>\")";

export const PAPER_STYLE = {
  backgroundColor: "#efe3bd",
  backgroundImage: `${BLOTCH}, ${NOISE}, radial-gradient(ellipse at 50% 45%, rgba(255,250,225,0.95) 0%, rgba(240,225,180,0.7) 55%, rgba(170,125,60,0.55) 100%)`,
} as const;

/** A single unrolled scroll: the spell's picture on the top half, its name and a short line about it on the bottom half. */
export function Scroll({ page, burning = false, onBurned }: { page: ScrollPage; burning?: boolean; onBurned?: () => void }) {
  const done = useRef(onBurned);
  done.current = onBurned;
  useEffect(() => {
    if (!burning) return;
    const t = window.setTimeout(() => done.current?.(), 1900);
    return () => window.clearTimeout(t);
  }, [burning]);
  return (
    <div className="relative mx-auto w-full max-w-[290px]" data-ocid="quest.scroll" data-burning={burning ? "yes" : "no"}>
      {/* the rolled top end */}
      <div className="h-4 rounded-full shadow-md" style={{ background: "linear-gradient(#a97a3c,#e9cf93 45%,#7a5424)" }} />
      <div
        className="relative -mt-1 overflow-hidden px-4 pb-2 pt-3 shadow-lg"
        style={{
          ...PAPER_STYLE,
          aspectRatio: "3 / 4",
          clipPath: "polygon(1% 0,99% 0.6%,100% 30%,98.5% 62%,100% 100%,0 99.4%,1.5% 64%,0 33%)",
          animation: burning ? "scroll-burn 1.8s ease-in forwards" : undefined,
        }}
      >
        <div className="flex h-1/2 items-center justify-center rounded-sm border border-[#8a6a32]/40 bg-[#fff8dc]/35 p-1">
          {page.image ? (
            <img src={page.image} alt={page.name} className="max-h-full max-w-full object-contain" style={{ mixBlendMode: "multiply" }} />
          ) : (
            <span className="text-5xl text-[#6a4a18]/70" aria-hidden="true">
              ✦
            </span>
          )}
        </div>
        <div className="flex h-1/2 flex-col items-center justify-center gap-1 px-1 text-center">
          <p className="font-serif text-2xl font-semibold leading-tight text-[#3a2410]" style={{ textShadow: "0 1px 0 rgba(255,245,200,.6)" }}>
            {page.name}
          </p>
          {page.blurb && <p className="font-serif text-sm leading-snug text-[#4a3214]">{page.blurb}</p>}
        </div>
        {burning && (
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: "linear-gradient(0deg,#1a0a02 0%,#c2410c 12%,#fbbf24 22%,rgba(0,0,0,0) 38%)", animation: "scroll-flame 1.8s ease-in forwards" }}
          />
        )}
      </div>
      <div className="-mt-1 h-4 rounded-full shadow-md" style={{ background: "linear-gradient(#a97a3c,#e9cf93 45%,#7a5424)" }} />
      <style>{`
        @keyframes scroll-burn { 0% { filter: none; opacity: 1; } 55% { filter: sepia(1) saturate(3) brightness(.8); } 100% { filter: brightness(.2); opacity: 0; } }
        @keyframes scroll-flame { 0% { transform: translateY(100%); } 100% { transform: translateY(-25%); } }
      `}</style>
    </div>
  );
}

/**
 * The spell-binder, opened like a book: one scroll on each page, turned with the arrows (or a swipe).
 * `burning` is the index of a scroll that is going up in flames (after it has been cast).
 */
export function QuestBinder({
  pages,
  burning = null,
  onBurned,
  onClose,
  start = 0,
  title = "Spell-binder",
  footer,
}: {
  pages: ScrollPage[];
  burning?: number | null;
  onBurned?: () => void;
  onClose: () => void;
  start?: number;
  title?: string;
  footer?: (index: number) => React.ReactNode;
}) {
  const [i, setI] = useState(Math.min(start, Math.max(0, pages.length - 1)));
  const touch = useRef<number | null>(null);
  const n = pages.length;
  const go = (d: number) => setI((v) => Math.min(Math.max(0, v + d), Math.max(0, n - 1)));
  useEffect(() => {
    if (i > n - 1) setI(Math.max(0, n - 1));
  }, [n, i]);
  const page = pages[i];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3" data-ocid="quest.binder">
      <div
        className="relative w-full max-w-[420px] rounded-xl border-4 border-[#3b2412] p-3 shadow-2xl"
        style={{
          background: "linear-gradient(135deg,#6b4423,#4a2e16 55%,#5a3a1c)",
          boxShadow: "inset 0 0 0 2px #8a5a2a, inset 0 0 30px rgba(0,0,0,.55), 0 10px 30px rgba(0,0,0,.6)",
        }}
        onTouchStart={(e) => {
          touch.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touch.current === null) return;
          const d = e.changedTouches[0].clientX - touch.current;
          touch.current = null;
          if (Math.abs(d) > 40) go(d < 0 ? 1 : -1);
        }}
      >
        <div className="mb-2 flex items-center justify-between px-1 text-[#f1dcae]">
          <p className="font-serif text-lg font-semibold">{title}</p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close the binder"
            data-ocid="quest.binder.close"
            className="rounded-md border border-[#c7a26a] px-3 py-1 text-sm hover:bg-black/20"
          >
            Close
          </button>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous scroll"
            disabled={i <= 0}
            onClick={() => go(-1)}
            data-ocid="quest.binder.prev"
            className="flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-[#c7a26a] bg-black/25 text-2xl text-[#f1dcae] disabled:opacity-30"
          >
            ◀
          </button>
          <div className="min-w-0 flex-1 py-2">
            {page ? (
              <Scroll key={`${i}-${page.name}`} page={page} burning={burning === i} onBurned={onBurned} />
            ) : (
              <div className="mx-auto max-w-[290px] px-6 py-16 text-center font-serif text-[#3a2410]" style={PAPER_STYLE} data-ocid="quest.binder.empty">
                <p className="text-xl">No spells yet.</p>
              </div>
            )}
          </div>
          <button
            type="button"
            aria-label="Next scroll"
            disabled={i >= n - 1}
            onClick={() => go(1)}
            data-ocid="quest.binder.next"
            className="flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-[#c7a26a] bg-black/25 text-2xl text-[#f1dcae] disabled:opacity-30"
          >
            ▶
          </button>
        </div>
        {n > 0 && <p className="mt-1 text-center text-xs text-[#f1dcae]/80">{i + 1} of {n}</p>}
        {footer?.(i)}
      </div>
    </div>
  );
}
