import {
  STAGE2_LABELS,
  STAGE_LEVELS,
  type SpeedBoard,
  formatMs,
  levelKey,
  myBest,
  myStageTotal,
  topFor,
  topForStage,
  useSpeedBoard,
  useSpeedRunName,
} from "../lib/quest/speed-run";

const STAGE_NAMES: Record<number, string> = { 1: "The Kingdom", 2: "The Chase" };

/** The top 3 fastest times of one level, with the player's own best. */
export function SpeedTimes({ board, stage, level, label }: { board: SpeedBoard | null; stage: number; level: number; label?: string }) {
  const key = levelKey(stage, level);
  const top = topFor(board, key);
  const mine = myBest(board, key);
  if (top.length === 0 && mine === null) return null;
  return (
    <span className="mt-0.5 block text-[11px] leading-tight opacity-80" data-ocid={`quest.speed.level.${key}`}>
      {label && <span className="mr-2 opacity-70">{label}</span>}
      {top.map((t, i) => (
        <span key={`${t.name}-${i}`} className="mr-2 whitespace-nowrap">
          {i + 1}. {t.name} {formatMs(t.ms)}
        </span>
      ))}
      {mine !== null && <span className="whitespace-nowrap text-sky-200">You {formatMs(mine)}</span>}
    </span>
  );
}

/** The top 3 stage totals and the player's own total. */
export function StageSpeed({ board, stage }: { board: SpeedBoard | null; stage: number }) {
  const top = topForStage(board, stage);
  const mine = myStageTotal(board, stage);
  if (top.length === 0 && mine === null) return null;
  return (
    <div className="w-full max-w-xs rounded-lg border border-white/30 px-3 py-2 text-xs" data-ocid={`quest.speed.stage.${stage}`}>
      <p className="font-semibold">{STAGE_NAMES[stage] ?? `Stage ${stage}`}: stage speed time</p>
      {top.map((t, i) => (
        <p key={`${t.name}-${i}`}>
          {i + 1}. {t.name} {formatMs(t.ms)}
        </p>
      ))}
      {mine !== null && <p className="text-sky-200">You {formatMs(mine)}</p>}
    </div>
  );
}

/** Every level's top 3 and the stage totals in one place. */
export function QuestSpeedBoard({ onClose }: { onClose: () => void }) {
  const board = useSpeedBoard();
  const { name } = useSpeedRunName();
  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col items-center gap-4 overflow-y-auto bg-black px-6 py-8 text-white"
      role="dialog"
      aria-label="Speed run board"
      data-ocid="quest.speed_board"
    >
      <h2 className="text-lg font-semibold">Speed run board</h2>
      <p className="max-w-xs text-center text-xs opacity-70">
        {name
          ? `Racing as ${name}. Your clock runs from the moment you start a level until you beat it.`
          : "Sign in with Internet Identity and a player name to take part. Only signed-in, named players are timed."}
      </p>
      {[1, 2].map((stage) => (
        <section key={stage} className="flex w-full max-w-xs flex-col gap-2">
          <h3 className="text-sm font-semibold">{STAGE_NAMES[stage]}</h3>
          <StageSpeed board={board} stage={stage} />
          {Array.from({ length: STAGE_LEVELS[stage] }, (_, i) => i + 1).map((n) => (
            <div key={n} className="rounded border border-white/20 px-3 py-1.5 text-sm">
              {stage === 2 ? STAGE2_LABELS[n - 1] : `Level ${n}`}
              <SpeedTimes board={board} stage={stage} level={n} />
              {topFor(board, levelKey(stage, n)).length === 0 && myBest(board, levelKey(stage, n)) === null && (
                <span className="block text-[11px] opacity-50">No times yet</span>
              )}
            </div>
          ))}
        </section>
      ))}
      <button
        type="button"
        onClick={onClose}
        data-ocid="quest.speed_board.close"
        className="rounded-full border border-white/40 px-5 py-2 text-sm hover:bg-white/10"
      >
        Close
      </button>
    </div>
  );
}
