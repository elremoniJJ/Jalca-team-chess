/**
 * The wizard on the map. He appears a few steps from the player, walks over,
 * talks (the world is frozen), then vanishes in a puff of sparkles.
 */
import { type Pos, type QuestState, WALKABLE, findPath, isSprite } from "./engine";

export type WizardMode = "walk" | "talk" | "poof";

export interface WizardState {
  r: number;
  c: number;
  mode: WizardMode;
  /** Remaining steps to a tile next to the player. */
  path: Pos[];
  /** Ticks left of the vanishing sparkles. */
  poof: number;
  /** The dialogue node he starts with. */
  script: string;
}

export const POOF_TICKS = 8;
/** The wizard takes one step every this many world ticks. */
export const WIZARD_STEP_TICKS = 2;

const man = (a: Pos, b: Pos) => Math.abs(a.r - b.r) + Math.abs(a.c - b.c);

/** Spawn the wizard on a walkable tile roughly 5 steps from the player. */
export function spawnWizard(st: QuestState, script: string): WizardState {
  let best: { p: Pos; len: number } | null = null;
  for (let r = 0; r < 16; r++) {
    for (let c = 0; c < 16; c++) {
      const ch = st.map[r][c];
      if (!WALKABLE.includes(ch) || isSprite(ch)) continue;
      if (ch === "G" || ch === "@") continue;
      if (st.dangers.some((d) => d.r === r && d.c === c)) continue;
      const len = findPath(st, st.pl, { r, c }).length;
      if (len < 3 || len > 7) continue;
      // Prefer tiles ahead of the player (to the right), then nearer 5 steps.
      const score = Math.abs(len - 5) - (c > st.pl.c ? 1.5 : 0);
      if (!best || score < Math.abs(best.len - 5) - (best.p.c > st.pl.c ? 1.5 : 0)) {
        best = { p: { r, c }, len };
      }
    }
  }
  const start = best ? best.p : { r: st.pl.r, c: st.pl.c };
  const w: WizardState = {
    r: start.r,
    c: start.c,
    mode: "walk",
    path: [],
    poof: 0,
    script,
  };
  w.path = pathToPlayer(st, w);
  if (w.path.length === 0) w.mode = "talk";
  return w;
}

function pathToPlayer(st: QuestState, w: WizardState): Pos[] {
  const full = findPath(st, { r: w.r, c: w.c }, st.pl);
  // Stop next to the player, not on top of them.
  full.pop();
  return full;
}

/** Advance the wizard by one world tick. Returns true when he starts talking. */
export function tickWizard(st: QuestState, w: WizardState): boolean {
  if (w.mode === "poof") {
    if (w.poof > 0) w.poof--;
    return false;
  }
  if (w.mode !== "walk") return false;
  if (st.tick % WIZARD_STEP_TICKS !== 0) return false;
  const next = w.path.shift();
  if (next) {
    w.r = next.r;
    w.c = next.c;
  }
  if (w.path.length === 0 && man({ r: w.r, c: w.c }, st.pl) <= 1) {
    w.mode = "talk";
    return true;
  }
  if (w.path.length === 0) {
    w.path = pathToPlayer(st, w);
    if (w.path.length === 0) {
      w.mode = "talk";
      return true;
    }
  }
  return false;
}

export function startPoof(w: WizardState): void {
  w.mode = "poof";
  w.poof = POOF_TICKS;
}

export function poofDone(w: WizardState): boolean {
  return w.mode === "poof" && w.poof === 0;
}
