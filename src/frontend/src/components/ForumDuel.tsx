import { carried } from "../lib/quest/distractions";
import { useEffect, useMemo, useRef } from "react";
import type { BossSceneId } from "../lib/quest/boss-art";
import { LOOKS, drawPerson } from "../lib/quest/forum/art";
import { DUEL_TALK } from "../lib/quest/forum/duel-talk";
import { spendSpells } from "../lib/quest/forum/spend";
import { PERSONAS, TIER_KEYS, TIER_NAMES, ownedPlayerSpells } from "../lib/quest/forum/duel";
import type { Npc } from "../lib/quest/forum/world";
import { DuelResultArt } from "./DuelResultArt";
import { QuestBoss } from "./QuestBoss";
import { bagItems } from "../lib/quest/inventory";
import type { BossSceneButton } from "./QuestBossScene";

interface ForumDuelProps {
  npc: Npc;
  /** 0 Easy, 1 Tricky, 2 Challenging, 3 Nightmarish. */
  tier: number;
  /** The perks of the player, from which their spells come. */
  perks: string[];
  onWin: () => void;
  onLeave: () => void;
}

const serif = '"IM Fell English","Iowan Old Style",Georgia,serif';

function Portrait({ id }: { id: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    const look = LOOKS[id];
    if (!g || !look) return;
    g.clearRect(0, 0, 18, 18);
    drawPerson(g, look, 9, 17, 1, 0, 0);
  }, [id]);
  return (
    <canvas
      ref={ref}
      width={18}
      height={18}
      className="size-28 rounded-lg border border-white/20 bg-white/5"
      style={{ imageRendering: "pixelated" }}
      aria-hidden
    />
  );
}

/** A game of spell chess against one of the people, with their words around it. */
export function ForumDuel({ npc, tier, perks, onWin, onLeave }: ForumDuelProps) {
  const talk = DUEL_TALK[npc.id];
  // The spells are fixed when the game starts, so a game in progress never changes.
  const extraSpells = useMemo(() => ownedPlayerSpells(perks), []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: fixed for the whole game
  const fight = useMemo(
    () => ({
      bots: [PERSONAS[npc.id]],
      tier: TIER_KEYS[tier],
      extraSpells,
      onSpent: spendSpells,
      resultArt: (r: "won" | "lost" | "draw") => <DuelResultArt result={r} opponent={npc.id} />,
      horn: bagItems(perks).includes("horn"),
      hex: carried(perks) === "lust",
      sprite: `forum-${npc.id}`,
      scene: (id: BossSceneId, buttons: BossSceneButton[]) => {
        const line =
          id === "start" ? talk.start[tier] : id === "win" ? talk.win[tier] : id === "draw" ? talk.draw : talk.lose;
        const label = (b: BossSceneButton): BossSceneButton => {
          if (id === "start" && b.primary) return { ...b, label: "Play" };
          if (id === "win") return { ...b, label: "Collect your spells" };
          if (b.label === "Back to the level") return { ...b, label: "Walk away" };
          return b;
        };
        return (
          <div
            className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 overflow-y-auto bg-black px-4 py-6 text-white"
            data-ocid={`quest.forum.duel_scene.${id}`}
          >
            <p className="text-sm uppercase tracking-wide text-white/60">
              {npc.name} · {TIER_NAMES[tier]}
            </p>
            <Portrait id={npc.id} />
            <p className="max-w-[34rem] text-center text-xl leading-snug" style={{ fontFamily: serif }} aria-live="polite">
              {line}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {buttons.map(label).map((b) => (
                <button
                  key={b.ocid}
                  type="button"
                  onClick={b.onClick}
                  data-ocid={b.ocid}
                  className={
                    b.primary
                      ? "rounded-full bg-white px-5 py-2 text-sm font-medium text-black hover:bg-white/90"
                      : "rounded-full border border-white/40 px-5 py-2 text-sm text-white hover:bg-white/10"
                  }
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        );
      },
    }),
    [npc, tier, talk, extraSpells],
  );
  return <QuestBoss level={1} held={[]} fight={fight} onWin={onWin} onLeave={onLeave} />;
}
