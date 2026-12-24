import { useEffect, useMemo, useRef, useState } from "react";
import { CUPS_H, CUPS_W, CupsGame, type CupsPhase } from "../lib/quest/forum/cups";
import { CUPS_TALK } from "../lib/quest/forum/cups-talk";
import { type Reward, collectionFromPerks, rewardPerk } from "../lib/quest/forum/rewards";

interface ForumCupsProps {
  /** The perks of the player, from which the spells they can risk come. */
  perks: string[];
  /** Called when a game is decided: record the loss or the prize, and return the new spell won (or null). */
  onResolve: (won: boolean, item: string) => Reward | null;
  onClose: () => void;
}

const btn = "rounded-lg border border-white/50 px-3 py-1.5 text-sm hover:bg-white/10";
const btnGold = "rounded-lg border border-amber-200/60 px-3 py-1.5 text-sm hover:bg-white/10";
const note = "rounded-lg border border-amber-200/50 bg-amber-100/10 px-3 py-2 text-sm text-amber-100";

const rewardText = (r: Reward) => (r.kind === "spell" ? `${r.name} (${r.school} · ${r.level})` : `Subao Ve shield, power ${r.power}`);

interface Stake {
  item: string;
  label: string;
}

/** Tmin's cups and ball: risk a spell, watch the shuffle, pick a cup. */
export function ForumCups({ perks, onResolve, onClose }: ForumCupsProps) {
  const [stake, setStake] = useState<Stake | null>(null);
  const [phase, setPhase] = useState<CupsPhase>("show");
  const [result, setResult] = useState<{ won: boolean; reward: Reward | null; label: string } | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const game = useRef<CupsGame | null>(null);

  const choices = useMemo<Stake[]>(() => {
    const c = collectionFromPerks(perks);
    return [
      ...c.spells.map((s) => ({ item: rewardPerk({ kind: "spell", ...s }), label: `${s.name} (${s.school} · ${s.level})` })),
      ...c.shields.map((p) => ({ item: `fs-subao-ve-${p}`, label: `Subao Ve shield, power ${p}` })),
    ];
    // biome-ignore lint/correctness/useExhaustiveDependencies: the list is fixed while a game is on
  }, [stake === null && result === null ? perks : null]);

  // The animation: starts when a spell has been put on the table.
  useEffect(() => {
    if (!stake) return;
    const g = new CupsGame();
    game.current = g;
    setPhase("show");
    setResult(null);
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    let raf = 0;
    let last = performance.now();
    let seen: CupsPhase = "show";
    let resolved = false;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      g.update(dt);
      if (ctx) g.draw(ctx);
      if (g.phase !== seen) {
        seen = g.phase;
        setPhase(g.phase);
      }
      if (g.done && !resolved) {
        resolved = true;
        const reward = onResolve(g.won, stake.item);
        setResult({ won: g.won, reward, label: stake.label });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // biome-ignore lint/correctness/useExhaustiveDependencies: one game per stake
  }, [stake]);

  const pickSlot = (slot: number) => {
    const g = game.current;
    if (g && g.phase === "pick") g.pickCup(g.cupInSlot(slot));
  };
  const onCanvas = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * CUPS_W;
    pickSlot(x < CUPS_W / 3 ? 0 : x < (CUPS_W * 2) / 3 ? 1 : 2);
  };

  const line = result ? (result.won ? CUPS_TALK.win : CUPS_TALK.lose) : stake ? (phase === "pick" ? CUPS_TALK.pick : CUPS_TALK.watch) : choices.length ? CUPS_TALK.stake : CUPS_TALK.nothing;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center gap-3 overflow-y-auto bg-black px-3 py-4 text-white" data-ocid="quest.forum.cups">
      <div className="flex w-full max-w-[768px] items-center justify-between">
        <p className="text-sm font-medium text-amber-100">Tmin's cups and ball</p>
        <button type="button" onClick={onClose} data-ocid="quest.forum.cups_close" className={btn}>
          Walk away
        </button>
      </div>

      {stake && (
        <canvas
          ref={canvas}
          width={CUPS_W}
          height={CUPS_H}
          onPointerDown={onCanvas}
          data-ocid="quest.forum.cups_canvas"
          className="block w-full max-w-[768px] touch-none rounded-lg border border-white/20"
          style={{ imageRendering: "pixelated", aspectRatio: `${CUPS_W} / ${CUPS_H}` }}
          role="img"
          aria-label="Tmin shuffles three cups on his table. Tap the cup you think hides the ball."
        />
      )}

      <div className="w-full max-w-[768px] space-y-2">
        <p className="text-sm leading-relaxed" aria-live="polite">
          {line}
        </p>
        {stake && !result && <p className="text-xs text-white/60">On the table: {stake.label}</p>}

        {!stake && choices.length > 0 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {choices.map((c) => (
              <button key={c.item} type="button" onClick={() => setStake(c)} data-ocid="quest.forum.cups_stake" className={`${btnGold} text-left`}>
                {c.label}
              </button>
            ))}
          </div>
        )}

        {stake && phase === "pick" && !result && (
          <div className="flex flex-wrap gap-2">
            {["Left cup", "Middle cup", "Right cup"].map((label, i) => (
              <button key={label} type="button" onClick={() => pickSlot(i)} data-ocid={`quest.forum.cups_pick.${i + 1}`} className={btnGold}>
                {label}
              </button>
            ))}
          </div>
        )}

        {result && (
          <>
            <div className={note}>
              {result.won ? (
                <>
                  <p>You keep {result.label}.</p>
                  {result.reward && <p className="mt-1">And you win: {rewardText(result.reward)}.</p>}
                </>
              ) : (
                <p>{result.label} is gone: Tmin keeps it.</p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setStake(null);
                  setResult(null);
                }}
                data-ocid="quest.forum.cups_again"
                className={btnGold}
              >
                Play again
              </button>
              <button type="button" onClick={onClose} data-ocid="quest.forum.cups_done" className={btn}>
                Walk away
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
