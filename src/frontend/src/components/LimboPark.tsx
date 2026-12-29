import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { chooseOldManMove } from "../lib/quest/boss/old-man";
import type { Persona } from "../lib/quest/boss/jalca";
import { SPELLS } from "../lib/quest/boss/jalca";
import { type PlayerSpell, spellFromDef, subaoVeSpell } from "../lib/quest/boss/player-spells";
import { LEVELS, POOL, type School, rewardPerk } from "../lib/quest/forum/rewards";
import { QuestBoss, type FightConfig } from "./QuestBoss";
import type { BossSceneButton } from "./QuestBossScene";
import type { BossSceneId } from "../lib/quest/boss-art";

/** How many spells each side takes into the practice game. */
export const PRACTICE_SPELLS = 7;

interface Choice {
  key: string;
  label: string;
  group: string;
  spell: () => PlayerSpell;
}

const SCHOOL_ORDER: School[] = ["Necromancy", "Conjuring", "Elemental", "Hex"];

function allChoices(): Choice[] {
  const out: Choice[] = [];
  for (const school of SCHOOL_ORDER) {
    for (const lv of LEVELS) {
      for (const p of POOL.filter((x) => x.school === school && x.level === lv)) {
        const def = SPELLS.find((d) => d.name === p.name);
        if (def) out.push({ key: `fs-${p.name}`, label: p.name, group: `${school} · ${lv}`, spell: () => spellFromDef(def) });
      }
    }
  }
  for (const power of [2, 3, 4, 5, 6]) out.push({ key: `shield-${power}`, label: `Subao Ve (power ${power})`, group: "Shields", spell: () => subaoVeSpell(power) });
  return out;
}

