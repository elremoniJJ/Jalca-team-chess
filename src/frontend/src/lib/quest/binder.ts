/**
 * The spell-binder: every spell the player has earned, kept from level to level (in this browser) until it is
 * cast in a spell chess game or taken by a thief or guard. A spell is the villager who gave it (1-6), the level
 * that villager lives on, and its tier.
 */
import type { HeldSpell } from "./engine";

const KEY = "jalca-quest-binder";
const BAG_KEY = "jalca-quest-bag";

/** The spells the player keeps: every spell earned so far. Bad or missing data gives an empty binder. */
export function loadBinder(): HeldSpell[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as unknown;
    if (!Array.isArray(list)) return [];
    const out: HeldSpell[] = [];
    for (const v of list) {
      const s = v as Partial<HeldSpell>;
      if (
        typeof s.sprite === "number" &&
        typeof s.tier === "number" &&
        typeof s.lv === "number" &&
        s.sprite >= 1 &&
        s.sprite <= 6 &&
        s.tier >= 0 &&
        s.tier <= 4 &&
        s.lv >= 1 &&
        s.lv <= 6
      ) {
        out.push({ sprite: s.sprite, tier: s.tier, lv: s.lv });
      }
    }
    return out;
  } catch {
    return [];
  }
}

export function saveBinder(held: HeldSpell[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(held.filter((h) => h.lv !== undefined)));
  } catch {
    // Not saved: the spells still last for this visit.
  }
}

/** Has the wizard given the player the bag (with the spell-binder in it)? */
export function hasBag(): boolean {
  try {
    return localStorage.getItem(BAG_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeBagGiven(): void {
  try {
    localStorage.setItem(BAG_KEY, "1");
  } catch {
    // Not saved: the bag is still in hand for this visit.
  }
}

/** The spell a villager's line gives: the one a given (level, sprite) holds, if any. */
export const spellOf = (held: HeldSpell[], lv: number, sprite: number): HeldSpell | undefined =>
  held.find((h) => h.sprite === sprite && (h.lv ?? lv) === lv);
