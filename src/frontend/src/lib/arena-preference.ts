/**
 * Remembers whether the player last chose Quest mode or the Battle arena on
 * the login page. Stored in localStorage; never throws.
 */
export type ArenaChoice = "battle" | "quest";
export const ARENA_PREF_KEY = "jalca-arena-pref";

export function readArenaPref(): ArenaChoice {
  try {
    if (typeof window === "undefined") return "battle";
    const raw = window.localStorage.getItem(ARENA_PREF_KEY);
    return raw === "quest" ? "quest" : "battle";
  } catch {
    return "battle";
  }
}

export function writeArenaPref(value: ArenaChoice): void {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(ARENA_PREF_KEY, value);
  } catch {
    // Storage unavailable: the choice simply is not remembered.
  }
}
