import { useState } from "react";
import { readLocalProgress } from "../lib/quest/account-progress";
import { QuestLog } from "./QuestLog";
import { REALMS, realmUnlocked } from "../lib/quest/realms";

interface QuestGateProps {
  signedIn: boolean;
  onEnter: (realm: number) => void;
  onBack: () => void;
  /** Open on the ghost town's quest boxes (the hero has just died on the canyon wall). */
  startInLog?: boolean;
  /** The ghost town's door has been tapped (the menu's corner buttons go). */
  onLeaving?: () => void;
}

/** The black screen shown after "Play Quest": one button per realm. Later
 *  realms stay greyed out until the one before is finished. */
export function QuestGate({ signedIn, onEnter, onBack, startInLog, onLeaving }: QuestGateProps) {
  const [showLog, setShowLog] = useState(!!startInLog);
  if (showLog) {
    return <QuestLog signedIn={signedIn} onLeaving={onLeaving} onEnter={() => onEnter(3)} onBack={() => setShowLog(false)} message={startInLog ? "You fell to the bottom of the canyon and did not get up. You wake in the ghost town." : undefined} />;
  }
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-black px-6 text-white"
      data-ocid="quest.gate_screen"
    >
      <div className="flex w-full max-w-xs flex-col gap-3">
        {REALMS.map((realm) => {
          const open = realmUnlocked(realm.id) && realm.playable;
          const unlocked = realmUnlocked(realm.id);
          return (
            <button
              key={realm.id}
              type="button"
              disabled={!open}
              onClick={() => onEnter(realm.id)}
              data-ocid={`quest.enter_realm_${realm.id}`}
              className={
                open
                  ? "rounded-lg border border-white/70 bg-white/10 px-4 py-3 text-lg font-medium hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white"
                  : "cursor-not-allowed rounded-lg border border-white/20 bg-white/5 px-4 py-3 text-lg font-medium text-white/35"
              }
            >
              {unlocked ? realm.enterLabel : `\u{1F512} ${realm.lockedLabel}`}
            </button>
          );
        })}
        {readLocalProgress().unlockedStages.includes("icp-ghost-town") && (
          <button
            type="button"
            onClick={() => setShowLog(true)}
            data-ocid="quest.enter_realm_3"
            className="rounded-lg border border-amber-200/70 bg-amber-200/10 px-4 py-3 text-lg font-medium hover:bg-amber-200/20 focus:outline-none focus:ring-2 focus:ring-amber-200"
          >
            ICP ghost town, 1726
          </button>
        )}
      </div>
      {!signedIn && (
        <p className="max-w-xs text-center text-sm text-white/60">
          Sign in with Internet Identity to save your progress and open the
          next realm.
        </p>
      )}
      <button
        type="button"
        onClick={onBack}
        data-ocid="quest.gate_back"
        className="text-sm text-white/50 underline hover:text-white/80"
      >
        Back to login
      </button>
    </div>
  );
}
