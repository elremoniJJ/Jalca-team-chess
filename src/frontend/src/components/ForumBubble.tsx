import type { ReactNode } from "react";

interface ForumBubbleProps {
  /** Where the speaker is on the map, as fractions (0 to 1) of the map's width and height. */
  ax: number;
  ay: number;
  /** True when the hero stands to the left of the speaker (the bubble then opens to the right). */
  heroLeft: boolean;
  /** "note" is the amber look used for signs and buildings. */
  tone?: "talk" | "note";
  /** Out of sight (for example while a game is played) but still alive, so a talk carries on. */
  hidden?: boolean;
  children: ReactNode;
  "data-ocid"?: string;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * A speech bubble drawn over the map, next to whoever is speaking. It opens on the side away from
 * the hero when there is room, with a little tail pointing back at the speaker.
 */
export function ForumBubble({ ax, ay, heroLeft, tone = "talk", hidden = false, children, ...rest }: ForumBubbleProps) {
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
  const colours =
    tone === "note"
      ? "border-amber-200/70 bg-[#2a2210]/95 text-amber-50"
      : "border-white/70 bg-zinc-900/95 text-white";
  return (
    <div
      {...rest}
      className={`absolute z-10 ${hidden ? "hidden" : "flex"} flex-col`}
      style={{ ...side, top, width, maxWidth: "460px" }}
    >
      <span
        aria-hidden
        className={`absolute top-4 z-10 size-3 rotate-45 border-2 ${right ? "-left-[7px] border-r-0 border-t-0" : "-right-[7px] border-b-0 border-l-0"} ${
          tone === "note" ? "border-amber-200/70 bg-[#2a2210]" : "border-white/70 bg-zinc-900"
        }`}
      />
      <div className={`relative rounded-xl border-2 px-3 py-2 shadow-lg ${colours}`}>{children}</div>
    </div>
  );
}
