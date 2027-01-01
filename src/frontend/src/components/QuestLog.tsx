import { useState } from "react";
import { LoginWall } from "./login/LoginArt";
import { QuestDoor } from "./QuestDoor";
import { usePortrait } from "./DockBubble";
import { timeOfDayAt } from "../lib/quest/forum/scene";
import { readLocalProgress, removeQuestPerks } from "../lib/quest/account-progress";
import { type QuestDef, QUESTS, itemName, prerequisites, questAvailable, questDone, redoPlan } from "../lib/quest/quests";

interface QuestLogProps {
  signedIn: boolean;
  onEnter: () => void;
  onBack: () => void;
  /** A line to show when the list opens (what has just happened). */
  message?: string;
  /** The door has been tapped: the corner buttons of the menu should go. */
  onLeaving?: () => void;
}

/**
 * The quest list of the ghost town, shown when its stage button is pressed. A ticked box is a finished quest;
 * tapping it offers to redo the quest (which also redoes the quests that need it). An empty box is not finished.
 */
export function QuestLog({ signedIn, onEnter, onBack, message, onLeaving }: QuestLogProps) {
  const [perks, setPerks] = useState(() => readLocalProgress().perks);
  const [asking, setAsking] = useState<QuestDef | null>(null);
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const portrait = usePortrait();
  // The town is entered at the same time of day the door shows.
  const [tod] = useState(() => timeOfDayAt(new Date()));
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
    <div className="fixed inset-0 z-50 overflow-hidden bg-black text-white" data-ocid="quest.log">
      <LoginWall tod={tod} />
      <div className="absolute inset-0 z-[1] bg-black/35" aria-hidden="true" />
      <div className="relative z-10 h-full overflow-y-auto">
        <div className={`mx-auto flex min-h-full max-w-5xl items-center justify-center gap-6 px-5 py-6 ${portrait ? "flex-col" : "flex-row gap-10"}`}>
          <div className="flex flex-col items-center gap-3">
            <h2 className="text-center text-lg font-semibold text-amber-100 [font-family:Cinzel,Georgia,serif]" style={{ opacity: leaving ? 0 : 1, transition: "opacity .5s" }}>
              ICP ghost town, 1726
            </h2>
            <QuestDoor tod={tod} w={portrait ? 150 : 200} h={portrait ? 200 : 270} onStart={() => {
                setLeaving(true);
                onLeaving?.();
              }} onEnter={onEnter} />
          </div>
          <div className="flex w-full max-w-xs flex-col gap-1.5" style={{ opacity: leaving ? 0 : 1, transition: "opacity .5s", pointerEvents: leaving ? "none" : "auto" }}>
            <p className="mb-1 text-center text-[11px] font-semibold uppercase tracking-[.15em] text-[#c8a24a] [font-family:Cinzel,Georgia,serif]">
              Quests on the notice board
            </p>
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
                  className={`flex items-center gap-2.5 rounded-[3px] border border-[#6a5a3a] px-2.5 py-1.5 text-left text-[#2a1c08] focus:outline-none focus:ring-2 focus:ring-amber-200 ${
                    done ? "bg-[#b8a67a] hover:bg-[#c4b286]" : "cursor-default bg-[#9a8e6c]/80"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    data-ocid={`quest.log.box.${i + 1}`}
                    className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 text-[11px] leading-none text-[#eaf3de] ${
                      done ? "border-[#27500a] bg-[#3b6d11]" : "border-[#5a4a2a]"
                    }`}
                  >
                    {done ? "\u2713" : ""}
                  </span>
                  <span className="flex flex-col [font-family:Cinzel,Georgia,serif]">
                    <span className={`text-[13px] ${done ? "font-semibold" : ""}`}>{q.name}</span>
                    <span className="text-[11px] text-[#5a4a2a]">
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
            {note && (
              <p className="mt-1 rounded bg-black/60 px-2 py-1 text-center text-sm text-amber-100" data-ocid="quest.log.note">
                {note}
              </p>
            )}
            <button
              type="button"
              onClick={onBack}
              data-ocid="quest.log.back"
              className="mt-1 text-sm text-white/70 underline hover:text-white"
            >
              Back
            </button>
          </div>
        </div>
      </div>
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
