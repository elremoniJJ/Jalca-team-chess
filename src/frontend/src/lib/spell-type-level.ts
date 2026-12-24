/**
 * The kind and level of each spell, as shown beside its name (for example
 * "Conjuring · Basic"). Spells without an assigned kind and level are simply
 * left out, so they show their name alone.
 */
const SPELL_TYPE_LEVEL: Record<string, string> = {
  "Newkai Dodan": "Hex · Advanced",
  "Bendika": "Necromancy · Mastery",
  "Bendika Tah": "Necromancy · OP",
  "Suphuc Sinh": "Necromancy · OP",
  "Mayban Dadoy Tron": "Necromancy · Mastery",
  "Tia Lua": "Necromancy · Basic",
  "Cau Lua": "Necromancy · Basic",
  "Hoa Boc": "Necromancy · Skilled",
  "Buc Tung Lua": "Necromancy · Skilled",
  "Mua Lua": "Necromancy · Advanced",
  "Chila Cao": "Necromancy · Skilled",
  "Handom Zitie Zumuc": "Necromancy · Skilled",
  "Bamburgh": "Necromancy · Advanced",
  "Thayma": "Conjuring · Basic",
  "Hipsy Titam": "Conjuring · Skilled",
  "Lazarus": "Conjuring · Skilled",
  "Cuoclot Sac Wonmuc Rook": "Conjuring · Advanced",
  "Anne Boleyn": "Conjuring · Mastery",
  "Hipsy Tan Chin": "Conjuring · OP",
  "Hairy Balls": "Hex · Skilled",
  "Veiny Balls": "Hex · Advanced",
  "Shiny Balls": "Hex · Basic",
  "Be Ben": "Hex · Basic",
  "Rat Ben": "Hex · Skilled",
  "Be Neyum Ben": "Hex · Advanced",
  "Rat Neyum Ben": "Hex · Mastery",
  "Be Hoaitoo": "Hex · OP",
  "Zotu Benfy": "Elemental · Basic",
  "Zoto Benchai": "Elemental · Basic",
  "Zomantu Benfy": "Elemental · Skilled",
  "Zomantu Benchai": "Elemental · Skilled",
  "Conbaotu Benfy": "Elemental · Advanced",
  "Conbaotu Benchai": "Elemental · Advanced",
  "Luc Swhy": "Elemental · Mastery",
  "Vet Dolin Sao Moc": "Elemental · OP",
  "Noisa": "Hex · Advanced",
  "Runray": "Hex · Mastery",
  "Tin Twung": "Hex · OP",
};

export function spellTypeLevel(spellName: string): string | null {
  return SPELL_TYPE_LEVEL[spellName] ?? null;
}
