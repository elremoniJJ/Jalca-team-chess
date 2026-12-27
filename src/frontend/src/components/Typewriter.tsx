import { useEffect, useRef } from "react";
import type { MutableRefObject, ReactNode } from "react";

/** Letters per second: a relaxed speaking pace, a little quicker than speech so reading is not a chore. */
const CPS = 30;
const SKIP = "button,a,input,select,textarea,label,[data-notype]";

function reducedMotion(): boolean {
  try {
    return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/** When each letter appears, in seconds: steady, with a short breath at a comma and a longer one at the end of a sentence. */
function timeline(text: string, cps = CPS): number[] {
  const times: number[] = [];
  let t = 0.2;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    times.push(t);
    t += 1 / cps;
    const next = text[i + 1];
    if (/[.!?…]/.test(c) && (!next || next === " ")) t += 0.28;
    else if (/[,;:—]/.test(c)) t += 0.12;
  }
  return times;
}

interface Ch {
  top: number;
  bottom: number;
  right: number;
}

/** The spoken text under `root`: every text node that is not inside a button, link or field (what can be pressed is not speech). */
function spoken(root: HTMLElement): Text[] {
  const out: Text[] = [];
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const p = n.parentElement;
    if (!p || p.closest(SKIP)) continue;
    if ((n.nodeValue ?? "").trim() === "") continue;
    out.push(n as Text);
  }
  return out;
}

/**
 * Wraps a piece of talk so its spoken words are written out letter by letter, whatever the talk is made of (the
 * words are found in the page itself). Tap once to show the rest. Buttons stay out of sight until it is written.
 * `onDone(false)` is called when a new line starts, `onDone(true)` when it is all there.
 */
export function Typed({
  children,
  onDone,
  skipRef,
  className,
  cps,
}: {
  children: ReactNode;
  /** Letters per second (slower for a character who speaks slowly). */
  cps?: number;
  onDone?: (done: boolean) => void;
  skipRef?: MutableRefObject<(() => void) | null>;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const cb = useRef(onDone);
  cb.current = onDone;
  const cpsRef = useRef(cps);
  cpsRef.current = cps;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    let sig: string | null = null;
    let done = true;
    let skipped = false;
    let wasVisible = false;

    const finish = () => {
      cancelAnimationFrame(raf);
      el.style.clipPath = "";
      el.style.pointerEvents = "";
      if (!done) {
        done = true;
        cb.current?.(true);
      }
    };
    if (skipRef) skipRef.current = () => (skipped = true);

    const start = () => {
      cancelAnimationFrame(raf);
      const nodes = spoken(el);
      const text = nodes.map((n) => n.nodeValue ?? "").join("");
      const box = el.getBoundingClientRect();
      const visible = box.width > 0 && box.height > 0;
      if (text === sig && visible === wasVisible && done) return;
      if (text === sig && !visible) return;
      sig = text;
      wasVisible = visible;
      skipped = false;
      if (!text.trim() || !visible || reducedMotion()) {
        finish();
        return;
      }
      // Where every letter sits on the page.
      const chars: Ch[] = [];
      const range = document.createRange();
      let prev: Ch = { top: 0, bottom: box.height, right: 0 };
      for (const n of nodes) {
        const s = n.nodeValue ?? "";
        for (let i = 0; i < s.length; i++) {
          range.setStart(n, i);
          range.setEnd(n, i + 1);
          const r = range.getClientRects()[0];
          if (r && r.width > 0) prev = { top: r.top - box.top, bottom: r.bottom - box.top, right: r.right - box.left };
          chars.push(prev);
        }
      }
      const times = timeline(text, cpsRef.current);
      if (done) cb.current?.(false);
      done = false;
      el.style.pointerEvents = "none";
      const t0 = performance.now();
      const W = box.width;
      const tick = (now: number) => {
        if (skipped) return finish();
        const t = (now - t0) / 1000;
        let n = 0;
        while (n < chars.length && times[n] <= t) n++;
        if (n >= chars.length) return finish();
        if (n === 0) {
          el.style.clipPath = "polygon(0 0, 0 0, 0 0)";
        } else {
          const c = chars[n - 1];
          const f = (v: number) => v.toFixed(1);
          el.style.clipPath = `polygon(0 0, ${f(W + 40)}px 0, ${f(W + 40)}px ${f(c.top)}px, ${f(c.right)}px ${f(c.top)}px, ${f(c.right)}px ${f(c.bottom + 1)}px, 0 ${f(c.bottom + 1)}px)`;
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    start();
    const mo = new MutationObserver(start);
    mo.observe(el, { childList: true, characterData: true, subtree: true });
    // A talk that was out of sight starts writing when it is shown.
    const ro = new ResizeObserver(() => {
      const v = el.getBoundingClientRect().width > 0;
      if (v !== wasVisible) start();
    });
    ro.observe(el);
    return () => {
      mo.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
      if (skipRef) skipRef.current = null;
    };
  }, [skipRef]);

  return (
    <div
      ref={ref}
      className={className}
    >
      {children}
    </div>
  );
}
