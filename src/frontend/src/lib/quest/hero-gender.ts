/** Which hero the player plays Quest mode as: kept in this browser. Male is the default. */
export type HeroGender = "male" | "female";
const KEY = "jalca-quest-hero";
let cached: HeroGender | null = null;

export function readHeroGender(): HeroGender {
  if (cached) return cached;
  let v: HeroGender = "male";
  try {
    if (localStorage.getItem(KEY) === "female") v = "female";
  } catch {
    // Storage may be blocked: stay with the default.
  }
  cached = v;
  return v;
}

export function writeHeroGender(g: HeroGender) {
  cached = g;
  try {
    localStorage.setItem(KEY, g);
  } catch {
    // Not saved, but this visit still uses the choice.
  }
}

export function heroIsFemale(): boolean {
  return readHeroGender() === "female";
}

/** Picks the wording for the hero: `he` for the male hero, `she` for the female one. */
export function heroWord<T>(he: T, she: T): T {
  return heroIsFemale() ? she : he;
}
