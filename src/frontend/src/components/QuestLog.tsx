import { useState } from "react";
import { readLocalProgress, removeQuestPerks } from "../lib/quest/account-progress";
import { type QuestDef, QUESTS, itemName, prerequisites, questAvailable, questDone, redoPlan } from "../lib/quest/quests";

interface QuestLogProps {
  signedIn: boolean;
  onEnter: () => void;
  onBack: () => void;
  /** A line to show when the list opens (what has just happened). */
  message?: string;
}

/**
 * The quest list of the ghost town, shown when its stage button is pressed. A ticked box is a finished quest;
 * tapping it offers to redo the quest (which also redoes the quests that need it). An empty box is not finished.
 */
export function QuestLog({ signedIn, onEnter, onBack, message }: QuestLogProps) {
  const [perks, setPerks] = useState(() => readLocalProgress().perks);
  const [asking, setAsking] = useState<QuestDef | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(message ?? null);

  const plan = asking ? redoPlan(asking.id, perks) : null;

  const confirm = async () => {
    if (!asking || !plan) return;
    setBusy(true);
    const ok = await removeQuestPerks(plan.remove, signedIn);
    setBusy(false);
    if (ok === true) {
      setPerks(readLocalProgress().perks);
      setNote(`"${asking.name}" is reset. Talk to ${asking.giver} in the ghost town to begin it again.`);
    } else if (ok === "old-server") {
      setNote("The game's server has not been updated for this yet, so nothing was changed. Try again after the next update.");
    } else {
      setNote("Your account could not be reached, so nothing was changed. Check your connection and try again.");
    }
    setAsking(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 overflow-y-auto bg-black px-6 py-8 text-white"
      data-ocid="quest.log"
    >
      <h2 className="text-lg font-semibold text-amber-100">ICP ghost town, 1726</h2>
      <p className="max-w-xs text-center text-sm text-white/60">
        Quests. A ticked box is a finished quest. Tap it to do that quest again.
      </p>
      <div className="flex w-full max-w-xs flex-col gap-2.5">
        {QUESTS.map((q, i) => {
          const done = questDone(q, perks);
          const open = questAvailable(q, perks);
          const need = prerequisites(q.id).filter((p) => !questDone(p, perks));
          return (
            <button
              key={q.id}
              type="button"
              disabled={!done || busy}
              onClick={() => {
                setNote(null);
                setAsking(q);
              }}
              data-ocid={`quest.log.quest.${i + 1}`}
              className={
                done
                  ? "flex items-center gap-3 rounded-lg border border-amber-200/70 bg-amber-200/10 px-4 py-3 text-left hover:bg-amber-200/20 focus:outline-none focus:ring-2 focus:ring-amber-200"
                  : "flex cursor-default items-center gap-3 rounded-lg border border-white/20 bg-white/5 px-4 py-3 text-left text-white/60"
              }
            >
              <span
                aria-hidden="true"
                data-ocid={`quest.log.box.${i + 1}`}
                className={
                  done
                    ? "flex h-7 w-7 shrink-0 items-center justify-center rounded border-2 border-amber-200 text-lg leading-none text-amber-200"
                    : "flex h-7 w-7 shrink-0 items-center justify-center rounded border-2 border-white/40"
                }
              >
                {done ? "\u2713" : ""}
              </span>
              <span className="flex flex-col">
                <span className={done ? "font-medium" : ""}>{q.name}</span>
                <span className="text-xs text-white/50">
                  {done
                    ? `From ${q.giver}. Finished.`
                    : open
                      ? `From ${q.giver}. Not finished yet.`
                      : `Finish "${need[0]?.name ?? "an earlier quest"}" first.`}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {note && (
        <p className="max-w-xs text-center text-sm text-amber-100" data-ocid="quest.log.note">
          {note}
        </p>
      )}
      <button
        type="button"
        onClick={onEnter}
        data-ocid="quest.log.enter"
        className="w-full max-w-xs rounded-lg border border-amber-200/70 bg-amber-200/10 px-4 py-3 text-lg font-medium hover:bg-amber-200/20 focus:outline-none focus:ring-2 focus:ring-amber-200"
      >
        Enter the ghost town
      </button>
      <button
        type="button"
        onClick={onBack}
        data-ocid="quest.log.back"
        className="text-sm text-white/50 underline hover:text-white/80"
      >
        Back
      </button>
      {asking && plan && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 px-6"
          data-ocid="quest.log.confirm"
        >
          <div className="flex w-full max-w-xs flex-col gap-3 rounded-lg border border-amber-200/70 bg-black p-5">
            <h3 className="text-base font-semibold text-amber-100">Do "{asking.name}" again?</h3>
            {plan.quests.length > 1 && (
              <p className="text-sm text-white/80" data-ocid="quest.log.confirm_also">
                This also resets {plan.quests.slice(1).map((q) => `"${q.name}"`).join(" and ")}, because{" "}
                {plan.quests.length > 2 ? "they need" : "it needs"} this quest.
              </p>
            )}
            {plan.items.length > 0 && (
              <p className="text-sm text-white/80" data-ocid="quest.log.confirm_items">
                Taken back from you: {plan.items.map(itemName).join(", ")}.
              </p>
            )}
            <p className="text-sm text-white/60">Spells you won stay yours. This cannot be undone.</p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void confirm()}
                data-ocid="quest.log.confirm_yes"
                className="flex-1 rounded-lg border border-amber-200/70 bg-amber-200/10 px-3 py-2 font-medium hover:bg-amber-200/20 focus:outline-none focus:ring-2 focus:ring-amber-200 disabled:opacity-50"
              >
                {busy ? "Working..." : "Yes, redo it"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setAsking(null)}
                data-ocid="quest.log.confirm_no"
                className="flex-1 rounded-lg border border-white/40 px-3 py-2 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white disabled:opacity-50"
              >
                Keep it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