/** The perk-style item for a spell the player keeps ("fs-..."), the same names the ghost town rewards use. */
export function keepItem(sp: PlayerSpell): string | null {
  if (sp.shield !== undefined) return rewardPerk({ kind: "shield", power: sp.shield });
  const p = POOL.find((x) => x.name === sp.name);
  return p ? rewardPerk({ kind: "spell", name: p.name, school: p.school, level: p.level }) : null;
}
const slug = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** The player picks the seven spells that both of them will play with. */
export function SpellPicker({ onStart, onCancel }: { onStart: (picked: PlayerSpell[]) => void; onCancel: () => void }) {
  const choices = useMemo(allChoices, []);
  const [sel, setSel] = useState<string[]>([]);
  const groups = useMemo(() => {
    const m = new Map<string, Choice[]>();
    for (const c of choices) m.set(c.group, [...(m.get(c.group) ?? []), c]);
    return [...m.entries()];
  }, [choices]);
  const toggle = (k: string) => setSel((s) => (s.includes(k) ? s.filter((x) => x !== k) : s.length >= PRACTICE_SPELLS ? s : [...s, k]));
  return createPortal(
    <div className="fixed inset-0 z-[100] flex flex-col bg-background text-foreground" data-ocid="quest.limbo.picker">
      <div className="border-b border-border px-4 py-3">
        <h2 className="window-heading text-lg font-semibold">Choose {PRACTICE_SPELLS} spells</h2>
        <p className="text-sm text-muted-foreground">The old man takes the same seven. Chosen: {sel.length} of {PRACTICE_SPELLS}.</p>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-3">
        {groups.map(([g, list]) => (
          <section key={g} className="mb-3">
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{g}</h3>
            <div className="flex flex-wrap gap-2">
              {list.map((c) => {
                const on = sel.includes(c.key);
                return (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => toggle(c.key)}
                    aria-pressed={on}
                    data-ocid={`quest.limbo.pick.${slug(c.label)}`}
                    className={`rounded-lg border px-3 py-2 text-sm ${on ? "border-amber-300 bg-amber-300/20 font-semibold" : "border-border hover:bg-muted/60"}`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      <div className="flex gap-2 border-t border-border px-4 py-3">
        <button type="button" onClick={onCancel} data-ocid="quest.limbo.pick_cancel" className="flex-1 rounded-lg border border-border px-3 py-2 hover:bg-muted/60">
          Not now
        </button>
        <button
          type="button"
          disabled={sel.length !== PRACTICE_SPELLS}
          onClick={() => onStart(sel.map((k) => choices.find((c) => c.key === k)).filter((c): c is Choice => !!c).map((c) => c.spell()))}
          data-ocid="quest.limbo.pick_start"
          className="flex-1 rounded-lg bg-primary px-3 py-2 text-primary-foreground disabled:opacity-50"
        >
          Start the game
        </button>
      </div>
    </div>,
    document.body,
  );
}

const OLD_MAN: Persona = { name: "Old man", kill: null, summon: "Thayma", unchained: false };

function AutoPlay({ buttons }: { buttons: BossSceneButton[] }) {
  useEffect(() => {
    buttons.find((b) => b.primary)?.onClick();
    // biome-ignore lint/correctness/useExhaustiveDependencies: once, when the scene opens
  }, []);
  return null;
}

function EndPanel({ id, onFinish }: { id: BossSceneId; onFinish: () => void }) {
  const text = id === "win" ? "Checkmate. Well played, young one." : id === "draw" ? "A draw. Not bad at all." : "Checkmate. Better luck next time.";
  const [peek, setPeek] = useState(false);
  if (peek) {
    // The result is put aside so the game can be looked through with the Back and Forward buttons under the board.
    return createPortal(
      <div className="fixed inset-x-0 top-0 z-[110] flex items-center justify-between gap-2 bg-black/85 px-3 py-2 text-stone-100" data-ocid="quest.limbo.fight_peek">
        <span className="text-sm">Looking through the game</span>
        <button type="button" onClick={onFinish} data-ocid="quest.limbo.fight_continue" className="rounded-lg bg-primary px-4 py-1.5 text-primary-foreground">
          Continue
        </button>
      </div>,
      document.body,
    );
  }
  return createPortal(
    <div className="fixed inset-0 z-[110] flex flex-col items-center justify-center gap-4 bg-black/85 p-6 text-center text-stone-100" data-ocid="quest.limbo.fight_end">
      <p className="text-xl font-semibold">{id === "resign" ? "You resign. The old man nods kindly." : text}</p>
      <div className="flex gap-3">
        {id !== "resign" && (
          <button type="button" onClick={() => setPeek(true)} data-ocid="quest.limbo.fight_review" className="rounded-lg border border-stone-400 px-5 py-2">
            Look through the game
          </button>
        )}
        <button type="button" onClick={onFinish} data-ocid="quest.limbo.fight_continue" className="rounded-lg bg-primary px-5 py-2 text-primary-foreground">
          Continue
        </button>
      </div>
    </div>,
    document.body,
  );
}

/** The practice game: the player and the old man, the same seven spells each, and a single game. */
export function ParkFight({ spells, onFinish }: { spells: PlayerSpell[]; onFinish: (result: "won" | "lost" | "draw", unused: PlayerSpell[]) => void }) {
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const done = useMemo(() => ({ result: "lost" as "won" | "lost" | "draw", unused: [] as PlayerSpell[] }), []);
  const fight: FightConfig = useMemo(
    () => ({
      bots: [OLD_MAN],
      tier: "easy",
      extraSpells: spells,
      botSpells: spells.map((s) => ({ ...s })),
      single: true,
      botMove: (g) => chooseOldManMove(g, Math.random),
      sprite: "quest-oldman",
      onEnd: (r, unused) => {
        done.result = r;
        done.unused = unused;
      },
      scene: (id, buttons) => (id === "start" ? <AutoPlay buttons={buttons} /> : <EndPanel id={id} onFinish={() => finishRef.current(id === "resign" ? "lost" : done.result, id === "win" ? done.unused : [])} />),
    }),
    [spells, done],
  );
  return createPortal(
    <div className="fixed inset-0 z-[96] overflow-y-auto bg-background text-foreground" data-ocid="quest.limbo.fight">
      <div className="mx-auto max-w-xl p-2">
        <QuestBoss level={1} held={[]} fight={fight} onWin={() => finishRef.current("won", done.unused)} onLeave={() => finishRef.current("lost", [])} />
      </div>
    </div>,
    document.body,
  );
}
