/**
 * Lost gear. What a person gave the player can be asked for again at any time, once the player has beaten that person at
 * the highest level: Dionysus has the Orc horn, and Henry_Suso the torch, the hammer, the Waifu pillow and the stool.
 */
import { ITEM_INFO, type ItemId, itemState } from "../inventory";

export const GEAR: Record<string, ItemId[]> = {
  dionysus: ["horn"],
  henrysuso: ["torch", "hammer", "waifu", "chair"],
};

const earned = (owned: string[], id: ItemId): boolean => owned.includes(`fi-${id}`) || itemState(owned, id).gen > 0;

/** The things this person can hand back to the player: earned before, and not in the bag now. Empty before the highest level is beaten. */
export function gearOwed(owned: string[], npc: string): ItemId[] {
  const list = GEAR[npc];
  if (!list || !owned.includes(`fd-${npc}-4`)) return [];
  return list.filter((id) => earned(owned, id) && itemState(owned, id).where.at !== "bag");
}

export const gearNames = (ids: ItemId[]): string => {
  const n = ids.map((i) => ITEM_INFO[i].name.toLowerCase());
  return n.length <= 1 ? (n[0] ?? "") : `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`;
};

/** What the person says when handing gear back. */
export const GEAR_SAY: Record<string, (ids: ItemId[]) => string> = {
  dionysus: () => "Lost your Orc horn? Here, take it. A mate should never be without one. It never runs out, and it is still the best courage money can't buy.",
  henrysuso: (ids) => `Lost something of mine? Here: ${gearNames(ids)}. Try to hang on to them this time. Good wood does not grow on trees. Well. It does. But you know what I mean.`,
};
/** Said when nothing is missing. */
export const GEAR_NONE: Record<string, string> = {
  dionysus: "You already have your Orc horn. Look in your bag.",
  henrysuso: "You have everything of mine. Look in your bag.",
};
