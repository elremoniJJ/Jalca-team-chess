/**
 * The spells a player carries into a boss fight. Each villager (sprite 1 to 6)
 * gives one spell, and its tier (0 Basic .. 4 OP) says how strong it is. Each
 * villager has a line of five spells, one per tier. A spell can be cast once
 * per fight, and one spell per turn. Change a line here to change the spell.
 */
import { type SpellDef, spellByName } from "./jalca";

export interface PlayerSpell {
  sprite: number;
  tier: number;
  name: string;
  /** Present for board spells. */
  def?: SpellDef;
  /** Present for Subao Ve: the shield's power. */
  shield?: number;
  blurb: string;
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
