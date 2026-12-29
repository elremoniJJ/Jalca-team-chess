/** What the old lady at the bus stop decided: the screens that care (the Quest town) listen for it. */
export interface LimboResult {
  /** The journey begins again from the very start. */
  restart: boolean;
  /** The player keeps what was carried (the bag and the distraction). */
  keep: boolean;
  /** The cheat: the player keeps everything and starts the map where he died again, not the ghost town. */
  revive?: boolean;
}

let last: LimboResult = { restart: false, keep: false };
const listeners = new Set<(r: LimboResult) => void>();

export const lastLimbo = () => last;

export function onLimbo(fn: (r: LimboResult) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function emitLimbo(r: LimboResult) {
  last = r;
  for (const f of [...listeners]) f(r);
}

/** The deaths that lead to the bus stop (being scared into running away, or carried off in a box, are not deaths). */
export const leadsToLimbo = (kind: string) => kind !== "terror" && kind !== "freddyBox";

/**
 * Spells the old man's practice game lets the player keep (items such as "fs-thayma"). The ghost town listens and
 * records them; if nothing listens yet they wait until it does.
 */
let gainSink: ((items: string[]) => void) | null = null;
let gainWaiting: string[] = [];
export function limboGain(items: string[]) {
  if (items.length === 0) return;
  if (gainSink) gainSink(items);
  else gainWaiting = [...gainWaiting, ...items];
}
export function setLimboGainSink(fn: ((items: string[]) => void) | null) {
  gainSink = fn;
  if (fn && gainWaiting.length > 0) {
    const w = gainWaiting;
    gainWaiting = [];
    fn(w);
  }
}

/** What the old man and the old lady have told the player (kept on this device). */
const PRACTICE = "jalca.limbo.practice";
const LONELY = "jalca.limbo.lonely";
const flag = (k: string) => {
  try {
    return localStorage.getItem(k) === "1";
  } catch {
    return false;
  }
};
const setFlag = (k: string) => {
  try {
    localStorage.setItem(k, "1");
  } catch {
    // Not saved; this visit still remembers.
  }
};
export const practiceDone = () => flag(PRACTICE);
export const markPracticeDone = () => setFlag(PRACTICE);
export const knowsLonely = () => flag(LONELY);
export const markLonely = () => setFlag(LONELY);

/** How the last practice game with the old man ended (kept on this device). */
const LAST = "jalca.limbo.last";
export const lastGame = (): "won" | "lost" | "draw" => {
  try {
    const v = localStorage.getItem(LAST);
    return v === "won" || v === "draw" ? v : "lost";
  } catch {
    return "lost";
  }
};
export const setLastGame = (r: "won" | "lost" | "draw") => {
  try {
    localStorage.setItem(LAST, r);
  } catch {
    // Not saved; this visit still remembers.
  }
};
