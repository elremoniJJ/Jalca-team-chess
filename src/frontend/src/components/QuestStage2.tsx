import { useMemo, useState } from "react";
import { QuestSpeedBoard, SpeedTimes, StageSpeed } from "./QuestSpeedBoard";
import { SpeedRunBadge } from "./SpeedRunBadge";
import { STAGE2_GROUP, levelKey, useSpeedBoard, useSpeedRun } from "../lib/quest/speed-run";
import { RAT_KING, type Persona } from "../lib/quest/boss/jalca";
import { type PlayerSpell, rollHiddenSpell, rollTierSpell } from "../lib/quest/boss/player-spells";
import { levelsBeaten, recordQuestProgress } from "../lib/quest/account-progress";
import type { BossSceneId } from "../lib/quest/boss-art";
import { QuestBoss } from "./QuestBoss";
import type { BossSceneButton } from "./QuestBossScene";
import { QuestBikeChase } from "./QuestBikeChase";
import { QuestEslScene } from "./QuestEslScene";
import { CRAB_SCENES, type CrabSceneId, OFFICER_SCENES, type OfficerSceneId, SLIME_SCENES, type SlimeSceneId } from "../lib/quest/stage2/esl";
import { OF_H, OF_W, drawOfficerScene } from "../lib/quest/stage2/officer-art";
import { SL_H, SL_W, drawSlimeScene } from "../lib/quest/stage2/slime-art";
import { CR_H, CR_W, drawCrabScene } from "../lib/quest/stage2/crab-art";
import { CrabDeathScene } from "./CrabDeathScene";
import { CRAB_MAN } from "../lib/quest/boss/crab";
import { QuestRatFight } from "./QuestRatFight";
import { QuestRoad } from "./QuestRoad";
import { QuestBalloon } from "./QuestBalloon";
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
  { id: "2.1", title: "The outfall: motorbike chase", built: true },
  { id: "2.2", title: "The slime", built: true },
  { id: "3.1", title: "The road", built: true },
  { id: "3.2", title: "The traffic officer", built: true },
  { id: "4.1", title: "The hot-air balloon", built: true },
  { id: "4.2", title: "The crab-man", built: true },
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
  const board = useSpeedBoard();
  const [showBoard, setShowBoard] = useState(false);
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center gap-4 overflow-y-auto bg-black px-6 py-8 text-white"
      data-ocid="quest.stage2.select"
    >
      <h2 className="text-lg font-semibold">The Chase</h2>
      <StageSpeed board={board} stage={2} />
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
                {(i === 0 || STAGE2_GROUP[i - 1] !== STAGE2_GROUP[i]) && (
                  <SpeedTimes board={board} stage={2} level={STAGE2_GROUP[i]} label={`Level ${STAGE2_GROUP[i]}:`} />
                )}
              </span>
              <span aria-hidden="true">{done ? "✓" : playable ? "▶" : "\u{1F512}"}</span>
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onClick={() => setShowBoard(true)}
        data-ocid="quest.stage2.speed_board"
        className="text-sm text-white/70 underline hover:text-white"
      >
        Speed run board
      </button>
      <button type="button" onClick={onBack} className="text-sm text-white/50 underline hover:text-white/80">
        Back to the stage screen
      </button>
      {showBoard && <QuestSpeedBoard onClose={() => setShowBoard(false)} />}
    </div>
  );
}

/** The slime trucker plays like Easy Jalca Unchained, with no spells. */
const SLIME_TRUCKER: Persona = { name: "Slime trucker", kill: null, summon: "Anne Boleyn", unchained: true };

/** The traffic officer plays like Tricky Peon Jalca; his pawns are drawn as officers. */
const TRAFFIC_OFFICER: Persona = { name: "Traffic officer", kill: "Bendika", summon: "Thayma", unchained: false, fear: true };

