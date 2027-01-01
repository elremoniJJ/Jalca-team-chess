/**
 * Spell chess against the people of the ghost town. Each person plays on the Quest chess board
 * with their own spells. The first game is Easy; each win unlocks a harder rematch:
 * Easy (2 spells), Tricky (4), Challenging (7) and Nightmarish (10). Progress is kept on the account
 * as perks "fd-<person>-<n>" (n games won in a row, 1 to 4), so it fits in the perk list.
 */
import type { Persona, TierKey } from "../boss/jalca";
import { SPELLS } from "../boss/jalca";
import { type PlayerSpell, spellFromDef, subaoVeSpell } from "../boss/player-spells";
import { SPRITES } from "../../sprites";
import { LOOKS } from "./art";
import {
  POOL,
  type Reward,
  SCHOOLS,
  type School,
  collectionFromPerks,
  ownedItemSet,
  rewardPerk,
  rollLevel,
  rollReward,
  spellsAt,
} from "./rewards";

export const TIER_KEYS: TierKey[] = ["easy", "tricky", "challenging", "nightmarish"];
export const TIER_NAMES = ["Easy", "Tricky", "Challenging", "Nightmarish"];
/** Spells won for beating the person at each tier. */
export const REWARD_COUNTS = [2, 4, 7, 10];
export const REWARD_WORDS = ["two", "four", "seven", "ten"];

const persona = (name: string, kill: string | null, summon: string, more: Partial<Persona> = {}): Persona => ({
  name,
  kill,
  summon,
  unchained: false,
  ...more,
});

/** How each person plays: the spells they favour, from their schools. */
export const PERSONAS: Record<string, Persona> = {
  lorimer: persona("Lorimer", null, "Hipsy Titam"),
  dionysus: persona("Dionysus", null, "Lazarus"),
  roboklop: persona("Roboklop", null, "Cuoclot Sac Wonmuc Rook", { hex: true }),
  henn: persona("Henn", "Chila Cao", "Thayma", { hex: true }),
  tmin: persona("Tmin", "Bamburgh", "Anne Boleyn", { hex: true }),
  zackds: persona("ZackDS", "Handom Zitie Zumuc", "Lazarus"),
  jaxopaxo: persona("Jaxopaxo", "Newkai Dodan", "Thayma", { hex: true }),
  webtree: persona("Webtree", null, "Lazarus"),
  henrysuso: persona("Henry_Suso", null, "Lazarus"),
  cow: persona("cowlevel", null, "Hipsy Titam"),
  spoon: persona("Spoon", "Chila Cao", "Lazarus"),
  croc: persona("The Crocodile", "Bamburgh", "Lazarus"),
};

// The people's pictures for the side panel of the chess board ("forum-<id>" sprites).
const BASE = ["...hhhh...", "..hhhhhh..", "..hssssh..", "..sesses..", "..ssssss..", "...bbbb...", ".bbbbbbbb.", ".bbaaaabb.", ".sbaaaabs.", "..bbbbbb..", "..bb..bb..", "..ll..ll..", "..ll..ll..", ".kkk..kkk."];
const BIG = ["....hhhhhh....", "...hhhhhhhh...", "...hssssssh...", "...sesssses...", "...ssssssss...", "..bbbbbbbbbb..", ".bbbbbbbbbbbb.", ".bbaaaaaaaabb.", ".sbaaaaaaaabs.", ".sbbbbbbbbbbs.", "..bbbbbbbbbb..", "..bbb....bbb..", "..lll....lll..", "..lll....lll..", ".kkkk....kkkk."];
for (const [id, look] of Object.entries(LOOKS)) {
  if (!(id in PERSONAS)) continue;
  SPRITES[`forum-${id}`] = {
    name: PERSONAS[id].name,
    pal: { h: look.hair, s: look.skin, b: look.body, a: look.accent, l: look.legs, k: "#1a1512", e: "#1a1a1a" },
    rows: look.big ? BIG : BASE,
  };
}

/** The account perk that says the person has been beaten `n` times in a row (n = 1 to 4). */
export const beatenPerk = (npc: string, n: number) => `fd-${npc}-${n}`;

/** How many of the four games the player has won against this person, in order. */
export function tiersBeaten(perks: string[], npc: string): number {
  let n = 0;
  while (n < 4 && perks.includes(beatenPerk(npc, n + 1))) n++;
  return n;
}

