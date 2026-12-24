/**
 * Lorimer's errand: the fudders on the beach at dusk.
 *
 * Bards row in from the sea every dusk and sing against the town. What a bard sings is either TRUE (a fair, gentle
 * criticism: do not club it) or an EXAGGERATION (club it). The words are short and simple on purpose.
 *
 * Progress (account perks, which can only ever be added):
 *   fq-lorimer-<n>   the steps of the errand (1 club given, 2 three dusks done, 3 ten more agreed, 4 ten more done)
 *   fu-d<gen>-<n>    the dusks won in a row: the newest <gen> counts, and the highest <n> inside it
 *   fu-k<n>          the dual-cycle: an odd newest number means broken, an even one means mended
 */
import type { CSSProperties } from "react";

export interface Fud {
  /** What the bard sings. */
  line: string;
  /** True when the fud is fair. */
  truth: boolean;
  /** Why, in one short sentence (shown after the player chooses). */
  why: string;
}

export const FUDS: Fud[] = [
  // Fair criticisms: do not club.
  { line: "The town is very quiet, so quiet…", truth: true, why: "That is fair. The town is quiet. Do not club the truth." },
  { line: "Not many people live here now.", truth: true, why: "That is true. Few people live here." },
  { line: "The old houses are empty.", truth: true, why: "True. Some houses are empty." },
  { line: "The tools are hard to learn at first.", truth: true, why: "That is fair. New things are hard to learn." },
  { line: "It is not easy for a new person to begin.", truth: true, why: "True. Beginning is not easy." },
  { line: "The town is small, and the shops are few.", truth: true, why: "True. It is a small town." },
  { line: "Some projects here are not finished.", truth: true, why: "That is fair. Some projects are not finished." },
  { line: "Some things here break, and are slow to mend.", truth: true, why: "True. Things do break here." },
  { line: "Few visitors come to see the town.", truth: true, why: "True. Few visitors come." },
  { line: "It is a long walk from the beach to the town.", truth: true, why: "True. It is a long walk." },
  { line: "The roads are old and the lamps are dim.", truth: true, why: "True. The roads are old." },
  { line: "Nobody has made a big film about this town.", truth: true, why: "True. There is no big film." },
  // Exaggerations: club.
  { line: "Nobody has EVER lived here!", truth: false, why: "'Nobody ever' is too big. People live here. That is an exaggeration." },
  { line: "Everything here is broken FOREVER!", truth: false, why: "'Everything' and 'forever' are exaggerations." },
  { line: "The whole town falls down tomorrow!", truth: false, why: "Nobody knows that. It is a big, scary exaggeration." },
  { line: "Every single person here is a ghost!", truth: false, why: "'Every single person' is an exaggeration. People live here." },
  { line: "Nobody can EVER learn anything here!", truth: false, why: "Many people learn here. 'Nobody ever' is an exaggeration." },
  { line: "It is the worst town in the history of the world!", truth: false, why: "'The worst in the history of the world' is an exaggeration." },
  { line: "All the shops here sell only dust!", truth: false, why: "'All' and 'only dust' are exaggerations." },
  { line: "Not one thing here has ever worked!", truth: false, why: "'Not one thing ever' is an exaggeration. Many things work." },
  { line: "A hundred ghosts live in every house!", truth: false, why: "A hundred ghosts in every house? That is an exaggeration." },
  { line: "The whole town smells of old socks!", truth: false, why: "That is a silly exaggeration." },
  { line: "You will be lost here for a thousand years!", truth: false, why: "A thousand years is an exaggeration." },
  { line: "This place will NEVER get better!", truth: false, why: "'Never' is an exaggeration. Things can get better." },
];

/**
 * Testing switch. While false, the bards come at any time of day. Set it to true to bring back the rule that the boats
 * only land at dusk (4pm to 7pm).
 */
export const DUSK_ONLY = false;
/** Can the boats come at this time of day? */
export const boatsCome = (tod: string): boolean => !DUSK_ONLY || tod === "dusk";

/** Dusk on the beach is a game of waves: how many bards come, how fast, and how many may slip through. */
export const SLIP_LIMIT = 2;

// ------------------------------------------------------------------ the hint in the lettering

/**
 * A quiet hint for the player: a TRUE song is always written plainly, in Times New Roman. An exaggeration is dressed up
 * in some other lettering: gothic, comic, robotic, scrawled, chunky and so on. Only fonts every device already has
 * are named, each with a fallback, and every one is also made heavier, wider, slanted or coloured, so none of them can
 * be mistaken for the plain upright serif even where a device lacks the font.
 */
