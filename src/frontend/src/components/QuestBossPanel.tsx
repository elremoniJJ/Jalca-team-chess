import { Check, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { heroIsFemale } from "../lib/quest/hero-gender";
import type { SpriteReaction } from "./Sprite";
import { PieceType, Team } from "../backend";
import { PIECE_VALUE, type Pc } from "../lib/quest/boss/chess";
import { MedievalPiece } from "./MedievalPieces";
import { Sprite } from "./Sprite";
import { Scroll, type ScrollPage } from "./QuestBinder";
import { spellImageFor } from "./WalletConnectionWindow";

/**
 * The tabbed window under the board in a boss fight. It follows the arena's
 * panel (Spells, Players, Captured) so players get to know the arena before
 * they reach it. There is no Internet Identity or wallet choice here: the
 * spells on offer are the ones the player collected during the level.
 */

/** One spell that was cast in this fight. A cross means Subao Ve stopped it. */
export interface CastEntry {
  who: "White" | "Black";
  name: string;
  landed: boolean;
}

/** A spell the player can still cast. */
export interface PanelSpell {
  /** Index in the player's own list; passed back to onCast. */
  index: number;
  name: string;
  tierName: string;
  blurb: string;
  disabled: boolean;
  /** Shown as a tooltip, e.g. when there is nothing to aim at. */
  hint?: string;
}

/** An instrument: like a spell that never runs out, but with its own state. */
export interface PanelInstrument {
  id: "dancer" | "horn";
  name: string;
  blurb: string;
  /** "ready" can be used; "working" is doing its job; "exhausted" is spent for this game; "idle" has nothing to do now. */
  status: "ready" | "working" | "exhausted" | "idle";
  disabled: boolean;
  hint?: string;
  onUse: () => void;
}

interface QuestBossPanelProps {
  bossName: string;
  /** The boss's pixel sprite id, e.g. "bot-peon". */
  bossSprite: string;
  casts: CastEntry[];
  /** Power of the player's Subao Ve shield. */
  shield: number;
  spells: PanelSpell[];
  instruments?: PanelInstrument[];
  onCast: (index: number) => void;
  turn: "White" | "Black";
  thinking: boolean;
  finished: boolean;
  /** Boss pieces the player took. */
  takenByYou: Pc[];
  /** The player's pieces the boss took. */
  takenByBoss: Pc[];
  /** A computer friend on the player's team (ZackDS), and whether it is their move. */
  allyName?: string;
  allySprite?: string;
  /** Whose move it is, when there is an ally. */
  moveMaker?: string | null;
}

type Tab = "spells" | "players" | "captured";
const TABS: Array<{ key: Tab; label: string }> = [
  { key: "spells", label: "Spells" },
  { key: "players", label: "Players" },
  { key: "captured", label: "Captured" },
];

export function QuestBossPanel(props: QuestBossPanelProps) {
  const [active, setActive] = useState<Tab>("spells");
  return (
    <div
      data-ocid="quest.boss_panel"
      className="flex w-full flex-col rounded-md border border-border bg-card"
    >
      <div
        role="tablist"
        aria-label="Fight panels"
        className="grid w-full grid-cols-3 border-b border-border px-2"
      >
        {TABS.map((tab) => {
          const on = active === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              id={`quest-boss-tab-${tab.key}`}
              aria-selected={on}
              aria-controls={`quest-boss-tabpanel-${tab.key}`}
              data-ocid={`quest.boss_panel.tab.${tab.key}`}
              onClick={() => setActive(tab.key)}
              className={`-mb-px border-b-2 px-1 py-2 text-center text-xs font-semibold uppercase tracking-wide focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset ${
                on
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <div
        id={`quest-boss-tabpanel-${active}`}
        role="tabpanel"
        aria-labelledby={`quest-boss-tab-${active}`}
        data-ocid="quest.boss_panel.content"
        className="h-[18rem] min-h-0 overflow-y-auto"
      >
        {active === "spells" && <SpellsTab {...props} />}
        {active === "players" && <PlayersTab {...props} />}
        {active === "captured" && <CapturedTab {...props} />}
      </div>
    </div>
  );
}

function TeamWindow({
  team,
  title,
  casts,
  shield,
}: {
  team: "White" | "Black";
  title: string;
  casts: CastEntry[];
  shield: number;
}) {
  const white = team === "White";
  const key = white ? "white" : "black";
  return (
    <div data-ocid={`quest.boss_panel.team.${key}`} className="window-card flex flex-col">
      <div
        className={`flex items-center gap-2 border-b border-border px-3 py-2 ${
          white ? "team-white" : "team-black"
        }`}
      >
        <span className="window-heading truncate text-xs font-semibold uppercase tracking-wide">
          {title}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2 p-2">
        <div className={`flex min-h-0 min-w-0 flex-col gap-1.5 ${white ? "" : "order-2"}`}>
          <h4 className="text-[0.65rem] font-semibold uppercase tracking-wide text-muted-foreground">
            Spells cast
          </h4>
          <ul
            data-ocid={`quest.boss_panel.team.${key}.list`}
            className="flex max-h-32 min-h-0 flex-col gap-1.5 overflow-y-auto"
          >
            {casts.map((c, i) => (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: the log only grows
                key={i}
                data-ocid={`quest.boss_panel.team.${key}.item.${i + 1}`}
                className="flex min-w-0 items-center gap-1.5"
              >
                {c.landed ? (
                  <Check className="size-3.5 shrink-0 text-accent" aria-label="Successful cast" />
                ) : (
                  <X className="size-3.5 shrink-0 text-destructive" aria-label="Blocked by Subao Ve" />
                )}
                <span className="min-w-0 truncate text-xs font-semibold text-foreground" title={c.name}>
                  {c.name}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div
          data-ocid={`quest.boss_panel.team.${key}.subao_ve`}
          className={`flex min-w-0 flex-col items-center justify-center gap-1 ${white ? "order-2" : ""}`}
        >
          <span className="text-[0.65rem] font-semibold uppercase tracking-wide text-muted-foreground">
            Subao Ve
          </span>
          <span
            data-ocid={`quest.boss_panel.team.${key}.shield_total`}
            className="font-display text-lg font-bold text-foreground"
            aria-label={`${title} shield total`}
          >
            {shield}
          </span>
        </div>
      </div>
    </div>
  );
}

function SpellsTab({ bossName, casts, shield, spells, instruments, onCast }: QuestBossPanelProps) {
  const mine = casts.filter((c) => c.who === "White");
  const theirs = casts.filter((c) => c.who === "Black");
  return (
    <div className="flex flex-col gap-3 p-3" data-ocid="quest.boss_panel.spells">
      <div className="grid grid-cols-2 gap-2">
        <TeamWindow team="White" title="You" casts={mine} shield={shield} />
        <TeamWindow team="Black" title={bossName} casts={theirs} shield={0} />
      </div>
      {instruments && instruments.length > 0 && (
        <div className="flex flex-col gap-1.5" data-ocid="quest.boss_panel.instruments">
          <h4 className="text-[0.65rem] font-semibold uppercase tracking-wide text-muted-foreground">Your instruments: they never run out, and cost no turn</h4>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {instruments.map((ins) => (
              <button
                key={ins.id}
                type="button"
                disabled={ins.disabled}
                onClick={ins.onUse}
                title={ins.hint ?? ins.blurb}
                data-ocid={`quest.boss_fight.instrument.${ins.id}`}
                className="rounded-lg border border-fuchsia-400/50 px-2 py-2 text-left text-sm hover:bg-muted/60 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-medium">{ins.name}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[0.65rem] font-semibold uppercase ${
                      ins.status === "working" ? "bg-emerald-500/20 text-emerald-700" : ins.status === "exhausted" ? "bg-red-500/15 text-red-700" : ins.status === "idle" ? "bg-muted text-muted-foreground" : "bg-fuchsia-500/20 text-fuchsia-700"
                    }`}
                  >
                    {ins.status === "working" ? "working" : ins.status === "exhausted" ? "exhausted" : ins.status === "idle" ? "not needed" : "ready"}
                  </span>
                </span>
                <span className="block text-xs text-muted-foreground">{ins.blurb}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <h4 className="text-[0.65rem] font-semibold uppercase tracking-wide text-muted-foreground">
          Your spell-binder: one spell per turn, each once
        </h4>
        {spells.length === 0 ? (
          <p className="text-xs text-muted-foreground" data-ocid="quest.boss_panel.no_spells">
            No spells left.
          </p>
        ) : (
          <FightBinder spells={spells} onCast={onCast} />
        )}
      </div>
    </div>
  );
}

/**
 * The spell-binder in the fight: the same leather book and aged scrolls as in the bag, one scroll per page, turned
 * with the arrows. Casting burns the scroll up.
 */
export function FightBinder({ spells, onCast, practice = false }: { spells: PanelSpell[]; onCast: (index: number) => void; /** Practice scrolls are not used up. */ practice?: boolean }) {
  const [i, setI] = useState(0);
  const [ghost, setGhost] = useState<ScrollPage | null>(null);
  const n = spells.length;
  useEffect(() => {
    if (i > n - 1) setI(Math.max(0, n - 1));
  }, [n, i]);
  const sp = spells[Math.min(i, n - 1)];
  const pageOf = (x: PanelSpell): ScrollPage => ({ name: x.name, image: spellImageFor(x.name), blurb: `${x.tierName}: ${x.blurb}` });
  const arrow = "flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-[#c7a26a] bg-black/25 text-xl text-[#f1dcae] disabled:opacity-30";
  return (
    <div
      className="rounded-xl border-4 border-[#3b2412] p-2"
      style={{ background: "linear-gradient(135deg,#6b4423,#4a2e16 55%,#5a3a1c)", boxShadow: "inset 0 0 0 2px #8a5a2a, inset 0 0 24px rgba(0,0,0,.5)" }}
      data-ocid="quest.boss_panel.binder"
    >
      <div className="flex items-center gap-1">
        <button type="button" aria-label="Previous scroll" disabled={i <= 0 || !!ghost} onClick={() => setI(i - 1)} data-ocid="quest.boss_panel.binder.prev" className={arrow}>
          ◀
        </button>
        <div className="min-w-0 flex-1 py-1">
          {ghost ? (
            <Scroll key="ghost" page={ghost} burning onBurned={() => setGhost(null)} />
          ) : sp ? (
            <Scroll key={`${sp.index}-${sp.name}`} page={pageOf(sp)} />
          ) : null}
        </div>
        <button type="button" aria-label="Next scroll" disabled={i >= n - 1 || !!ghost} onClick={() => setI(i + 1)} data-ocid="quest.boss_panel.binder.next" className={arrow}>
          ▶
        </button>
      </div>
      <p className="mt-1 text-center text-xs text-[#f1dcae]">
        {Math.min(i, n - 1) + 1} of {n}
      </p>
      {sp && !ghost && (
        <button
          type="button"
          disabled={sp.disabled}
          title={sp.hint ?? sp.blurb}
          onClick={() => {
            if (!practice) setGhost(pageOf(sp));
            onCast(sp.index);
          }}
          data-ocid={`quest.boss_fight.spell.${sp.index + 1}`}
          className="mt-2 w-full rounded-lg border-2 border-[#c7a26a] bg-[#3b2412] px-3 py-2 text-sm font-semibold text-[#f1dcae] hover:bg-[#4a2e16] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Cast {sp.name}
        </button>
      )}
      {sp?.disabled && sp.hint && !ghost && <p className="mt-1 text-center text-xs text-[#f1dcae]/80">{sp.hint}</p>}
    </div>
  );
}

type Reaction = { type: SpriteReaction; nonce: number } | null;

/** Which side just captured, or cast, so that the sprites can play the arena's moves. */
function useReactions(takenByYou: number, takenByBoss: number, casts: CastEntry[]): { White: Reaction; Black: Reaction } {
  const seen = useRef<{ y: number; b: number; c: number } | null>(null);
  const [r, setR] = useState<{ White: Reaction; Black: Reaction }>({ White: null, Black: null });
  useEffect(() => {
    if (seen.current === null) {
      seen.current = { y: takenByYou, b: takenByBoss, c: casts.length };
      return;
    }
    const was = seen.current;
    seen.current = { y: takenByYou, b: takenByBoss, c: casts.length };
    const nonce = Date.now();
    if (takenByYou > was.y) setR({ White: { type: "kill", nonce }, Black: { type: "lose", nonce } });
    else if (takenByBoss > was.b) setR({ White: { type: "lose", nonce }, Black: { type: "kill", nonce } });
    else if (casts.length > was.c) {
      const who = casts[casts.length - 1].who;
      setR((x) => ({ ...x, [who]: { type: "cast", nonce } }));
    }
    // A fresh game starts the counts again; the next change is news again.
    if (takenByYou < was.y || takenByBoss < was.b) setR({ White: null, Black: null });
  }, [takenByYou, takenByBoss, casts]);
  return r;
}

function PlayerCell({ name, sprite, tag, toMove, reaction, you, finished }: { name: string; sprite: string; tag?: string; toMove: boolean; reaction: Reaction; you?: boolean; finished: boolean }) {
  return (
    <li className="flex min-w-0 list-none flex-col items-center gap-1" data-ocid={`quest.boss_panel.player.${you ? "you" : name}`}>
      <span className={`flex w-full min-w-0 flex-col items-center gap-0.5 rounded-md px-1 py-1.5 text-center text-sm ${toMove && !finished ? "bg-accent/20 ring-1 ring-accent/50" : ""}`}>
        <span className="flex w-full justify-center" title={toMove ? "Move maker" : undefined}>
          <Sprite id={sprite} scale={4} mover={toMove && !finished} reaction={reaction} stale={finished} />
        </span>
        <span className="flex min-w-0 max-w-full flex-wrap items-center justify-center gap-1">
          <span className="max-w-full truncate font-medium">{name}</span>
          {tag && <span className="shrink-0 rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent-foreground">{tag}</span>}
          {toMove && !finished && <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide text-accent-foreground/80">to move</span>}
          {you && <span className="text-[10px] font-semibold uppercase tracking-wide text-accent">you</span>}
        </span>
      </span>
    </li>
  );
}

function PlayersTab({ bossName, bossSprite, turn, thinking, finished, allyName, allySprite, moveMaker, takenByYou, takenByBoss, casts }: QuestBossPanelProps) {
  const react = useReactions(takenByYou.length, takenByBoss.length, casts);
  const heroSprite = heroIsFemale() ? "quest-heroine" : "quest-hero";
  const youMove = allyName ? moveMaker === "You" : turn === "White" && !thinking;
  const allyMove = !!allyName && moveMaker === allyName;
  const bossMove = turn === "Black" || thinking;
  const section = (team: "White" | "Black", count: number, cells: React.ReactNode) => (
    <section className="min-w-0 flex-1 space-y-1">
      <div className={`flex w-full items-center justify-between rounded-md px-2 py-1 text-xs font-semibold uppercase tracking-wide ${team === "White" ? "team-white" : "team-black"}`}>
        <span>{team}</span>
        <span className="font-mono">{count}</span>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-x-1 gap-y-2">{cells}</ul>
    </section>
  );
  return (
    <div className="flex gap-2 p-3" data-ocid="quest.boss_panel.players">
      {section(
        "White",
        allyName ? 2 : 1,
        <>
          {allyName && <PlayerCell name={allyName} sprite={allySprite ?? "quest-zack"} tag="bot" toMove={allyMove} reaction={react.White} finished={finished} />}
          <PlayerCell name="You" sprite={heroSprite} toMove={youMove} reaction={react.White} you finished={finished} />
        </>,
      )}
      {section("Black", 1, <PlayerCell name={bossName} sprite={bossSprite} tag="bot" toMove={bossMove} reaction={react.Black} finished={finished} />)}
    </div>
  );
}

function worth(list: Pc[]): number {
  return list.reduce((n, p) => n + PIECE_VALUE[p.t], 0);
}

function PieceRow({ list, ocid }: { list: Pc[]; ocid: string }) {
  if (list.length === 0) {
    return <p className="text-xs text-muted-foreground">Nothing yet.</p>;
  }
  return (
    <ul className="flex flex-wrap gap-1" data-ocid={ocid}>
      {list.map((p, i) => (
        <li
          // biome-ignore lint/suspicious/noArrayIndexKey: the list only grows
          key={i}
          className="size-7"
        >
          <MedievalPiece pieceType={PieceType[p.t]} color={Team[p.c]} />
        </li>
      ))}
    </ul>
  );
}

function CapturedTab({ bossName, takenByYou, takenByBoss }: QuestBossPanelProps) {
  const diff = worth(takenByYou) - worth(takenByBoss);
  return (
    <div className="flex flex-col gap-3 p-3" data-ocid="quest.boss_panel.captured">
      <section className="flex flex-col gap-1.5">
        <h4 className="text-[0.65rem] font-semibold uppercase tracking-wide text-muted-foreground">
          You captured
        </h4>
        <PieceRow list={takenByYou} ocid="quest.boss_panel.captured.you" />
      </section>
      <section className="flex flex-col gap-1.5">
        <h4 className="text-[0.65rem] font-semibold uppercase tracking-wide text-muted-foreground">
          {bossName} captured
        </h4>
        <PieceRow list={takenByBoss} ocid="quest.boss_panel.captured.boss" />
      </section>
      <p className="text-xs text-muted-foreground" data-ocid="quest.boss_panel.captured.balance">
        {diff === 0
          ? "Pieces are even."
          : diff > 0
            ? `You are ahead by ${diff}.`
            : `${bossName} is ahead by ${-diff}.`}
      </p>
    </div>
  );
}
