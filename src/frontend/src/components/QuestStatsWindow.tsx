import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import { useQuestStats } from "../lib/quest/stats";

/**
 * The owner's window on entering Quest mode: how many players have no Internet Identity (guest devices), how many have one,
 * and how many times each of those players has entered. Nobody else ever sees it (the backend returns nothing for them).
 * Collapsible, like the other windows.
 */
export function QuestStatsWindow() {
  const { data } = useQuestStats();
  const [open, setOpen] = useState(true);
  if (!data) return null;
  const entries = data.players.reduce((n, p) => n + p.entries, 0n);
  return (
    <div
      className="fixed left-3 top-3 z-[90] w-[min(20rem,calc(100vw-1.5rem))] rounded-lg border border-white/40 bg-black/80 text-white shadow-lg"
      data-ocid="quest.stats"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium"
        data-ocid="quest.stats.toggle"
      >
        <ChevronRight className={`size-4 text-white/70 transition-smooth ${open ? "hidden" : "block"}`} />
        <ChevronDown className={`size-4 text-white/70 transition-smooth ${open ? "block" : "hidden"}`} />
        Quest players (owner only)
      </button>
      {open && (
        <div className="space-y-2 border-t border-white/20 px-3 py-2 text-sm">
          <p data-ocid="quest.stats.guests">
            Players without Internet Identity (guest devices): <strong>{data.guestDevices.toString()}</strong>
          </p>
          <p data-ocid="quest.stats.identity">
            Internet Identity players: <strong>{data.identityPlayers.toString()}</strong>
            {entries > 0n && <span className="text-white/60"> ({entries.toString()} entries)</span>}
          </p>
          {data.players.length === 0 ? (
            <p className="text-xs text-white/60">No signed-in player has entered Quest mode since counting began.</p>
          ) : (
            <ul className="max-h-56 space-y-0.5 overflow-y-auto pr-1 text-xs" data-ocid="quest.stats.list">
              {data.players.map((p, i) => (
                <li key={`${p.name}-${i}`} className="flex justify-between gap-3">
                  <span className="truncate">{p.name}</span>
                  <span className="shrink-0 font-mono">{p.entries.toString()}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
