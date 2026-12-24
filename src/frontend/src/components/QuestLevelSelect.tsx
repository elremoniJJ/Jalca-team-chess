import { LEVELS, type LevelId } from "../lib/quest/level-data";
import { useState } from "react";
import { QuestSpeedBoard, SpeedTimes, StageSpeed } from "./QuestSpeedBoard";
import { useSpeedBoard } from "../lib/quest/speed-run";

interface QuestLevelSelectProps {
  /** Highest level beaten in this stage. */
  beaten: number;
  onPick: (level: number) => void;
  onBack: () => void;
}

/** Pick any level you have beaten, or the next one to play. */
export function QuestLevelSelect({ beaten, onPick, onBack }: QuestLevelSelectProps) {
  const open = Math.min(6, beaten + 1);
  const ids = [1, 2, 3, 4, 5, 6] as LevelId[];
  const board = useSpeedBoard();
  const [showBoard, setShowBoard] = useState(false);
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 overflow-y-auto bg-black px-6 py-8 text-white"
      data-ocid="quest.level_select"
    >
      <h2 className="text-lg font-semibold">Choose a level</h2>
      <StageSpeed board={board} stage={1} />
      <div className="flex w-full max-w-xs flex-col gap-2.5">
        {ids.map((n) => {
          const info = LEVELS[n];
          const playable = n <= open;
          const done = n <= beaten;
          return (
            <button
              key={n}
              type="button"
              disabled={!playable}
              onClick={() => onPick(n)}
              data-ocid={`quest.level_select.level.${n}`}
              className={
                playable
                  ? "flex items-center justify-between rounded-lg border border-white/70 bg-white/10 px-4 py-2.5 text-left hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white"
                  : "flex cursor-not-allowed items-center justify-between rounded-lg border border-white/20 bg-white/5 px-4 py-2.5 text-left text-white/35"
              }
            >
              <span>
                Level {n}: {info.area}
                <span className="block text-xs opacity-70">{info.boss}</span>
                <SpeedTimes board={board} stage={1} level={n} />
              </span>
              <span aria-hidden="true">{done ? "\u2713" : playable ? "\u25B6" : "\u{1F512}"}</span>
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onClick={() => setShowBoard(true)}
        data-ocid="quest.level_select.speed_board"
        className="text-sm text-white/70 underline hover:text-white"
      >
        Speed run board
      </button>
      {showBoard && <QuestSpeedBoard onClose={() => setShowBoard(false)} />}
      <button
        type="button"
        onClick={onBack}
        data-ocid="quest.level_select.back"
        className="text-sm text-white/50 underline hover:text-white/80"
      >
        Back to the stage screen
      </button>
    </div>
  );
}
