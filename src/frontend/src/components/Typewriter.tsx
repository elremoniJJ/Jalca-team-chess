import { Children, cloneElement, isValidElement, useEffect, useMemo, useRef, useState } from "react";
import type { ReactElement, ReactNode } from "react";

/** Letters per second of spoken talk: a relaxed speaking pace, a little quicker than speech so reading is not a chore. */
const CPS = 30;
const INTERACTIVE = new Set(["button", "a", "input", "select", "textarea", "label"]);

function reducedMotion(): boolean {
  try {
    return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/** The words that are spoken: every string outside the buttons (what the player can press is not speech). */
function collect(node: ReactNode, out: string[]) {
  if (typeof node === "string" || typeof node === "number") out.push(String(node));
  else if (Array.isArray(node)) for (const n of node) collect(n, out);
  else if (isValidElement(node)) {
    const el = node as ReactElement<{ children?: ReactNode }>;
    if (typeof el.type === "string" && !INTERACTIVE.has(el.type)) collect(el.props.children, out);
  }
}

/** When each letter appears, in seconds: steady, with a short breath at a comma and a longer one at the end of a sentence. */
function timeline(text: string): number[] {
  const times: number[] = [];
  let t = 0.25;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    times.push(t);
    t += 1 / CPS;
    const next = text[i + 1];
    if (/[.!?…]/.test(c) && (!next || next === " ")) t += 0.28;
    else if (/[,;:—]/.test(c)) t += 0.12;
  }
  return times;
}

function reveal(node: ReactNode, st: { left: number }, done: boolean): ReactNode {
  if (typeof node === "string" || typeof node === "number") {
    const s = String(node);
    if (st.left >= s.length) {
      st.left -= s.length;
      return s;
    }
    const shown = Math.max(0, st.left);
    st.left -= s.length;
    // The rest keeps its place (so the bubble does not grow as it is written) but cannot be seen yet.
    return (
      <>
        {s.slice(0, shown)}
        <span style={{ visibility: "hidden" }}>{s.slice(shown)}</span>
      </>
    );
  }
  if (Array.isArray(node)) return Children.map(node, (n) => reveal(n, st, done));
  if (isValidElement(node)) {
    const el = node as ReactElement<{ children?: ReactNode; style?: React.CSSProperties }>;
    if (typeof el.type !== "string") return node;
    if (INTERACTIVE.has(el.type)) return done ? node : cloneElement(el, { style: { ...(el.props.style ?? {}), visibility: "hidden" } });
    if (el.props.children === undefined) return node;
    return cloneElement(el, undefined, Children.map(el.props.children, (n) => reveal(n, st, done)));
  }
  return node;
}

/**
 * Speech that is written letter by letter, like it is being said. Tapping the bubble shows the rest at once
 * (`skip`). Buttons stay hidden until the speech is written. The size of the bubble never changes while it is written.
 */
export function useTypewriter(children: ReactNode, enabled = true): { content: ReactNode; done: boolean; skip: () => void } {
  const parts: string[] = [];
  collect(children, parts);
  const text = parts.join("");
  const times = useMemo(() => timeline(text), [text]);
  const instant = !enabled || text.length === 0 || reducedMotion();
  const [shown, setShown] = useState(instant ? text.length : 0);
  const skipRef = useRef(false);

  useEffect(() => {
    skipRef.current = false;
    if (instant) {
      setShown(text.length);
      return;
    }
    setShown(0);
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      if (skipRef.current) {
        setShown(times.length);
        return;
      }
      const el = (now - t0) / 1000;
      let n = 0;
      while (n < times.length && times[n] <= el) n++;
      setShown(n);
      if (n < times.length) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, times, instant]);

  const done = instant || shown >= text.length;
  const content = instant ? children : reveal(children, { left: shown }, done);
  return {
    content,
    done,
    skip: () => {
      skipRef.current = true;
      setShown(text.length);
    },
  };
}
