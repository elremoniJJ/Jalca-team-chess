/**
 * Jalca bot difficulty tiers. The names and short letters match the backend
 * (bot-spells.mo): the roster shows "Easy Peon Jalca", and tight places show
 * the short form "E Peon Jalca". Slain counts come as 24 numbers: slot =
 * tier * 6 + persona (an older list of six counts is all Easy).
 */
export const BOT_TIERS = [
  { name: "Easy", short: "E", blurb: "Casts a spell every 3rd turn, up to Skilled spells: at most 2 summons and 2 Necromancy spells. No Subao Ve." },
  { name: "Tricky", short: "T", blurb: "Casts a spell every 3rd turn, up to Advanced spells. No Subao Ve." },
  { name: "Challenging", short: "C", blurb: "Casts a spell every 2nd turn, up to Mastery spells. No Subao Ve." },
  { name: "Nightmarish", short: "N", blurb: "Casts every 2nd turn, any spell, and opens with a Subao Ve shield." },
] as const;

export const BOT_PERSONA_BLURBS = [
  "Unchained: no limits on the spells he may cast at his level.",
  "A knight. His own spells: Hipsy Titam and Chila Cao.",
  "A rook. His own spells: Cuoclot Sac Wonmuc Rook and Bamburgh.",
  "A bishop. His own spells: Lazarus and Handom Zitie Zumuc.",
  "A queen. His own spells: Anne Boleyn and Newkai Dodan.",
  "A pawn. His own spells: Thayma and Bendika.",
] as const;

const PERSONA_NAMES = [
  "Jalca unchained",
  "Sir Jalca",
  "Juggernaut Jalca",
  "Saint Jalca",
  "Lady Jalca",
  "Peon Jalca",
];

/** Split a roster name such as "Tricky Sir Jalca" or "T Sir Jalca" (or the old
 * "Sir Jalca") into its tier index and persona index; null for anyone else. */
export function parseBotName(name: string): { tier: number; persona: number } | null {
  for (let persona = 0; persona < PERSONA_NAMES.length; persona++) {
    const p = PERSONA_NAMES[persona];
    if (name === p) return { tier: 0, persona };
    if (name.endsWith(` ${p}`)) {
      const prefix = name.slice(0, name.length - p.length - 1);
      const tier = BOT_TIERS.findIndex((t) => t.name === prefix || t.short === prefix);
      if (tier >= 0) return { tier, persona };
    }
  }
  return null;
}

/** The short form for tight places: "N Juggernaut Jalca". */
export function botShortLabel(name: string): string {
  const parts = parseBotName(name);
  if (!parts) return name;
  return `${BOT_TIERS[parts.tier].short} ${PERSONA_NAMES[parts.persona]}`;
}

/** For each persona (0..5), the highest tier beaten (0..3), or -1 if never. */
export function bestTierBeaten(counts: number[] | undefined): number[] {
  const best = [-1, -1, -1, -1, -1, -1];
  if (!counts) return best;
  counts.forEach((n, i) => {
    if (n > 0) {
      const persona = i % 6;
      const tier = Math.min(3, Math.floor(i / 6));
      if (tier > best[persona]) best[persona] = tier;
    }
  });
  return best;
}
