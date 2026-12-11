/**
 * Quest realms. Realm 1 is the Kingdom (the six levels). Each later realm has
 * six levels of its own and opens when the one before it is finished by a
 * signed-in player. Adding a realm means adding an entry here.
 */
export interface Realm {
  id: number;
  /** Button text on the gate screen when the realm is open. */
  enterLabel: string;
  /** Button text while the realm is still locked. */
  lockedLabel: string;
  /** False until the realm's levels exist in the game. */
  playable: boolean;
}

export const REALMS: Realm[] = [
  {
    id: 1,
    enterLabel: "Enter the Kingdom",
    lockedLabel: "Enter the Kingdom",
    playable: true,
  },
  {
    id: 2,
    enterLabel: "The Chase",
    lockedLabel: "The Chase",
    playable: false,
  },
];

export const REALM_DONE_KEY = "jalca-quest-realms-done-v1";

function readDone(): number[] {
  try {
    if (typeof window === "undefined") return [];
    const raw = window.localStorage.getItem(REALM_DONE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed)
      ? parsed.filter((n): n is number => typeof n === "number")
      : [];
  } catch {
    return [];
  }
}

/** Has this browser seen the realm finished by a signed-in player? Account
 *  saving replaces this later; until then it is the only record. */
export function readRealmDone(id: number): boolean {
  return readDone().includes(id);
}

export function writeRealmDone(id: number): void {
  try {
    if (typeof window === "undefined") return;
    const all = readDone();
    if (!all.includes(id)) {
      all.push(id);
      window.localStorage.setItem(REALM_DONE_KEY, JSON.stringify(all));
    }
  } catch {
    // Storage unavailable: completion is simply not remembered here.
  }
}

/** Realm 1 is always open; a later realm opens when the one before is done. */
export function realmUnlocked(id: number): boolean {
  return id <= 1 || readRealmDone(id - 1);
}