/** Stage 2 of Quest mode: pick a level, play it, save progress in order. */
export function QuestStage2({ signedIn, onExit }: QuestStage2Props) {
  const [step, setStep] = useState<number | null>(null);
  const [beaten, setBeaten] = useState(() => levelsBeaten(2));
  const [tails, setTails] = useState<PlayerSpell[]>([]);
  const [tailRun, setTailRun] = useState(0);
  const [fishSpells, setFishSpells] = useState<PlayerSpell[]>([]);
  /** Parcel spells from the road; the traffic officer fight (3.2) will use them. */
  const [roadSpells, setRoadSpells] = useState<PlayerSpell[]>([]);
  /** Spells caught in the balloon (4.1). The crab-man (4.2) and Tricky Jalca Unchained (4.3) will use them. */
  const [skySpells, setSkySpells] = useState<PlayerSpell[]>([]);
  /** The balloon landed on the landing area: the crab-man is skipped. */
  const [balloonLanded, setBalloonLanded] = useState(false);

  // The speed-run clock: one per step, running from the pick until the win.
  // Only a signed-in, named player gets a clock; for everyone else this does nothing.
  // One clock per LEVEL (1.1 and 1.2 are level 1, and so on). It starts when a
  // level's first step is picked and stops after its last step is won; it keeps
  // running through retries and the step list in between.
  const [group, setGroup] = useState<number | null>(null);
  const speed = useSpeedRun(group === null ? null : levelKey(2, group));

  const finish = (i: number, next: number | null = null) => {
    // Only the last step of a level stops its clock.
    if (STAGE2_GROUP[i + 1] !== STAGE2_GROUP[i]) {
      void speed.finish();
      setGroup(null);
    }
    recordQuestProgress({ sectionReached: [[2, i + 1]] }, signedIn);
    setBeaten((b) => Math.max(b, i + 1));
    setStep(next);
  };
  const pick = (i: number) => {
    setGroup(STAGE2_GROUP[i] ?? null);
    // A player who jumps straight to 1.2 gets a fresh handful of tails.
    if (i === 1 && tails.length === 0) {
      setTails(Array.from({ length: 5 }, () => rollHiddenSpell("Rat tail", Math.random)));
    }
    // Jumping straight to 3.2 gives a few parcel spells to start with.
    if (i === 5 && roadSpells.length === 0) {
      setRoadSpells(Array.from({ length: 2 }, () => rollHiddenSpell("Parcel", Math.random)));
    }
    // Jumping straight to 2.2 gives a few fish spells to start with.
    if (i === 3 && fishSpells.length === 0) {
      setFishSpells(Array.from({ length: 3 }, () => rollHiddenSpell("Fish", Math.random)));
    }
    // Jumping straight to 4.2 gives a couple of sky spells to start with.
    if (i === 7 && skySpells.length === 0) {
      setSkySpells([rollTierSpell(0, Math.random), rollTierSpell(1, Math.random)]);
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
      sprite: "rat-king",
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

  const slimeFight = useMemo(() => ({
    bots: [SLIME_TRUCKER],
    tier: "easy" as const,
    botNoSpells: true,
    extraSpells: fishSpells,
    sprite: "slime-trucker",
    scene: (id: BossSceneId, buttons: BossSceneButton[]) => {
      const sid = (id in SLIME_SCENES ? id : "draw") as SlimeSceneId;
      const sc = SLIME_SCENES[sid];
      return (
        <QuestEslScene
          key={sid}
          title={sc.title}
          bossName="Slime trucker"
          lines={sc.lines}
          draw={(ctx, f) => drawSlimeScene(ctx, sid, f)}
          width={SL_W}
          height={SL_H}
          buttons={buttons}
          ocid={`quest.slime_scene.${sid}`}
        />
      );
    },
  }), [fishSpells]);

  const officerFight = useMemo(() => ({
    bots: [TRAFFIC_OFFICER],
    tier: "tricky" as const,
    pawnSkin: "officer" as const,
    extraSpells: roadSpells,
    sprite: "traffic-officer",
    scene: (id: BossSceneId, buttons: BossSceneButton[]) => {
      const sid = (id in OFFICER_SCENES ? id : "draw") as OfficerSceneId;
      const sc = OFFICER_SCENES[sid];
      return (
        <QuestEslScene
          key={sid}
          title={sc.title}
          bossName="Traffic officer"
          lines={sc.lines}
          draw={(ctx, f) => drawOfficerScene(ctx, sid, f)}
          width={OF_W}
          height={OF_H}
          buttons={buttons}
          ocid={`quest.officer_scene.${sid}`}
        />
      );
    },
  }), [roadSpells]);

  const crabFight = useMemo(() => ({
    bots: [CRAB_MAN],
    tier: "tricky" as const,
    extraSpells: skySpells,
    sprite: "crab-man",
    scene: (id: BossSceneId, buttons: BossSceneButton[]) => {
      const sid = (id in CRAB_SCENES ? id : "draw") as CrabSceneId;
      // When the Crab-man wins (mate or resign): the gruesome scene, then the bus stop of Limbo, then the fight restarts.
      if (sid === "mate" || sid === "resign") {
        const again = buttons.find((b) => b.primary) ?? buttons[0];
        return <CrabDeathScene key={sid} onDone={again.onClick} />;
      }
      const sc = CRAB_SCENES[sid];
      return (
        <QuestEslScene
          key={sid}
          title={sc.title}
          bossName="Crab-man"
          lines={sc.lines}
          draw={(ctx, f) => drawCrabScene(ctx, sid, f)}
          width={CR_W}
          height={CR_H}
          buttons={buttons}
          ocid={`quest.crab_scene.${sid}`}
        />
      );
    },
  }), [skySpells]);

  if (step === null) {
    return (
      <>
        <Select
          beaten={beaten}
          onPick={pick}
          onBack={() => {
            setGroup(null);
            onExit();
          }}
        />
        {/* The speed run switch and clock show on this selection screen only, never inside a level. */}
        <SpeedRunBadge />
      </>
    );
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
  if (step === 2) {
    return <QuestBikeChase
        onLeave={() => setStep(null)}
        onWin={(n) => {
          setFishSpells(Array.from({ length: n }, () => rollHiddenSpell("Fish", Math.random)));
          finish(2, 3);
        }}
      />;
  }
  if (step === 3) {
    return (
      <QuestBoss
        level={6}
        held={[]}
        fight={slimeFight}
        onWin={() => finish(3)}
        onLeave={() => setStep(null)}
      />
    );
  }
  if (step === 4) {
    return (
      <QuestRoad
        onLeave={() => setStep(null)}
        onWin={(n) => {
          setRoadSpells(Array.from({ length: n }, () => rollHiddenSpell("Parcel", Math.random)));
          finish(4);
        }}
      />
    );
  }
  if (step === 5) {
    return (
      <QuestBoss
        level={1}
        held={[]}
        fight={officerFight}
        onWin={() => finish(5)}
        onLeave={() => setStep(null)}
      />
    );
  }
  if (step === 6) {
    return (
      <QuestBalloon
        onLeave={() => setStep(null)}
        onWin={(r) => {
          setSkySpells(r.spells.map((t) => rollTierSpell(t, Math.random)));
          setBalloonLanded(r.landed);
          // Landed on the beach where Jalca Unchained landed: the Crab-man is skipped. Missed: he is next.
          finish(6, r.landed ? null : 7);
        }}
      />
    );
  }
  if (step === 7) {
    return (
      <QuestBoss
        level={1}
        held={[]}
        fight={crabFight}
        onWin={() => finish(7)}
        onLeave={() => setStep(null)}
      />
    );
  }
  return null;
}
