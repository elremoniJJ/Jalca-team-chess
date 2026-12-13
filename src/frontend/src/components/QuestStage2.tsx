import { useMemo, useState } from "react";
import { RAT_KING } from "../lib/quest/boss/jalca";
import { type PlayerSpell, rollHiddenSpell } from "../lib/quest/boss/player-spells";
import { levelsBeaten, recordQuestProgress } from "../lib/quest/account-progress";
import type { BossSceneId } from "../lib/quest/boss-art";
import { QuestBoss } from "./QuestBoss";
import type { BossSceneButton } from "./QuestBossScene";
import { QuestRatFight } from "./QuestRatFight";
import { QuestRatKingScene } from "./QuestRatKingScene";

/** Stage 2, "The Chase": the twelve levels in order. Built one at a time. */
interface StepDef {
  id: string;
  title: string;
  built: boolean;
}

export const STAGE2_STEPS: StepDef[] = [
  { id: "1.1", title: "The sewer: rat fight", built: true },
  { id: "1.2", title: "The Rat King", built: true },
  { id: "2.1", title: "The outfall: motorbike chase", built: false },
  { id: "2.2", title: "The slime", built: false },
  { id: "3.1", title: "The road", built: false },
  { id: "3.2", title: "The traffic officer", built: false },
  { id: "4.1", title: "The hot-air balloon", built: false },
  { id: "4.2", title: "The crab-man", built: false },
  { id: "4.3", title: "Tricky Jalca Unchained", built: false },
  { id: "5.1", title: "Story time and the poems", built: false },
  { id: "5.2", title: "Khru Kai Kaew", built: false },
  { id: "6.1", title: "The trance: seven forks", built: false },
  { id: "6.2", title: "Two Juggernaut Jalcas", built: false },
];

interface QuestStage2Props {
  signedIn: boolean;
  onExit: () => void;
}

function Select({
  beaten,
  onPick,
  onBack,
}: {
  beaten: number;
  onPick: (i: number) => void;
  onBack: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center gap-4 overflow-y-auto bg-black px-6 py-8 text-white"
      data-ocid="quest.stage2.select"
    >
      <h2 className="text-lg font-semibold">The Chase</h2>
      <div className="flex w-full max-w-xs flex-col gap-2">
        {STAGE2_STEPS.map((step, i) => {
          const playable = i <= beaten && step.built;
          const done = i < beaten;
          return (
            <button
              key={step.id}
              type="button"
              disabled={!playable}
              onClick={() => onPick(i)}
              data-ocid={`quest.stage2.step.${step.id}`}
              className={
                playable
                  ? "flex items-center justify-between rounded-lg border border-white/70 bg-white/10 px-4 py-2 text-left hover:bg-white/20"
                  : "flex cursor-not-allowed items-center justify-between rounded-lg border border-white/20 bg-white/5 px-4 py-2 text-left text-white/35"
              }
            >
              <span>
                {step.id} {step.title}
                {!step.built && <span className="block text-xs opacity-70">Coming soon</span>}
              </span>
              <span aria-hidden="true">{done ? "✓" : playable ? "▶" : "\u{1F512}"}</span>
            </button>
          );
        })}
      </div>
      <button type="button" onClick={onBack} className="text-sm text-white/50 underline hover:text-white/80">
        Back to the stage screen
      </button>
    </div>
  );
}

/** Stage 2 of Quest mode: pick a level, play it, save progress in order. */
export function QuestStage2({ signedIn, onExit }: QuestStage2Props) {
  const [step, setStep] = useState<number | null>(null);
  const [beaten, setBeaten] = useState(() => levelsBeaten(2));
  const [tails, setTails] = useState<PlayerSpell[]>([]);
  const [tailRun, setTailRun] = useState(0);

  const finish = (i: number, next: number | null = null) => {
    recordQuestProgress({ sectionReached: [[2, i + 1]] }, signedIn);
    setBeaten((b) => Math.max(b, i + 1));
    setStep(next);
  };
  const pick = (i: number) => {
    // A player who jumps straight to 1.2 gets a fresh handful of tails.
    if (i === 1 && tails.length === 0) {
      setTails(Array.from({ length: 5 }, () => rollHiddenSpell("Rat tail", Math.random)));
    }
    setStep(i);
  };

  // The tails are rolled once per win of 1.1, so the Rat King fight keeps the
  // same spells when it is fought again.
  const fight = useMemo(
    () => ({
      bots: [RAT_KING],
      tier: "easy" as const,
      extraSpells: tails,
      sprite: "bot-peon",
      scene: (id: BossSceneId, buttons: BossSceneButton[]) => (
        <QuestRatKingScene
          scene={id}
          buttons={buttons.map((b) =>
            id === "win" && b.primary ? { ...b, label: "Follow him down the drain" } : b,
          )}
        />
      ),
    }),
    [tails],
  );

  if (step === null) {
    return <Select beaten={beaten} onPick={pick} onBack={onExit} />;
  }
  if (step === 0) {
    return (
      <QuestRatFight
        key={tailRun}
        onLeave={() => setStep(null)}
        onWin={(n) => {
          setTails(Array.from({ length: n }, () => rollHiddenSpell("Rat tail", Math.random)));
          setTailRun((r) => r + 1);
          finish(0, 1);
        }}
      />
    );
  }
  if (step === 1) {
    return (
      <QuestBoss
        level={1}
        held={[]}
        fight={fight}
        onWin={() => finish(1)}
        onLeave={() => setStep(null)}
      />
    );
  }
  return null;
}
