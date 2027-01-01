import { useEffect, useRef, useState } from "react";
import { questPerk } from "../lib/quest/forum/errands";
import { NAME, PHASMA, SCRIPT, type Who } from "../lib/quest/forum/phasma";
import type { PicBox } from "./CanyonFrame";
import { ComicBubble, ComicChoices } from "./ComicBubble";

/** Where each person stands on the town map during the talk (tiles). */
const SPOT: Record<string, { r: number; c: number }> = { cow: { r: 10, c: 14 }, spoon: { r: 10, c: 15 }, dio: { r: 10, c: 13 } };

/**
 * The talk after Phasma hears that cowlevel and Spoon are safe, played on the town map itself: he runs out of his
 * house to the plaza, the hero walks over, and the lines come as bubbles over the people.
 */
export function PhasmaCut({
  scene,
  boxAt,
  onRecord,
  onLantern,
  onDone,
  again = false,
  hint = false,
}: {
  scene: {
    hx: number;
    hy: number;
    phasmaAct: { x: number; y: number; path: unknown[] } | null;
    phasmaRun: (to: { r: number; c: number }, fromDoor?: boolean) => void;
    phasmaIdle: () => boolean;
    walkTo: (r: number, c: number) => boolean;
    path: unknown[];
  };
  boxAt: (wx: number, wy: number) => PicBox | undefined;
  onRecord: (perks: string[]) => void;
  onLantern: () => void;
  onDone: () => void;
  /** cowlevel hands out another lantern: no run to the square, just the offer. */
  again?: boolean;
  /** cowlevel and Spoon say where the last card is. */
  hint?: boolean;
}) {
  const [node, setNode] = useState<string | null>(null);
  const [, tick] = useState(0);
  const state = useRef({ started: false, leaving: false });
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  // Phasma runs out of the house to the plaza, and the hero walks over.
  useEffect(() => {
    if (hint) {
      setNode("hn1");
      return;
    }
    if (again) {
      setNode("lr1");
      return;
    }
    scene.phasmaRun({ r: 11, c: 13 });
    scene.walkTo(11, 16);
    const id = window.setInterval(() => {
      tick((v) => v + 1);
      if (state.current.leaving) {
        if (scene.phasmaIdle()) {
          state.current.leaving = false;
          scene.phasmaAct = null;
          setNode("sq19");
        }
        return;
      }
      if (!state.current.started && scene.phasmaIdle() && scene.path.length === 0) {
        state.current.started = true;
        setNode("sq1");
      }
    }, 100);
    return () => {
      window.clearInterval(id);
      scene.phasmaAct = null;
    };
    // biome-ignore lint/correctness/useExhaustiveDependencies: starts once
  }, []);

  const n = node ? SCRIPT[node] : null;

  const go = (id: string) => {
    if (id === "end2" || id === "end0") return doneRef.current();
    setNode(id);
  };
  const advance = () => {
    if (!n || !node) return;
    if (n.act === "phasmaOut") {
      // "ARGH!": he runs back to his house, angry. The talk goes on when he is gone.
      scene.phasmaRun({ r: 29, c: 8 }, false);
      state.current.leaving = true;
      setNode(null);
      return;
    }
    if (n.act === "hint") onRecord([questPerk(PHASMA, 9)]);
    if (n.act === "lantern") {
      onRecord([questPerk(PHASMA, 2)]);
      onLantern();
    }
    go(n.next ?? "end2");
  };

  // The "ARGH!" line: shown, then he runs.
  useEffect(() => {
    if (!n?.auto || !node) return;
    const id = window.setTimeout(advance, n.auto * 1000);
    return () => window.clearTimeout(id);
    // biome-ignore lint/correctness/useExhaustiveDependencies: one timer per line
  }, [node]);

  if (!n || !node) return null;
  const who: Who = n.who;
  const spot = (w: Who): PicBox | undefined => {
    if (w === "hero") return boxAt(scene.hx * 16, scene.hy * 16 + 4);
    if (w === "phasma") return scene.phasmaAct ? boxAt(scene.phasmaAct.x * 16, scene.phasmaAct.y * 16 + 7) : undefined;
    const s = SPOT[w];
    return s ? boxAt(s.c * 16 + 8, s.r * 16 + 16) : undefined;
  };
  const speaker = spot(who);
  const others = (["hero", "phasma", "cow", "spoon", "dio"] as Who[]).filter((w) => w !== who).map(spot).filter((b): b is PicBox => !!b);
  if (who === "hero" && n.choices) {
    const hb = spot("hero");
    if (!hb) return null;
    return <ComicChoices key={node} hero={hb} avoid={others} options={n.choices.map((c) => ({ label: c.label, onPick: () => go(c.to), ocid: "quest.phasma_cut.choice" }))} />;
  }
  if (!speaker) return null;
  return (
    <ComicBubble key={node} speaker={speaker} avoid={others} variant={who === "hero" ? "hero" : "npc"} name={n.text.length > 4 ? NAME[who] : undefined} onNext={n.auto ? undefined : advance} ocid="quest.phasma_cut.line">
      {n.text}
    </ComicBubble>
  );
}
