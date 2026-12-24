import { useEffect, useRef, useState } from "react";

/**
 * Visuals for the three Hex fear spells (Noisa 1 turn, Runray 2, Tin Twung 3).
 * Pure CSS: frightened pieces shake harder the more turns of fear are left,
 * sweat drops and a cold halo sit on them, the squares they may not enter are
 * hatched, and a purple ripple plays when a fear spell lands.
 */
export const FEAR_SPELL_NAMES = ["", "Noisa", "Runray", "Tin Twung"];

/** Extra class names for a frightened piece (turns left 1..3 = faint..violent). */
export function fearClass(turns: number): string {
  return turns > 0 ? ` piece-afraid piece-afraid-${Math.min(3, turns)}` : "";
}

/** Sweat drops and a cold halo drawn over a frightened piece. */
export function FearDrops({ turns }: { turns: number }) {
  return (
    <span
      className={`afraid-drops afraid-l${Math.min(3, Math.max(1, turns))} pointer-events-none absolute inset-0 z-20`}
      aria-hidden="true"
    >
      <i />
      <i />
    </span>
  );
}

/** The line above the board: who cannot move forward, and for how long. */
export function FearBanner({ lines }: { lines: { who: string; turns: number }[] }) {
  const active = lines.filter((l) => l.turns > 0);
  if (active.length === 0) return null;
  return (
    <div className="fear-banner" role="status" data-ocid="fear.banner">
      {active.map((l) => (
        <p key={l.who}>
          {"\u{1F47B}"} Fear: {l.who} cannot move forward for {l.turns} more{" "}
          {l.turns === 1 ? "turn" : "turns"}
        </p>
      ))}
    </div>
  );
}

/**
 * Plays a flash when either side's fear goes up (a fear spell landed).
 * `a` and `b` are the turns left for the two sides; labels name them.
 */
export function useFearFlash(a: number, b: number, labelA: string, labelB: string) {
  const prev = useRef({ a: 0, b: 0 });
  const [flash, setFlash] = useState<{ id: number; text: string } | null>(null);
  useEffect(() => {
    const p = prev.current;
    let hit: { turns: number; who: string } | null = null;
    if (a > p.a) hit = { turns: a, who: labelA };
    else if (b > p.b) hit = { turns: b, who: labelB };
    prev.current = { a, b };
    if (!hit) return;
    const name = FEAR_SPELL_NAMES[Math.min(3, hit.turns)] ?? "Fear";
    const id = Date.now();
    setFlash({ id, text: `${name}! ${hit.who} ${hit.who === "You" ? "are" : "is"} afraid` });
    const t = window.setTimeout(() => setFlash((f) => (f && f.id === id ? null : f)), 1600);
    return () => window.clearTimeout(t);
  }, [a, b, labelA, labelB]);
  return flash;
}

export function FearFlash({ flash }: { flash: { id: number; text: string } | null }) {
  if (!flash) return null;
  return (
    <div key={flash.id} className="fear-flash pointer-events-none absolute inset-0 z-30" aria-hidden="true">
      <span className="fear-flash-ring" />
      <span className="fear-flash-text">{flash.text}</span>
    </div>
  );
}
