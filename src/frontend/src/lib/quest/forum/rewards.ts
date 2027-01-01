/**
 * The spells won in the ghost town. A right answer rolls a reward from the person's schools of
 * magic. The weights are 20 Subao Ve (a shield of power 2 to 6), 20 Basic, 15 Skilled, 15 Advanced,
 * 15 Mastery and 10 OP. They add up to 95, so each is scaled to its share of 95 (edit WEIGHTS to
 * change the odds). When a person's schools have no spell at the rolled level, the nearest
 * lower level is used. Every spell at the level is equally likely. Won spells are kept on the
 * account as perks ("fs-<spell>") for the levels still to come and for chess against the people.
 */
import { spellTypeLevel } from "../../spell-type-level";
import { SPELLS } from "../boss/jalca";

export type School = "Necromancy" | "Conjuring" | "Elemental" | "Hex";
export const LEVELS = ["Basic", "Skilled", "Advanced", "Mastery", "OP"] as const;
export type Level = (typeof LEVELS)[number];

/** The schools each person can give spells from. */
export const SCHOOLS: Record<string, School[]> = {
  lorimer: ["Conjuring"],
  dionysus: ["Elemental", "Conjuring"],
  roboklop: ["Conjuring", "Hex"],
  henn: ["Necromancy", "Hex"],
  tmin: ["Necromancy", "Conjuring", "Elemental", "Hex"],
  zackds: ["Necromancy", "Conjuring", "Elemental"],
  jaxopaxo: ["Necromancy", "Conjuring", "Elemental", "Hex"],
  webtree: ["Conjuring", "Elemental"],
  henrysuso: ["Elemental", "Conjuring"],
  cow: ["Elemental", "Conjuring"],
  spoon: ["Conjuring", "Hex"],
};

export interface PoolSpell {
  name: string;
  school: School;
  level: Level;
}

/** Every spell the Quest chess can cast, with its school and level. */
export const POOL: PoolSpell[] = SPELLS.flatMap((s): PoolSpell[] => {
  const label = spellTypeLevel(s.name);
  if (!label) return [];
  const [school, level] = label.split(" · ");
  if (!LEVELS.includes(level as Level)) return [];
  return [{ name: s.name, school: school as School, level: level as Level }];
});

export type Reward =
  | { kind: "spell"; name: string; school: School; level: Level }
  | { kind: "shield"; power: number };

/** The odds of each outcome, as weights (they are scaled to add up to 100%). */
export const WEIGHTS: { shield: number } & Record<Level, number> = {
  shield: 20,
  Basic: 20,
  Skilled: 15,
  Advanced: 15,
  Mastery: 15,
  OP: 10,
};

/** The level rolled from a number in 0..1, or null for the Subao Ve share. */
export function rollLevel(x: number): Level | null {
  const total = WEIGHTS.shield + LEVELS.reduce((n, l) => n + WEIGHTS[l], 0);
  let p = x * total;
  if (p < WEIGHTS.shield) return null;
  p -= WEIGHTS.shield;
  for (const l of LEVELS) {
    if (p < WEIGHTS[l]) return l;
    p -= WEIGHTS[l];
  }
  return "OP";
}

/** The spells at this level from the schools, or at the nearest lower level that has any. */
export function spellsAt(schools: School[], level: Level): PoolSpell[] {
  for (let i = LEVELS.indexOf(level); i >= 0; i--) {
    const found = POOL.filter((s) => schools.includes(s.school) && s.level === LEVELS[i]);
    if (found.length) return found;
  }
  return [];
}

export function rollReward(npcId: string, rnd: () => number = Math.random): Reward | null {
  const schools = SCHOOLS[npcId] ?? [];
  if (!schools.length) return null;
  const level = rollLevel(rnd());
  if (level === null) return { kind: "shield", power: 2 + Math.floor(rnd() * 5) };
  const spells = spellsAt(schools, level);
  if (!spells.length) return { kind: "shield", power: 2 + Math.floor(rnd() * 5) };
  const s = spells[Math.min(spells.length - 1, Math.floor(rnd() * spells.length))];
  return { kind: "spell", name: s.name, school: s.school, level: s.level };
}

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** The account perk that records a won reward (at most 40 characters). */
export function rewardPerk(r: Reward): string {
  return r.kind === "shield" ? `fs-subao-ve-${r.power}` : `fs-${slug(r.name)}`;
}