/** The spells and shields the player owns, as pieces for the chess board. */
export function ownedPlayerSpells(perks: string[]): PlayerSpell[] {
  const c = collectionFromPerks(perks);
  const out: PlayerSpell[] = [];
  for (const s of c.spells) {
    const def = SPELLS.find((d) => d.name === s.name);
    if (def) out.push(spellFromDef(def));
  }
  for (const p of c.shields) out.push(subaoVeSpell(p));
  return out;
}

/** A reward rolled from the given schools, with the usual odds (the same rules as rollReward). */
function rollFrom(schools: School[], rnd: () => number): Reward | null {
  const level = rollLevel(rnd());
  if (level === null) return { kind: "shield", power: 2 + Math.floor(rnd() * 5) };
  const spells = spellsAt(schools, level);
  if (!spells.length) return null;
  const s = spells[Math.min(spells.length - 1, Math.floor(rnd() * spells.length))];
  return { kind: "spell", name: s.name, school: s.school, level: s.level };
}

const ALL_SCHOOLS: School[] = ["Necromancy", "Conjuring", "Elemental", "Hex"];

/**
 * `count` rewards, using the usual odds. Spells the player does not have yet come first, from the
 * person's own schools. When nothing new is left there, the spell comes from any other school; when
 * the whole book is owned, a repeat chosen by the usual odds, never the same thing twice in one batch.
 */
export function rollMany(npcId: string, count: number, perks: string[], rnd: () => number = Math.random): Reward[] {
  const schools = SCHOOLS[npcId] ?? [];
  const have = ownedItemSet(perks);
  const out: Reward[] = [];
  const take = (r: Reward) => {
    have.add(rewardPerk(r));
    out.push(r);
  };
  const isNew = (r: Reward | null): r is Reward => r !== null && !have.has(rewardPerk(r));
  const freshIn = (from: School[]) =>
    POOL.filter((s) => from.includes(s.school) && !have.has(rewardPerk({ kind: "spell", ...s })));
  const pick = (from: School[]): Reward | null => {
    const fresh = freshIn(from);
    if (!fresh.length) return null;
    const s = fresh[Math.min(fresh.length - 1, Math.floor(rnd() * fresh.length))];
    return { kind: "spell", name: s.name, school: s.school, level: s.level };
  };
  for (let i = 0; i < count; i++) {
    let got: Reward | null = null;
    // 1. Their own schools: the usual roll, then any new spell there.
    for (let t = 0; t < 40 && !got; t++) {
      const r = rollReward(npcId, rnd);
      if (isNew(r)) got = r;
    }
    if (!got) got = pick(schools);
    // 2. Any other school, rolled at the usual odds, then any new spell at all.
    if (!got && freshIn(ALL_SCHOOLS).length) {
      for (let t = 0; t < 40 && !got; t++) {
        const r = rollFrom(ALL_SCHOOLS, rnd);
        if (isNew(r)) got = r;
      }
      if (!got) got = pick(ALL_SCHOOLS);
    }
    // 3. Everything is owned: a repeat, but never the same thing twice in one batch. The usual odds pick it
    //    (so shields are only one roll in five), from any school.
    if (!got) {
      const inBatch = new Set(out.map(rewardPerk));
      for (let t = 0; t < 60 && !got; t++) {
        const r = rollFrom(ALL_SCHOOLS, rnd);
        if (r && !inBatch.has(rewardPerk(r))) got = r;
      }
      if (!got) {
        const rest = POOL.filter((s) => !inBatch.has(rewardPerk({ kind: "spell", ...s })));
        const s = rest.length ? rest[Math.min(rest.length - 1, Math.floor(rnd() * rest.length))] : POOL[0];
        got = { kind: "spell", name: s.name, school: s.school, level: s.level };
      }
    }
    take(got);
  }
  return out;
}

/** How a game against one of the people ended, as the talk bubble needs to know. */
export interface DuelResult {
  /** Grows with every game, so the same outcome twice still counts. */
  key: number;
  npcId: string;
  tier: number;
  won: boolean;
  /** The spells won (empty when the game was not won). */
  rewards: Reward[];
  /** For each reward: true when it was new to the player, false when they already had it. */
  fresh: boolean[];
  /** A game played for one of the person's gifts (instead of spells): the gift won, or the one that was at stake. */
  prize?: string;
}
