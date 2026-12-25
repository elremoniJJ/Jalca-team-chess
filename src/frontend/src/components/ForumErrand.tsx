import { useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PlayerSayContext } from "./ForumBubble";
import { type Errand } from "../lib/quest/forum/errands";

interface ForumErrandProps {
  errand: Errand;
  /** The furthest step the player has reached. */
  step: number;
  /** The perks the player owns (some talks begin differently for what they have). */
  owned: string[];
  onStep: (n: number) => void;
  /** A node gave the player an item. */
  onItem: (item: string) => void;
  /** The talk leads to a game of chess for a gift. */
  onPlay: () => void;
  /** What is in the player's bag. */
  bag: string[];
  /** A node puts things in the bag, takes things back, or hands over the missing climbing kit. */
  onGive: (items: string[]) => void;
  onTake: (items: string[]) => void;
  onKit: () => void;
  /** A node mended the player's dual-cycle. */
  onMend?: () => void;
}

/** What the player can say: a filled, speech-like button, unlike the plain outlined actions below the talk. */
const btnGold = "rounded-2xl border-2 border-amber-300 bg-amber-200 px-3 py-2 text-left text-sm font-semibold text-stone-900 shadow-md hover:bg-amber-100";
const note = "rounded-lg border border-amber-200/50 bg-amber-100/10 px-3 py-2 text-sm text-amber-100";

/** A short talk of nodes: what the person says, and what the player can answer. */
export function ForumErrand({ errand, step, owned, onStep, onItem, onPlay, bag, onGive, onTake, onKit, onMend }: ForumErrandProps) {
  const handled = useRef<Set<string>>(new Set());
  const [id, setId] = useState(errand.entry?.(owned, step, bag) ?? (step >= 1 ? errand.remind : errand.start));
  const [said, setSaid] = useState<string | null>(null);
  const node = errand.nodes[id];

  useEffect(() => {
    if (!node || handled.current.has(id)) return;
    handled.current.add(id);
    if (node.step && node.step > step) onStep(node.step);
    if (node.takes) onTake(node.takes);
    if (node.item && !owned.includes(`fi-${node.item}`)) onItem(node.item);
    if (node.gives && !(node.step && node.step <= step)) onGive(node.gives);
    if (node.kit) onKit();
    if (node.mend) onMend?.();
    // biome-ignore lint/correctness/useExhaustiveDependencies: record a step or an item once, when its node is reached
  }, [id]);

  const say = useContext(PlayerSayContext);
  const useBubble = !!say?.el && !!node && node.choices.length > 0;
  const setActive = say?.setActive;
  useEffect(() => {
    if (!setActive) return;
    setActive(useBubble);
    return () => setActive(false);
  }, [useBubble, setActive]);

  if (!node) return null;
  const choices = node.choices.map((c) => (
    <button
      key={c.label}
      type="button"
      onClick={() => {
        setSaid(c.label);
        if (c.to === "@play") onPlay();
        else setId(c.to);
      }}
      data-ocid="quest.forum.errand_choice"
      className={useBubble ? "comic-choice" : btnGold}
    >
      {useBubble ? "" : <span aria-hidden="true">💬 </span>}
      {c.label}
    </button>
  ));
  return (
    <div className="space-y-2" data-ocid="quest.forum.errand_talk">
      {said && <p className="text-xs italic text-white/60">You: {said}</p>}
      <p className="text-sm leading-relaxed">{node.say}</p>
      {node.gift && <p className={note}>{node.gift}</p>}
      {useBubble && say?.el ? createPortal(<>{choices}</>, say.el) : <div className="grid gap-2">{choices}</div>}
    </div>
  );
}
