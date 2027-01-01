import type { PlayerSpell } from "../boss/player-spells";

/**
 * Spells of the player's book that were cast in a game are spent: the ghost town listens here and takes them out
 * of the account. If nothing listens, nothing is spent.
 */
let sink: ((spent: PlayerSpell[]) => void) | null = null;
export function setSpendSink(fn: ((spent: PlayerSpell[]) => void) | null) {
  sink = fn;
}
export function spendSpells(spent: PlayerSpell[]) {
  if (spent.length > 0) sink?.(spent);
}
