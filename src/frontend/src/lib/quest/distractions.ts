/**
 * The five distractions of the Armillaria mazes, and what the player carries. Only one is carried at a time.
 * It is kept in the account's perk list (which can only grow):
 *   fd-<id>-<n>   the n-th distraction picked up (id: money, lust, dopamine, sloth, rage)
 *   fx-<n>        everything picked up up to and including number n is gone (death, the ball, used up)
 * What is carried now is the newest pickup that is newer than the newest "gone" marker.
 */
export type DistractionId = "money" | "lust" | "dopamine" | "sloth" | "rage";
export const DISTRACTION_ORDER: DistractionId[] = ["money", "lust", "dopamine", "sloth", "rage"];

export const DISTRACTION_INFO: Record<DistractionId, { name: string; blurb: string }> = {
  money: { name: "200 Yoxa coins", blurb: "A heavy purse. Every spell seller who knows you have money will sell you spells." },
  lust: { name: "A go-go dancer", blurb: "She dances for you, and for the pieces on the board." },
  dopamine: { name: "Three shots of dopamine", blurb: "Each shot starts a song, and for its length the place is a party: everything dances, and nothing hurts you." },
  sloth: { name: "A sloth-bot", blurb: "A robot servant that carries your things. Slowly." },
  rage: { name: "A tasmanian-devil spin", blurb: "Spin for five seconds. Then stand still for a minute." },
};

const PICK = /^fd-(money|lust|dopamine|sloth|rage)-(\d+)$/;
const GONE = /^fx-(\d+)$/;

/** The distraction the player carries now and the number of its pickup, or null. */
export function carriedPickup(perks: string[]): { id: DistractionId; n: number } | null {
  let gone = 0;
  for (const p of perks) {
    const m = GONE.exec(p);
    if (m) gone = Math.max(gone, Number(m[1]));
  }
  let best = 0;
  let id: DistractionId | null = null;
  for (const p of perks) {
    const m = PICK.exec(p);
    if (!m) continue;
    const n = Number(m[2]);
    if (n > gone && n > best) {
      best = n;
      id = m[1] as DistractionId;
    }
  }
  return id ? { id, n: best } : null;
}

/** The distraction the player carries now, or null. */
export function carried(perks: string[]): DistractionId | null {
  return carriedPickup(perks)?.id ?? null;
}

/** How many distractions have been picked up so far (the next pickup gets this number plus one). */
export function pickups(perks: string[]): number {
  let n = 0;
  for (const p of perks) {
    const m = PICK.exec(p);
    if (m) n = Math.max(n, Number(m[2]));
  }
  return n;
}

/** The marker for picking this one up (any distraction already carried is dropped by the newer number). */
export const pickupPerk = (perks: string[], id: DistractionId): string => `fd-${id}-${pickups(perks) + 1}`;
/** The marker for losing what is carried now. */
export const goneMarker = (perks: string[]): string => `fx-${pickups(perks)}`;
