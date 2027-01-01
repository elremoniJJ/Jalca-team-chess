/**
 * How cowlevel writes. On the forum he often types a word that sounds the same but is spelled wrong, and a reader
 * still understands him ("advent-churner", "fry-end"). Every time one of these words comes up in something he says
 * there is a one in two chance that he gets it wrong. The chance is fixed by the text itself (a hash), so a line
 * always reads the same way each time it is shown.
 */

/** Phrases first (the longest wins), then single words. Keys are lower case. */
const SWAPS: [string, string][] = [
  ["must have", "mustard"],
  ["quite sure", "quiet shore"],
  ["adventurer", "advent-churner"],
  ["adventurers", "advent-churners"],
  ["adventuring", "advent-churing"],
  ["friend", "fry-end"],
  ["friends", "fry-ends"],
  ["cellar", "seller"],
  ["only", "own-Lee"],
  ["imagination", "image-nation"],
  ["favourite", "flavor-right"],
  ["favorite", "flavor-right"],
  ["there", "their"],
  ["their", "there"],
  ["here", "hear"],
  ["hear", "here"],
  ["right", "write"],
  ["know", "no"],
  ["new", "knew"],
  ["whole", "hole"],
  ["piece", "peace"],
  ["meet", "meat"],
  ["night", "knight"],
  ["would", "wood"],
  ["wait", "weight"],
  ["plain", "plane"],
  ["great", "grate"],
  ["dear", "deer"],
  ["hour", "our"],
  ["heard", "herd"],
  ["mind", "mined"],
  ["quite", "quiet"],
  ["quiet", "quite"],
  ["lose", "loose"],
  ["loose", "lose"],
  ["sure", "shore"],
  ["told", "tolled"],
  ["won", "one"],
  ["beat", "beet"],
  ["hungry", "hungary"],
  ["sandwiches", "sand-wishes"],
  ["bakery", "bake-ery"],
  ["biscuit", "biss-kit"],
  ["lantern", "lan-turn"],
  ["maybe", "may-bee"],
  ["really", "real-lee"],
  ["always", "all-ways"],
  ["luckily", "luck-ily"],
  ["sorry", "sari"],
];
const TABLE = new Map(SWAPS);
const PHRASES = SWAPS.filter(([k]) => k.includes(" ")).map(([k]) => k);
const WORD = new RegExp(`\\b(${[...PHRASES, ...SWAPS.filter(([k]) => !k.includes(" ")).map(([k]) => k)].sort((a, b) => b.length - a.length).join("|")})\\b`, "gi");

const hash = (s: string, n: number): number => {
  let h = 2166136261 ^ n;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 2;
};

/** cowlevel's spelling of a line he says: each word that has a same-sounding spelling has a one in two chance of being written wrong. */
export function cowTalk(text: string): string {
  let i = 0;
  return text.replace(WORD, (m) => {
    const to = TABLE.get(m.toLowerCase());
    i++;
    if (!to || hash(text, i) === 0) return m;
    return m[0] === m[0].toUpperCase() && m[0] !== m[0].toLowerCase() ? to[0].toUpperCase() + to.slice(1) : to;
  });
}

/** The same for every string inside a piece of data that is all his (strings, lists, objects). */
export function cowDeep<T>(v: T): T {
  if (typeof v === "string") return cowTalk(v) as unknown as T;
  if (Array.isArray(v)) return v.map((x) => cowDeep(x)) as unknown as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, cowDeep(x)])) as T;
  return v;
}
