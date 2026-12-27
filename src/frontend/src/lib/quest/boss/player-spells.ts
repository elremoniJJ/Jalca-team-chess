/**
 * The spells a player carries into a boss fight. Each villager (sprite 1 to 6)
 * gives one spell, and its tier (0 Basic .. 4 OP) says how strong it is. Each
 * villager has a line of five spells, one per tier. A spell can be cast once
 * per fight, and one spell per turn. Change a line here to change the spell.
 */
import { SPELLS, type SpellDef, spellByName } from "./jalca";

export interface PlayerSpell {
  sprite: number;
  tier: number;
  name: string;
  /** Present for board spells. */
  def?: SpellDef;
  /** Present for Subao Ve: the shield's power. */
  shield?: number;
  blurb: string;
  /** A hidden spell shows only this label until it is cast ("Rat tail", "Bird"). */
  hidden?: string;
}

const LINES: string[][] = [
  ["Tia Lua", "Cau Lua", "Hoa Boc", "Buc Tung Lua", "Mua Lua"],
  ["Thayma", "Hipsy Titam", "Lazarus", "Cuoclot Sac Wonmuc Rook", "Anne Boleyn"],
  ["Chila Cao", "Handom Zitie Zumuc", "Bamburgh", "Newkai Dodan", "Mayban Dadoy Tron"],
  ["Subao Ve", "Subao Ve", "Subao Ve", "Subao Ve", "Subao Ve"],
  ["Cau Lua", "Hoa Boc", "Buc Tung Lua", "Mua Lua", "Bendika"],
  ["Thayma", "Lazarus", "Hipsy Titam", "Cuoclot Sac Wonmuc Rook", "Anne Boleyn"],
];

export function playerSpell(sprite: number, tier: number): PlayerSpell | null {
  const line = LINES[sprite - 1];
  if (!line || tier < 0 || tier >= line.length) return null;
  const name = line[tier];
  if (name === "Subao Ve") {
    const power = 2 + tier;
    return {
      sprite,
      tier,
      name,
      shield: power,
      blurb: `A shield of power ${power} against the boss's spells`,
    };
  }
  const def = spellByName(name);
  if (!def) return null;
  return {
    sprite,
    tier,
    name,
    def,
    blurb: def.says.replace("{their}", "his"),
  };
}

/** A spell that is held by name, e.g. one picked up as a rat tail. */
export function spellFromDef(def: SpellDef, hidden?: string): PlayerSpell {
  return {
    sprite: 0,
    tier: Math.max(0, def.level - 1),
    name: def.name,
    def,
    blurb: def.says.replace("{their}", "his"),
    hidden,
  };
}

/** Subao Ve as a spell: the perk Khru Kai Kaew gives for every later game. */
export function subaoVeSpell(power = 4): PlayerSpell {
  return {
    sprite: 0,
    tier: power - 2,
    name: "Subao Ve",
    shield: power,
    blurb: `A shield of power ${power} against the boss's spells`,
  };
}

/**
 * Roll the spell inside a rat tail or a bird: a random Basic or Skilled spell.
 * A rat tail favours the Hex spells that the Rat King likes (Be Ben, Rat Ben).
 */
export function rollHiddenSpell(kind: "Rat tail" | "Bird" | "Fish" | "Parcel", rnd: () => number): PlayerSpell {
  const pool = SPELLS.filter((s) => s.level <= 2);
  // Rat tails and birds favour the disease spells; the winds are in the rest.
  const hex = pool.filter((s) => s.kind === "hex" && s.effect.k === "disease");
  const rest = pool.filter((s) => !(s.kind === "hex" && s.effect.k === "disease"));
  const hexChance = kind === "Rat tail" ? 0.6 : 0.1;
  const from = rnd() < hexChance ? hex : rest;
  return spellFromDef(from[Math.floor(rnd() * from.length) % from.length], kind);
}

/** A spell of one tier (0 Basic .. 4 OP), like those floating in the sky of the balloon level. Shown as a mystery until cast. */
export function rollTierSpell(tier: number, rnd: () => number): PlayerSpell {
  const pool = SPELLS.filter((s) => s.level === tier + 1);
  const from = pool.length > 0 ? pool : SPELLS.filter((s) => s.level <= 2);
  const letter = ["B", "S", "A", "M", "OP"][tier] ?? "B";
  return spellFromDef(from[Math.floor(rnd() * from.length) % from.length], `Sky spell (${letter})`);
}