// Ownership. A spell is owned by the perk "fs-<key>". Perks can only ever be added, so losing a spell
// (the cups and ball game) is a second marker "fx-<key>", and getting it again a third "f2-<key>", and
// so on: the spell is owned when the newest marker is an "own" one.
const OWN = ["fs-", "f2-", "f3-", "f4-"];
const LOST = ["fx-", "fy-", "fz-"];

/** True for the perks of the ghost town: spells, losses, games won and questions answered. */
export function isForumPerk(p: string): boolean {
  return /^(fs|f2|f3|f4|fx|fy|fz|fd|fa|fq|fi|fu|fe|ib|id|ix|ie|iu|pw)-/.test(p);
}

/** The perk that says the player has answered this person's question correctly. */
export const answeredPerk = (npc: string) => `fa-${npc}`;

function ownState(perks: string[], item: string): { owned: boolean; gen: number; lost: number } {
  const key = item.slice(3);
  let owned = false;
  let gen = 0;
  let lost = 0;
  for (let g = 0; g < OWN.length; g++) {
    if (perks.includes(OWN[g] + key)) {
      owned = true;
      gen = g + 1;
    }
    if (g < LOST.length && perks.includes(LOST[g] + key)) {
      owned = false;
      lost++;
    }
  }
  return { owned, gen, lost };
}

/** Whether the player owns the item ("fs-..." as given by rewardPerk) right now. */
export function ownsItem(perks: string[], item: string): boolean {
  return ownState(perks, item).owned;
}

/** The marker to record so the player owns the item, or null if they already do (or it cannot be recorded). */
export function gainMarker(perks: string[], item: string): string | null {
  const st = ownState(perks, item);
  if (st.owned || st.lost >= OWN.length) return null;
  return OWN[st.lost] + item.slice(3);
}

/** The marker to record so the player no longer owns the item, or null if they do not own it. */
export function loseMarker(perks: string[], item: string): string | null {
  const st = ownState(perks, item);
  if (!st.owned || st.gen < 1 || st.gen > LOST.length) return null;
  return LOST[st.gen - 1] + item.slice(3);
}

/** The markers that give all the items (each only if not already owned), counting those earlier in the list. */
export function grantMarkers(perks: string[], items: string[]): string[] {
  const cur = [...perks];
  const out: string[] = [];
  for (const it of items) {
    const m = gainMarker(cur, it);
    if (m) {
      out.push(m);
      cur.push(m);
    }
  }
  return out;
}

/** Every item (spell or shield, as "fs-...") the player owns right now. */
export function ownedItemSet(perks: string[]): Set<string> {
  const out = new Set<string>();
  for (const sp of POOL) {
    const it = rewardPerk({ kind: "spell", ...sp });
    if (ownsItem(perks, it)) out.add(it);
  }
  for (const p of [2, 3, 4, 5, 6]) {
    const it = `fs-subao-ve-${p}`;
    if (ownsItem(perks, it)) out.add(it);
  }
  return out;
}

export interface Collection {
  spells: PoolSpell[];
  /** Powers of the Subao Ve shields owned (2 to 6). */
  shields: number[];
}

/** The spells and shields the player owns, from their perks. */
export function collectionFromPerks(perks: string[]): Collection {
  const spells = POOL.filter((s) => ownsItem(perks, `fs-${slug(s.name)}`));
  const shields = [2, 3, 4, 5, 6].filter((p) => ownsItem(perks, `fs-subao-ve-${p}`));
  return { spells, shields };
}

/** The item ("fs-...") a spell of the player's book stands for: a board spell by name, or a Subao Ve of its power. */
export function itemOfSpell(sp: { name: string; shield?: number }): string {
  return sp.shield !== undefined ? `fs-subao-ve-${sp.shield}` : `fs-${slug(sp.name)}`;
}

/**
 * The perks to take out of the account to spend these items (spells cast in a game): every ownership and loss
 * marker they have. Taking them all out leaves the spell not owned and lets it be won again any number of times.
 */
export function spendMarkers(perks: string[], items: string[]): string[] {
  const have = new Set(perks);
  const out: string[] = [];
  for (const it of new Set(items)) {
    const key = it.slice(3);
    for (const pre of [...OWN, ...LOST]) if (have.has(pre + key)) out.push(pre + key);
  }
  return out;
}
