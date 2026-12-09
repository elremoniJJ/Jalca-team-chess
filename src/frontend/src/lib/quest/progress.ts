/**
 * Quest progress kept in the browser (localStorage). A later stage adds
 * saving to the signed-in account; guests always use this store.
 */
import type { HeldSpell } from "./engine";

export interface LevelProgress {
  /** Which of the six sprites the player has finished talking to. */
  met: boolean[];
  /** Spells in hand for the current attempt of this level. */
  held: HeldSpell[];
}

interface Stored {
  v: 1;
  levels: Record<string, LevelProgress>;
}

export const PROGRESS_KEY = "jalca-quest-progress-v1";

function emptyLevel(): LevelProgress {
  return { met: [false, false, false, false, false, false], held: [] };
}

function readAll(): Stored {
  try {
    if (typeof window === "undefined") return { v: 1, levels: {} };
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { v: 1, levels: {} };
    const parsed = JSON.parse(raw) as Stored;
    if (parsed && parsed.v === 1 && typeof parsed.levels === "object") {
      return parsed;
    }
  } catch {
    // Fall through to an empty store.
  }
  return { v: 1, levels: {} };
}

export function readLevelProgress(level: number): LevelProgress {
  const found = readAll().levels[String(level)];
  if (!found || !Array.isArray(found.met) || found.met.length !== 6) {
    return emptyLevel();
  }
  return {
    met: found.met.map(Boolean),
    held: Array.isArray(found.held) ? found.held : [],
  };
}

export function writeLevelProgress(level: number, p: LevelProgress): void {
  try {
    if (typeof window === "undefined") return;
    const all = readAll();
    all.levels[String(level)] = p;
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(all));
  } catch {
    // Storage unavailable: progress simply is not remembered.
  }
}

export function clearLevelProgress(level: number): void {
  writeLevelProgress(level, emptyLevel());
}
