/**
 * Remembers that the player has seen the Quest introduction, so it plays only
 * once per browser. Stored in localStorage; never throws.
 */
export const INTRO_SEEN_KEY = "jalca-quest-intro-seen-v1";

export function readIntroSeen(): boolean {
  try {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(INTRO_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeIntroSeen(): void {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(INTRO_SEEN_KEY, "1");
  } catch {
    // Storage unavailable: the introduction simply plays again next time.
  }
}
