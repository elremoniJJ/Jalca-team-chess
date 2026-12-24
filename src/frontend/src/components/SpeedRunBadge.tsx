import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { useEffect, useState } from "react";
import {
  formatMs,
  setSpeedRunOn,
  useSaveSpeedRunName,
  useSpeedRunName,
  useSpeedUi,
} from "../lib/quest/speed-run";

/**
 * The speed-run switch and clock, in the top-right corner of every Quest
 * screen. Signed-in players can switch the speed run on, choose a speed-run
 * name once, and see the running clock. Signed-out players are not timed.
 */
export function SpeedRunBadge() {
  const { isAuthenticated } = useInternetIdentity();
  const ui = useSpeedUi();
  const { name, unavailable, loading } = useSpeedRunName();
  const save = useSaveSpeedRunName();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [err, setErr] = useState("");
  const [rename, setRename] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (ui.startedAt === null && ui.note === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [ui.startedAt, ui.note]);

  const box =
    "fixed right-3 top-3 z-[90] flex max-w-[16rem] flex-col items-end gap-2 text-white";
  const pill =
    "rounded-full border border-white/50 bg-black/75 px-3 py-1 font-mono text-sm hover:bg-black";

  if (!isAuthenticated) {
    return (
      <div className={box} data-ocid="quest.speedrun.badge">
        <span className={`${pill} opacity-70`}>{"⏱"} Sign in to speed run</span>
      </div>
    );
  }

  const needName = ui.on && !loading && name === null && !unavailable;
  const showPanel = open || needName;
  const note = ui.note && ui.note.until > now ? ui.note.text : null;
  const label = unavailable
    ? "⏱ Speed run unavailable"
    : !ui.on
      ? "⏱ Speed run: off"
      : ui.startedAt !== null
        ? `⏱ ${formatMs(now - ui.startedAt)}`
        : name === null
          ? "⏱ Choose a name"
          : "⏱ Speed run: on";

  const submit = async () => {
    const n = draft.trim();
    if (n.length < 2 || n.length > 20) {
      setErr("Use 2 to 20 characters.");
      return;
    }
    const ok = await save(n);
    if (ok) {
      setErr("");
      setRename(false);
      setOpen(false);
    } else setErr("Could not save the name. Try again.");
  };

  return (
    <div className={box} data-ocid="quest.speedrun.badge">
      <button
        type="button"
        className={`${pill} ${ui.on ? "border-emerald-300" : ""}`}
        onClick={() => {
          if (unavailable) return;
          if (!ui.on) {
            setSpeedRunOn(true);
            if (name === null) setOpen(true);
          } else setOpen((v) => !v);
        }}
        data-ocid="quest.speedrun.toggle"
        aria-pressed={ui.on}
      >
        {label}
      </button>
      {note && <span className={`${pill} text-emerald-200`}>{note}</span>}
      {showPanel && !unavailable && (
        <div className="w-60 rounded-lg border border-white/40 bg-black/90 p-3 text-xs">
          {name === null || rename ? (
            <>
              <p className="mb-2">Choose the name that shows on the speed run board.</p>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={20}
                placeholder="Your name"
                data-ocid="quest.speedrun.name"
                className="mb-2 w-full rounded border border-white/40 bg-white/10 px-2 py-1 text-sm text-white"
              />
              <div className="flex gap-2">
                <button type="button" onClick={submit} data-ocid="quest.speedrun.save" className={pill}>
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (name === null) setSpeedRunOn(false);
                    setRename(false);
                    setOpen(false);
                  }}
                  className={pill}
                >
                  Cancel
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="mb-2">Racing as {name}. The clock runs from the start of a level until you beat it.</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSpeedRunOn(false);
                    setOpen(false);
                  }}
                  data-ocid="quest.speedrun.off"
                  className={pill}
                >
                  Turn off
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(name);
                    setRename(true);
                  }}
                  data-ocid="quest.speedrun.rename"
                  className={pill}
                >
                  Change name
                </button>
                <button type="button" onClick={() => setOpen(false)} className={pill}>
                  Close
                </button>
              </div>
            </>
          )}
          {err && <p className="mt-2 text-red-300">{err}</p>}
        </div>
      )}
    </div>
  );
}
