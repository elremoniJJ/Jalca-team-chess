import { createContext, useContext, useRef, type ReactNode } from "react";
import { HostContext } from "./CanyonFrame";
import type { PicBox } from "./CanyonFrame";
import { ComicBubble } from "./ComicBubble";
import { ComicSkinStyle } from "./ComicSkin";
import { Typed } from "./Typewriter";
import { DockBubble, useDock } from "./DockBubble";

/** Lets a talk put what the player can say into the hero's own bubble (an element to draw into, and a way to show it). */
export const PlayerSayContext = createContext<{ el: HTMLElement | null; setActive: (on: boolean) => void } | null>(null);

interface ForumBubbleProps {
  /** Where the speaker is on the map, as fractions (0 to 1) of the map's width and height. */
  ax: number;
  ay: number;
  /** True when the hero stands to the left of the speaker (the bubble then opens to the right). */
  heroLeft: boolean;
  /** "note" is the amber look used for signs and buildings. */
  tone?: "talk" | "note" | "hero";
  /** Out of sight (for example while a game is played) but still alive, so a talk carries on. */
  hidden?: boolean;
  /** The speaker's box on the map (percent). With it, the bubble is the same comic bubble as everywhere else. */
  speaker?: PicBox;
  /** Others standing on the map, which the bubble keeps off. */
  avoid?: PicBox[];
  children: ReactNode;
  "data-ocid"?: string;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * A speech bubble drawn over the map, next to whoever is speaking. It opens on the side away from
 * the hero when there is room, with a little tail pointing back at the speaker.
 */
export function ForumBubble({ ax, ay, heroLeft, tone = "talk", hidden = false, speaker, avoid, children, ...rest }: ForumBubbleProps) {
  const host = useContext(HostContext);
  const skipRef = useRef<(() => void) | null>(null);
  const dock = useDock();
  if (dock) {
    return (
      <DockBubble dock={dock} variant={tone === "hero" ? "hero" : "npc"} info={tone === "note"} hidden={hidden} ocid={rest["data-ocid"]}>
        {children}
      </DockBubble>
    );
  }
  if (speaker && host) {
    return (
      <ComicBubble speaker={speaker} avoid={avoid} variant={tone === "hero" ? "hero" : "npc"} interactive maxW={420} hidden={hidden} ocid={rest["data-ocid"]}>
        {children}
      </ComicBubble>
    );
  }
  const x = clamp(ax, 0.04, 0.96);
  const y = clamp(ay, 0.04, 0.96);
  const gap = 0.06; // fraction of the map's width between the speaker and the bubble
  const roomRight = 1 - x - gap - 0.02;
  const roomLeft = x - gap - 0.02;
  // Open away from the hero when there is room (about a third of the map), else on the roomier side.
  let right = heroLeft;
  if (right && roomRight < 0.33) right = roomLeft > roomRight;
  else if (!right && roomLeft < 0.33) right = !(roomRight < roomLeft);
  const room = Math.max(0.2, right ? roomRight : roomLeft);
  const top = `max(8px, calc(${(y * 100).toFixed(1)}% - 28px))`;
  const side: React.CSSProperties = right ? { left: `${((x + gap) * 100).toFixed(1)}%` } : { right: `${((1 - x + gap) * 100).toFixed(1)}%` };
  const width = `${(Math.min(room, 0.62) * 100).toFixed(1)}%`;
  const ink = "#241a12";
  const paper = tone === "hero" ? "linear-gradient(#ffffff, #cfe6ff)" : tone === "note" ? "linear-gradient(#fffaf0, #f3e2b8)" : "linear-gradient(#ffffff, #fff0cf)";
  const tailPaper = tone === "hero" ? "#e4f0ff" : tone === "note" ? "#f6e9c8" : "#fff6e2";
  return (
    <div
      {...rest}
      className={`absolute z-10 ${hidden ? "hidden" : "flex"} flex-col`}
      style={{ ...side, top, width, maxWidth: "460px" }}
    >
      <ComicSkinStyle />
      <span
        aria-hidden
        className="absolute top-4 z-10 size-3.5 rotate-45"
        style={{
          background: tailPaper,
          border: `3px solid ${ink}`,
          ...(right ? { left: -9, borderRight: 0, borderTop: 0 } : { right: -9, borderBottom: 0, borderLeft: 0 }),
        }}
      />
      <div
        className="comic-skin relative px-4 py-3"
        style={{ background: paper, border: `3px solid ${ink}`, borderRadius: 24, boxShadow: "3px 4px 0 rgba(0,0,0,0.35)" }}
        onClick={() => skipRef.current?.()}
      >
        <Typed skipRef={skipRef}>{children}</Typed>
      </div>
    </div>
  );
}
