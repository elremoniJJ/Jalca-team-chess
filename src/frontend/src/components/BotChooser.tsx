import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useBotChoice, useStartVsBot, useWaitForHuman } from "../hooks/use-bot-choice";
import { BOT_PERSONA_BLURBS, BOT_TIERS } from "../lib/bot-tiers";
import { BOT_SLOTS, BotIcon } from "./BotIcons";

/**
 * BotChooser: the "choose your opponent" screen. It opens by itself for the
 * only player in the lobby (no game in progress, no choice made yet): first the
 * level, then which Jalca, or "wait for a human". Once a choice exists, a small
 * pill shows who the player is facing and lets them change it between games.
 */
export function BotChooser({
  principal,
  active,
  suppressed,
  openNonce = 0,
  onReady,
}: {
  principal: string;
  /** False for spectators and while the player is not on the roster. */
  active: boolean;
  /** True while something else (the guided tour) needs the screen. */
  suppressed: boolean;
  /** Goes up by one when the game wants the chooser opened (end-of-game
   * "New game" for a lone player). */
  openNonce?: number;
  /** Called after a choice is made so the player is marked ready for the next game. */
  onReady?: () => Promise<unknown>;
}) {
  const choice = useBotChoice(active).data ?? null;
  const start = useStartVsBot();
  const wait = useWaitForHuman();
  const [dismissed, setDismissed] = useState(false);
  const [changing, setChanging] = useState(false);
  const [tier, setTier] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const lastNonce = useRef(0);

  useEffect(() => {
    if (openNonce && openNonce !== lastNonce.current) {
      lastNonce.current = openNonce;
      setChanging(true);
    }
  }, [openNonce]);

  const canChoose = !!choice?.canChoose;
  const chosen = choice?.chosen ?? null;

  // Another human arrived (or a game began): forget "wait" and any open change.
  useEffect(() => {
    if (!canChoose) {
      setDismissed(false);
      setChanging(false);
      setTier(null);
    }
  }, [canChoose]);

  const open = active && !suppressed && canChoose && ((!chosen && !dismissed) || changing);

  useEffect(() => {
    if (!open) return;
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (tier !== null) setTier(null);
      else if (!changing) setDismissed(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, tier, changing]);

  const pickPersona = (persona: number) => {
    if (tier === null || start.isPending) return;
    start.mutate(
      { principal, tier, persona },
      {
        onSuccess: () => {
          setChanging(false);
          setTier(null);
          void onReady?.();
        },
        onError: (e) => toast.error(e instanceof Error ? e.message : "Could not start the game"),
      },
    );
  };

  const keepCurrent = () => {
    if (!chosen || start.isPending) return;
    start.mutate(
      { principal, tier: Number(chosen.tier), persona: Number(chosen.persona) },
      {
        onSuccess: () => {
          setChanging(false);
          setTier(null);
          void onReady?.();
        },
        onError: (e) => toast.error(e instanceof Error ? e.message : "Could not start the game"),
      },
    );
  };

  const waitForHuman = () => {
    if (wait.isPending) return;
    wait.mutate(
      { principal },
      {
        onSuccess: () => {
          setChanging(false);
          setTier(null);
          setDismissed(true);
          void onReady?.();
        },
        onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update your choice"),
      },
    );
  };

  return (
    <>
      {active && !suppressed && canChoose && chosen && !changing && (
        <button
          type="button"
          data-ocid="bot_chooser.change_button"
          onClick={() => setChanging(true)}
          className="fixed bottom-3 left-3 z-40 rounded-full border bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-md hover:bg-accent hover:text-accent-foreground"
        >
          Playing {choice?.botName} · Change
        </button>
      )}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3">
          <div
            ref={dialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="bot-chooser-title"
            data-ocid="bot_chooser.dialog"
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-xl border bg-card p-4 text-card-foreground shadow-xl outline-none sm:p-6"
          >
            {tier === null ? (
              <>
                <h2 id="bot-chooser-title" className="text-lg font-semibold">
                  Choose your opponent
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  You are the only player here. Pick a level to play against Jalca, or wait for a human.
                </p>
                <ul className="mt-4 flex flex-col gap-2">
                  {BOT_TIERS.map((t, i) => (
                    <li key={t.name}>
                      <button
                        type="button"
                        data-ocid={`bot_chooser.tier.${i + 1}`}
                        onClick={() => setTier(i)}
                        className="w-full rounded-lg border px-3 py-2.5 text-left hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="block font-semibold">{t.name}</span>
                        <span className="block text-xs text-muted-foreground">{t.blurb}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    data-ocid="bot_chooser.wait_button"
                    onClick={waitForHuman}
                    disabled={wait.isPending}
                    className="rounded-md border px-3 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
                  >
                    Wait for a human instead
                  </button>
                  {changing && (
                    <button
                      type="button"
                      data-ocid="bot_chooser.cancel_button"
                      onClick={keepCurrent}
                      disabled={start.isPending}
                      className="rounded-md border px-3 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
                    >
                      Play {choice?.botName} again
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <h2 id="bot-chooser-title" className="text-lg font-semibold">
                  {BOT_TIERS[tier].name}: which Jalca?
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">{BOT_TIERS[tier].blurb}</p>
                <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {BOT_SLOTS.map((b, p) => (
                    <li key={b.key}>
                      <button
                        type="button"
                        data-ocid={`bot_chooser.persona.${p + 1}`}
                        disabled={start.isPending}
                        onClick={() => pickPersona(p)}
                        className="flex h-full w-full items-start gap-2 rounded-lg border px-3 py-2.5 text-left hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                      >
                        <BotIcon slot={p} className="mt-0.5 size-6 shrink-0 text-primary" />
                        <span className="min-w-0">
                          <span className="block font-semibold">{b.name}</span>
                          <span className="block text-xs text-muted-foreground">
                            {BOT_PERSONA_BLURBS[p]}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  data-ocid="bot_chooser.back_button"
                  onClick={() => setTier(null)}
                  className="mt-4 rounded-md px-3 py-2 text-sm text-muted-foreground hover:underline"
                >
                  Back to levels
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
