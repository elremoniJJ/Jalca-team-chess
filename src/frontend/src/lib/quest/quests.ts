/**
 * The quests of the ghost town, as they appear on the quest list ("Redo quest" screen).
 *
 * A quest is finished when its errand has reached its last step. Redoing a quest takes out of the account's
 * perk list everything the quest wrote there: its steps ("fq-<person>-<n>") and the markers of the things it
 * handed out ("ib-/id-/ix-<item>-..." and "fi-<item>", "fi-wait-<item>"). Spells and shields the player won,
 * the signs they have read and the people they have met are not part of a quest and are kept.
 *
 * A quest can need other quests ("needs"). Redoing a quest also redoes every quest that needs it, because
 * those could not have been finished without it.
 */
import { ITEM_INFO, type ItemId, itemState } from "./inventory";
import { errandStep } from "./forum/errands";

export interface QuestDef {
  id: string;
  name: string;
  /** Who gives the quest. */
  giver: string;
  /** The person whose errand holds the steps ("fq-<npc>-<n>"). */
  npc: string;
  /** The step that counts as finished. */
  lastStep: number;
  /** Quests that must be finished before this one can be. */
  needs: string[];
  /** The things the quest hands out; they are taken back when it is redone. */
  items: ItemId[];
  /** Other perks the quest writes (like the dusks won in a row), by pattern. */
  extra?: RegExp;
  /** For quests that are not a plain errand: when the quest counts as finished. */
  done?: (perks: string[]) => boolean;
}

export const QUESTS: QuestDef[] = [
  {
    id: "cow-and-spoon",
    name: "Find cowlevel and Spoon",
    giver: "Dionysus",
    npc: "dionysus",
    lastStep: 4,
    needs: [],
    items: ["horn"],
  },
  {
    id: "henrys-waifu",
    name: "Henry's lost Waifu",
    giver: "Henry_Suso",
    npc: "henrysuso",
    lastStep: 5,
    needs: [],
    items: ["rope", "spikes", "hammer", "torch", "waifu", "chair"],
  },
  {
    id: "lorimers-peace",
    name: "Lorimer's peace and quiet",
    giver: "Lorimer",
    npc: "lorimer",
    lastStep: 4,
    needs: [],
    items: ["club", "bike"],
    extra: /^fu-/,
  },
  {
    id: "jerry-bears",
    name: "Jerry and the bears",
    giver: "Utregg",
    npc: "utregg",
    lastStep: 3,
    needs: [],
    items: [],
    extra: /^fq-jerry-/,
  },
  {
    id: "webtree-armillaria",
    name: "The Armillaria",
    giver: "WebTree",
    npc: "webtree",
    // Step 1: told to find Snassy. Step 2: through the gate. Step 3: has stood before the Armillaria (later updates).
    lastStep: 3,
    needs: [],
    items: [],
  },
  {
    id: "phasma-cards",
    name: "Phasma going to Solana",
    giver: "Phasma",
    npc: "phasma",
    // Steps 1-2: met, lantern taken. 3-5: cards found. 6-8: cards given. 9: hint, 10: card found in the boxa, 11: escaped, 12: Phasma has gone to Solana (over).
    lastStep: 12,
    needs: [],
    items: ["lantern", "doxa"],
  },
  {
    id: "henn-eggs",
    name: "Egg the Mayor's mansion",
    giver: "Henn91",
    npc: "henn",
    lastStep: 0,
    needs: [],
    items: [],
    extra: /^fe-(on|done|ok-.+|in-.+)$/,
    done: (perks) => perks.includes("fe-done"),
  },
  {
    id: "zackds-hook",
    name: "ZackDS's lost hook",
    giver: "ZackDS",
    npc: "zackds",
    lastStep: 0,
    needs: [],
    items: [],
    extra: /^(fe-zack-(on|done|rematch)|fz-(on|done|rematch))$/,
    done: (perks) => perks.includes("fe-zack-done") || perks.includes("fz-done"),
  },
];

export const questById = (id: string, list: QuestDef[] = QUESTS) => list.find((q) => q.id === id);

/** Whether the quest is finished (its box is ticked). */
export function questDone(q: QuestDef, perks: string[]): boolean {
  if (q.done) return q.done(perks);
  return errandStep(perks, q.npc) >= q.lastStep;
}

/** Whether some progress of the quest is stored, finished or not. */
export function questTouched(q: QuestDef, perks: string[]): boolean {
  return perks.some((p) => ownsPerk(q, p));
}

/** True for the perks that belong to the quest (its steps and the markers of its items). */
function ownsPerk(q: QuestDef, p: string): boolean {
  if (q.lastStep > 0 && new RegExp(`^fq-${q.npc}-\\d+$`).test(p)) return true;
  if (q.extra?.test(p)) return true;
  for (const it of q.items) {
    if (new RegExp(`^i[bdxeu]-${it}-\\d+(-.*)?$`).test(p)) return true;
    if (p === `fi-${it}` || p === `fi-wait-${it}`) return true;
  }
  return false;
}

/** The quests that need this one, directly or through others. */
export function dependents(id: string, list: QuestDef[] = QUESTS): QuestDef[] {
  const out: QuestDef[] = [];
  const seen = new Set<string>([id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const q of list) {
      if (seen.has(q.id)) continue;
      if (q.needs.some((n) => seen.has(n))) {
        seen.add(q.id);
        out.push(q);
        grew = true;
      }
    }
  }
  return out;
}

/** The quests that must be finished before this one (directly or through others). */
export function prerequisites(id: string, list: QuestDef[] = QUESTS): QuestDef[] {
  const out: QuestDef[] = [];
  const seen = new Set<string>();
  const visit = (qid: string) => {
    const q = questById(qid, list);
    if (!q) return;
    for (const n of q.needs) {
      if (seen.has(n)) continue;
      seen.add(n);
      const p = questById(n, list);
      if (p) out.push(p);
      visit(n);
    }
  };
  visit(id);
  return out;
}

/** Whether every quest this one needs is finished. */
export function questAvailable(q: QuestDef, perks: string[], list: QuestDef[] = QUESTS): boolean {
  return q.needs.every((n) => {
    const p = questById(n, list);
    return !p || questDone(p, perks);
  });
}

export interface RedoPlan {
  /** The quests that are redone: the one asked for, then those that need it and have progress. */
  quests: QuestDef[];
  /** The perks to take out of the account. */
  remove: string[];
  /** The things that are taken back from the bag and the ground. */
  items: ItemId[];
}

/** What redoing the quest takes away, given the player's perks. */
export function redoPlan(id: string, perks: string[], list: QuestDef[] = QUESTS): RedoPlan {
  const first = questById(id, list);
  if (!first) return { quests: [], remove: [], items: [] };
  const quests = [first, ...dependents(id, list).filter((q) => questTouched(q, perks))];
  const remove = perks.filter((p) => quests.some((q) => ownsPerk(q, p)));
  const items = [...new Set(quests.flatMap((q) => q.items))].filter((it) => {
    const at = itemState(perks, it).where.at;
    return at === "bag" || at === "ground";
  });
  return { quests, remove, items };
}

export const itemName = (it: ItemId) => ITEM_INFO[it].name;
