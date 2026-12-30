import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { ComicSkinStyle } from "./ComicSkin";
import { Typed } from "./Typewriter";

/** The strip under the picture where talk and notes go on a tall (portrait) screen, or null when there is none. */
export const DockContext = createContext<HTMLElement | null>(null);

/** True on a tall, narrow screen (a phone held upright): talk then goes in a strip under the picture. */
export function usePortrait(): boolean {
  const q = "(orientation: portrait) and (max-width: 820px)";
  const get = () => {
    try {
      return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(q).matches;
    } catch {
      return false;
    }
  };
  const [on, setOn] = useState(get);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const m = window.matchMedia(q);
    const f = () => setOn(m.matches);
    f();
    m.addEventListener?.("change", f);
    return () => m.removeEventListener?.("change", f);
  }, []);
  return on;
}

/** The dock to use right now: the strip, only when the screen is tall and the screen has one. */
export function useDock(): HTMLElement | null {
  const dock = useContext(DockContext);
  const portrait = usePortrait();
  return portrait ? dock : null;
}

const INK = "#241a12";
const FONT = '"Comic Neue", "Comic Sans MS", "Chalkboard SE", "Marker Felt", "Trebuchet MS", sans-serif';

/**
 * Talk on a tall screen, like a chat: the player's words in a bubble on the left, everybody else's on the right.
 * With `info` it is a note instead: a square, in the middle.
 */
export function DockBubble({
  dock,
  variant = "npc",
  info = false,
  name,
  hidden = false,
  onNext,
  nextLabel = "Next",
  children,
  ocid,
}: {
  dock: HTMLElement;
  variant?: "npc" | "hero";
  info?: boolean;
  name?: string;
  hidden?: boolean;
  onNext?: () => void;
  nextLabel?: string;
  children: ReactNode;
  ocid?: string;
}) {
  const wrap = useRef<HTMLDivElement | null>(null);
  const skipRef = useRef<(() => void) | null>(null);
  const [done, setDone] = useState(true);
  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => el.scrollIntoView({ block: "nearest" }));
    ro.observe(el);
    el.scrollIntoView({ block: "nearest" });
    return () => ro.disconnect();
  }, []);
  const hero = variant === "hero";
  const tap = () => {
    if (!done) skipRef.current?.();
    else onNext?.();
  };
  const box: React.CSSProperties = info
    ? { width: "min(86%, 360px)", aspectRatio: "1 / 1", overflowY: "auto", borderRadius: 16, background: "linear-gradient(#fffaf0, #f3e2b8)", padding: "12px 14px" }
    : {
        maxWidth: "86%",
        width: "max-content",
        borderRadius: 18,
        borderBottomLeftRadius: hero ? 4 : 18,
        borderBottomRightRadius: hero ? 18 : 4,
        background: hero ? "linear-gradient(#ffffff, #cfe6ff)" : "linear-gradient(#ffffff, #fff0cf)",
        padding: "7px 13px 8px",
      };
  return createPortal(
    <div
      ref={wrap}
      className="w-full"
      style={{ display: hidden ? "none" : "flex", justifyContent: info ? "center" : hero ? "flex-start" : "flex-end", margin: "4px 0" }}
      data-ocid={ocid}
    >
      <ComicSkinStyle />
      <div
        role={onNext ? "button" : undefined}
        tabIndex={onNext ? 0 : undefined}
        onClick={tap}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") tap();
        }}
        className="comic-skin comic-compact"
        style={{ ...box, border: `2.5px solid ${INK}`, boxShadow: "2px 3px 0 rgba(0,0,0,0.35)", color: INK, fontFamily: FONT, fontSize: 14, lineHeight: 1.25, fontWeight: 600, cursor: onNext || !done ? "pointer" : undefined }}
      >
        {name && <p style={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase", color: hero ? "#1d4f8a" : "#8a4b14", marginBottom: 2 }}>{name}</p>}
        <Typed skipRef={skipRef} onDone={setDone}>{children}</Typed>
        {onNext && (
          <p style={{ visibility: done ? "visible" : "hidden", textAlign: "right", marginTop: 3, fontSize: 11, color: "#6b4a2a" }}>
            {nextLabel} ▶
          </p>
        )}
      </div>
    </div>,
    dock,
  );
}

/** The strip itself: put it under the picture (it is empty, and takes no room, unless something is said). */
export function Dock({ setEl, className = "" }: { setEl: (el: HTMLDivElement | null) => void; className?: string }) {
  const portrait = usePortrait();
  return (
    <div
      ref={setEl}
      className={`${portrait ? "block" : "hidden"} w-full overflow-y-auto bg-stone-950 px-2 py-2 ${className}`}
      data-ocid="quest.dock"
    />
  );
}
