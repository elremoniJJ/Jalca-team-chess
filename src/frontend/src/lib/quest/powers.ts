/**
 * What the distraction a player carries can do once he is back in the ghost town:
 *   money     200 Yoxa coins, spent on spells from the chess people (2, 4, 6, 8 or 10 each)
 *   lust      the Hex instrument: in a Quest chess game it turns a piece next to one of his own to his side
 *   dopamine  three shots; one turns the place into a party for one song: waves of colour, everybody dances, nothing hunts him
 *   sloth     a robot that follows him, carries five more things, and can be sent ahead and distract enemies
 *   rage      the spin: five seconds of whirlwind that cuts down what is near, then a minute of standing still
 * What is spent is kept in the account's perk list (it only grows), numbered by the pickup it belongs to:
 *   pw-<pickup>-c<coins spent so far>   pw-<pickup>-s<shots drunk so far>
 * The party and the spin are not kept: they only matter while the Quest is open.
 */
import { type DistractionId, carriedPickup } from "./distractions";

export const COINS_START = 200;
export const SHOTS_START = 3;
export const SPIN_SECONDS = 5;
export const SPIN_REST_SECONDS = 60;
/** What a spell costs in Yoxa coins, by level. */
export const SPELL_PRICES: { level: "Basic" | "Skilled" | "Advanced" | "Mastery" | "OP"; price: number }[] = [
  { level: "Basic", price: 2 },
  { level: "Skilled", price: 4 },
  { level: "Advanced", price: 6 },
  { level: "Mastery", price: 8 },
  { level: "OP", price: 10 },
];
/** The extra things the sloth-bot carries. */
export const ROBOT_BAG = 5;

function maxOf(perks: string[], n: number, kind: "c" | "s"): number {
  const re = new RegExp(`^pw-${n}-${kind}(\\d+)$`);
  let best = 0;
  for (const p of perks) {
    const m = re.exec(p);
    if (m) best = Math.max(best, Number(m[1]));
  }
  return best;
}

export const coinsLeft = (perks: string[]): number => {
  const c = carriedPickup(perks);
  return c?.id === "money" ? Math.max(0, COINS_START - maxOf(perks, c.n, "c")) : 0;
};
/** The marker that records spending this many coins (null when there are not enough). */
export function spendPerk(perks: string[], coins: number): string | null {
  const c = carriedPickup(perks);
  if (!c || c.id !== "money" || coinsLeft(perks) < coins) return null;
  return `pw-${c.n}-c${maxOf(perks, c.n, "c") + coins}`;
}
export const shotsLeft = (perks: string[]): number => {
  const c = carriedPickup(perks);
  return c?.id === "dopamine" ? Math.max(0, SHOTS_START - maxOf(perks, c.n, "s")) : 0;
};
/** The marker that records drinking one more shot (null when none is left). */
export function shotPerk(perks: string[]): string | null {
  const c = carriedPickup(perks);
  if (!c || c.id !== "dopamine" || shotsLeft(perks) <= 0) return null;
  return `pw-${c.n}-s${maxOf(perks, c.n, "s") + 1}`;
}

/** How many things the bag holds: five, and five more with the sloth-bot. */
export const bagSize = (perks: string[], base = 5): number => base + (carriedPickup(perks)?.id === "sloth" ? ROBOT_BAG : 0);

// ---- What happens now (not kept) ----------------------------------------------------------------------------

export type PartyMood = "happy" | "neon" | "metal" | "chill";
export interface PartyInfo {
  trackId: number;
  mood: PartyMood;
  /** How long the song lasts. */
  seconds: number;
  title: string;
}

interface Live {
  godLeft: number;
  party: PartyInfo | null;
  spinLeft: number;
  /** Seconds of standing still still needed before the next spin. */
  rest: number;
  /** The hero moved in the last moment. */
  moving: boolean;
}
const live: Live = { godLeft: 0, party: null, spinLeft: 0, rest: 0, moving: false };
const listeners = new Set<() => void>();
let version = 0;
const bump = () => {
  version++;
  for (const l of listeners) l();
};
export const subscribePowers = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const powersVersion = () => version;

/** Seconds of the party's song still to play. */
export const godLeft = () => live.godLeft;
export const godActive = () => live.godLeft > 0;
/** The party that is on (null when none). */
export const partyInfo = (): PartyInfo | null => (live.godLeft > 0 ? live.party : null);
export const partyActive = () => live.godLeft > 0;
export const spinning = () => live.spinLeft > 0;
/** Seconds still to stand still before the spin can be used again (0 when it is ready). */
export const spinRest = () => (live.spinLeft > 0 ? 0 : live.rest);
export const spinReady = () => live.spinLeft <= 0 && live.rest <= 0;
/** True when nothing can hurt the hero: the party, or the whirl itself. */
export const invulnerable = () => live.godLeft > 0 || live.spinLeft > 0;

/** How far (in map pixels) the hero cuts down enemies around him: only the spin (nobody is hurt at a party). */
export function lethalRadius(): number {
  return live.spinLeft > 0 ? 34 : 0;
}

/** A party begins (or its song turns out to be of a different length). */
export function startParty(info: PartyInfo) {
  const prev = live.party;
  const first = !prev || prev.trackId !== info.trackId || live.godLeft <= 0;
  // When the real length is learned, keep what has already been played.
  live.godLeft = first ? info.seconds : Math.max(0.5, info.seconds - (prev.seconds - live.godLeft));
  live.party = info;
  bump();
}
export function endParty() {
  live.godLeft = 0;
  bump();
}
export const endGod = endParty;
export function startSpin(): boolean {
  if (!spinReady()) return false;
  live.spinLeft = SPIN_SECONDS;
  bump();
  return true;
}
/** Everything starts again (a new life, a new journey). */
export function resetPowers() {
  live.godLeft = 0;
  live.party = null;
  live.spinLeft = 0;
  live.rest = 0;
  bump();
}
/** The map tells the powers whether the hero is walking this frame. */
export const setHeroMoving = (m: boolean) => {
  live.moving = m;
};

/** Called a few times a second while the Quest is shown and not paused. */
export function tickPowers(dt: number) {
  let changed = false;
  if (live.godLeft > 0) {
    live.godLeft = Math.max(0, live.godLeft - dt);
    changed = true;
  }
  if (live.spinLeft > 0) {
    live.spinLeft = Math.max(0, live.spinLeft - dt);
    if (live.spinLeft === 0) live.rest = SPIN_REST_SECONDS;
    changed = true;
  } else if (live.rest > 0) {
    // The rest only counts while he stands still.
    live.rest = live.moving ? SPIN_REST_SECONDS : Math.max(0, live.rest - dt);
    changed = true;
  }
  if (changed) bump();
}

export const POWER_NAMES: Record<DistractionId, string> = {
  money: "Yoxa coins",
  lust: "Hex instrument",
  dopamine: "Dopamine shots",
  sloth: "Sloth-bot",
  rage: "Whirlwind spin",
};
