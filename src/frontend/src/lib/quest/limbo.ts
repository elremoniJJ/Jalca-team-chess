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
