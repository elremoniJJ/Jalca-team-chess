import { useEffect, useMemo, useRef, useState } from "react";
import { Typed } from "./Typewriter";
import { SPELLS } from "../lib/quest/boss/jalca";
import { type PlayerSpell, spellFromDef, subaoVeSpell } from "../lib/quest/boss/player-spells";
import { SPRITES } from "../lib/sprites";
import { TIER_NAMES } from "../lib/quest/quiz";

interface QuestCyclopsProps {
  /** Spells already taken from the cyclops (by name). */
  taken: PlayerSpell[];
  onTake: (spell: PlayerSpell) => void;
  onDrop: (name: string) => void;
  onClose: () => void;
  /** Beaten in a fight, he is impressed: no secret is asked for. */
  impressed?: boolean;
}

/** What the player has to type to be let in. */
const SECRET = "eye do";

const clean = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * The cyclops of the mountain: a tester's friend. He asks for the secret
 * ("eye do"), then lets the player pick any spell for the coming fight. The
 * spells are lost like every other: on death, robbery or the next level.
 */
export function QuestCyclops({ taken, onTake, onDrop, onClose, impressed = false }: QuestCyclopsProps) {
  const [phase, setPhase] = useState<"ask" | "list">(taken.length > 0 || impressed ? "list" : "ask");
  const [text, setText] = useState("");
  const [wrong, setWrong] = useState(false);
  const portrait = useRef<HTMLCanvasElement | null>(null);
  const root = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const cv = portrait.current;
    const ctx = cv?.getContext("2d");
    const def = SPRITES.cyclops;
    if (!cv || !ctx || !def) return;
    ctx.clearRect(0, 0, cv.width, cv.height);
    const k = Math.floor(cv.width / 16);
    const ox = Math.floor((cv.width - 14 * k) / 2);
    def.rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const col = def.pal[row[x]];
        if (!col || row[x] === ".") continue;
        ctx.fillStyle = col;
        ctx.fillRect(ox + x * k, y * k, k, k);
      }
    });
  }, []);
  useEffect(() => {
    root.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, [phase]);

  const all = useMemo(
    () => [
      subaoVeSpell(4),
      ...SPELLS.map((d) => spellFromDef(d)),
    ],
    [],
  );
  const has = (n: string) => taken.some((t) => t.name === n);

  const submit = () => {
    if (clean(text) === SECRET) {
      setWrong(false);
      setPhase("list");
    } else {
      setWrong(true);
    }
  };

  return (
    <div
      ref={root}
      className="space-y-3 rounded-lg border border-border bg-card px-3 py-3"
      data-ocid="quest.cyclops"
    >
      <div className="flex items-center gap-3">
        <canvas
          ref={portrait}
          width={64}
          height={64}
          className="size-16 rounded border border-border"
          style={{ imageRendering: "pixelated" }}
          aria-hidden="true"
        />
        <p className="font-medium">Cyclops</p>
      </div>

      {phase === "ask" && (
        <div className="space-y-2">
          <Typed><p>Do you know the secret?</p></Typed>
          <input
            type="text"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setWrong(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
            }}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-label="Type the secret"
            data-ocid="quest.cyclops_input"
            className="w-full rounded-lg border border-border bg-background px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ring"
          />
          {wrong && (
            <p className="text-xs text-muted-foreground" data-ocid="quest.cyclops_wrong">
              Hmm. That is not the secret.
            </p>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={submit}
              data-ocid="quest.cyclops_say"
              className="rounded-lg border border-border bg-background px-3 py-1.5 hover:bg-muted/60"
            >
              Say it
            </button>
            <button
              type="button"
              onClick={onClose}
              data-ocid="quest.cyclops_leave"
              className="rounded-lg border border-border bg-background px-3 py-1.5 hover:bg-muted/60"
            >
              Walk away
            </button>
          </div>
        </div>
      )}

      {phase === "list" && (
        <div className="space-y-2">
          <Typed><p>Okay. Tap a spell to take it. Tap it again to give it back.</p></Typed>
          <p className="text-xs text-muted-foreground" data-ocid="quest.cyclops_count">
            Taken: {taken.length}. They are lost if you die, are robbed, or move to the
            next level.
          </p>
          <ul
            className="max-h-72 space-y-1 overflow-y-auto rounded-lg border border-border p-1"
            data-ocid="quest.cyclops_list"
          >
            {all.map((s) => {
              const on = has(s.name);
              const label = s.shield
                ? "Shield"
                : `${s.def?.kind === "kill" ? "Kill" : s.def?.kind === "summon" ? "Summon" : s.def?.kind === "elemental" ? "Elemental" : "Hex"} · ${TIER_NAMES[Math.max(0, (s.def?.level ?? 1) - 1)]}`;
              return (
                <li key={s.name}>
                  <button
                    type="button"
                    onClick={() => (on ? onDrop(s.name) : onTake(s))}
                    aria-pressed={on}
                    data-ocid={`quest.cyclops_spell.${s.name}`}
                    className={`w-full rounded-md border px-2 py-1.5 text-left text-xs ${
                      on
                        ? "border-primary bg-emerald-500/15"
                        : "border-border bg-background hover:bg-muted/60"
                    }`}
                  >
                    <span className="font-medium">
                      {on ? "✓ " : ""}
                      {s.name}
                    </span>{" "}
                    <span className="text-muted-foreground">({label})</span>
                    <br />
                    <span className="text-muted-foreground">{s.blurb}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onClick={onClose}
            data-ocid="quest.cyclops_done"
            className="rounded-lg border border-border bg-background px-3 py-1.5 hover:bg-muted/60"
          >
            Done
          </button>
        </div>
      )}
    </div>
  );
}