const TRUE_STYLE: CSSProperties = { fontFamily: "'Times New Roman', Times, serif", fontWeight: 400, fontStyle: "normal", letterSpacing: "normal", textTransform: "none" };
const FUD_STYLES: CSSProperties[] = [
  // Gothic.
  { fontFamily: "'Old English Text MT', 'UnifrakturCook', 'Blackadder ITC', fantasy", fontWeight: 700, fontSize: "1.12em", letterSpacing: "0.04em", color: "#3a1a1a" },
  // Comic.
  { fontFamily: "'Comic Sans MS', 'Comic Neue', 'Chalkboard SE', cursive", fontWeight: 700, fontStyle: "italic", color: "#7a2a8a" },
  // Robotic.
  { fontFamily: "'Courier New', 'Share Tech Mono', monospace", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#0d5a5a" },
  // Scrawled.
  { fontFamily: "'Brush Script MT', 'Segoe Script', 'Bradley Hand', cursive", fontStyle: "italic", fontSize: "1.2em", color: "#8a3a1a" },
  // Horror.
  { fontFamily: "Impact, 'Arial Black', 'Haettenschweiler', sans-serif", textTransform: "uppercase", letterSpacing: "0.08em", color: "#8a1010" },
  // Chunky.
  { fontFamily: "'Arial Black', 'Trebuchet MS', sans-serif", fontWeight: 900, color: "#1a3a8a" },
  // Techno.
  { fontFamily: "'Orbitron', 'Verdana', 'Tahoma', sans-serif", fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", color: "#1a6a2a" },
  // Fancy.
  { fontFamily: "'Papyrus', 'Copperplate', 'Luminari', fantasy", fontWeight: 700, fontStyle: "italic", letterSpacing: "0.06em", color: "#6a4a0a" },
];
/** How a song is lettered. A song always keeps its own lettering. */
export function fudStyle(f: Fud): CSSProperties {
  if (f.truth) return TRUE_STYLE;
  const i = Math.max(0, FUDS.indexOf(f));
  return FUD_STYLES[i % FUD_STYLES.length];
}

/** Lines the bard sings as he walks away, stunned and beaten. */
export const BARD_GRUMBLES = ["Ow…", "My head!", "Oh, my lute…", "I only sang a song…", "Row, row, row…"];

// ------------------------------------------------------------------ dusks won in a row

const RE_D = /^fu-d(\d+)-(\d+)$/;

/** Dusks won in a row: the newest run counts. */
export function streakOf(perks: string[]): { gen: number; n: number } {
  let gen = 0;
  let n = 0;
  for (const p of perks) {
    const m = RE_D.exec(p);
    if (!m) continue;
    const g = Number(m[1]);
    const k = Number(m[2]);
    if (g > gen || (g === gen && k > n)) {
      gen = g;
      n = k;
    }
  }
  return { gen, n };
}
/** The marker that records one more dusk won in a row. */
export const duskWonPerk = (perks: string[]): string => {
  const s = streakOf(perks);
  return `fu-d${s.gen}-${s.n + 1}`;
};
/** The marker that ends the run (null when there is no run to end). */
export const duskLostPerk = (perks: string[]): string | null => {
  const s = streakOf(perks);
  return s.n > 0 ? `fu-d${s.gen + 1}-0` : null;
};

// ------------------------------------------------------------------ the dual-cycle

/** Tiles of riding before the dual-cycle breaks. */
export const BIKE_RANGE = 150;
/** The dual-cycle is faster than walking by this much, and a broken one is walked at this share of normal speed. */
export const BIKE_SPEED = 2;
export const BIKE_WALK_BROKEN = 0.55;

export function bikeBroken(perks: string[]): boolean {
  let n = 0;
  for (const p of perks) {
    const m = /^fu-k(\d+)$/.exec(p);
    if (m) n = Math.max(n, Number(m[1]));
  }
  return n % 2 === 1;
}
const bikeN = (perks: string[]) => {
  let n = 0;
  for (const p of perks) {
    const m = /^fu-k(\d+)$/.exec(p);
    if (m) n = Math.max(n, Number(m[1]));
  }
  return n;
};
export const bikeBreakPerk = (perks: string[]): string | null => (bikeBroken(perks) ? null : `fu-k${bikeN(perks) + 1}`);
export const bikeMendPerk = (perks: string[]): string | null => (bikeBroken(perks) ? `fu-k${bikeN(perks) + 1}` : null);

// ------------------------------------------------------------------ how many bards come

export interface Wave {
  /** Seconds after the start of the dusk that the boats land. */
  at: number;
  boats: number;
  /** Bards in each boat. */
  crew: number;
}

/** The boats of one dusk. Later dusks bring a few more bards. */
export function wavesFor(duskNo: number): Wave[] {
  const more = Math.min(3, Math.floor(duskNo / 3));
  return [
    { at: 2, boats: 1, crew: 2 },
    { at: 20, boats: 2, crew: 2 },
    { at: 42, boats: 2, crew: 2 + (more > 0 ? 1 : 0) },
    ...(more >= 2 ? [{ at: 62, boats: 1 + (more >= 3 ? 1 : 0), crew: 2 }] : []),
  ];
}
