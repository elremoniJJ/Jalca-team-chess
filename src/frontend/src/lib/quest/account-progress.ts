import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { useEffect, useState } from "react";
import { getActor } from "../backend-actor";
import { REALM_DONE_KEY } from "./realms";

/**
 * Quest progress saved in the player's Internet Identity account.
 *
 * The browser keeps a local copy (so guests and offline play still work) and a
 * signed-in player also has it saved in the backend. Progress only moves
 * forward: the two copies are merged, never overwritten, so nothing is lost
 * when a player signs in on a new device.
 *
 * Fields:
 *  - realmsDone: realms (stages) finished, e.g. [1]
 *  - sectionReached: [stage, furthest section] pairs, e.g. [[2, 4]]
 *  - unlockedStages: named unlocks, e.g. "dark-forest", "krasue"
 *  - perks: things kept between levels, e.g. "subao-ve-start"
 */
export type QuestProgressLocal = {
  realmsDone: number[];
  sectionReached: [number, number][];
  unlockedStages: string[];
  perks: string[];
};

const EXTRA_KEY = "jalca-quest-account-v1";

type Wire = {
  realmsDone: bigint[];
  sectionReached: [bigint, bigint][];
  unlockedStages: string[];
  perks: string[];
  updatedAt: bigint;
};
type ProgressActor = {
  getMyQuestProgress?: () => Promise<Wire>;
  saveMyQuestProgress?: (p: Wire) => Promise<Wire>;
  removeMyQuestPerks?: (perks: string[]) => Promise<Wire>;
};

function emptyProgress(): QuestProgressLocal {
  return { realmsDone: [], sectionReached: [], unlockedStages: [], perks: [] };
}

function readRealms(): number[] {
  try {
    const raw = window.localStorage.getItem(REALM_DONE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed)
      ? parsed.filter((n): n is number => typeof n === "number")
      : [];
  } catch {
    return [];
  }
}

/** This browser's copy of the progress. */
export function readLocalProgress(): QuestProgressLocal {
  const out = emptyProgress();
  try {
    if (typeof window === "undefined") return out;
    out.realmsDone = readRealms();
    const raw = window.localStorage.getItem(EXTRA_KEY);
    const p = raw ? (JSON.parse(raw) as Partial<QuestProgressLocal>) : {};
    if (Array.isArray(p.sectionReached)) {
      out.sectionReached = p.sectionReached.filter(
        (x): x is [number, number] =>
          Array.isArray(x) && typeof x[0] === "number" && typeof x[1] === "number",
      );
    }
    if (Array.isArray(p.unlockedStages)) {
      out.unlockedStages = p.unlockedStages.filter((x) => typeof x === "string");
    }
    if (Array.isArray(p.perks)) {
      out.perks = p.perks.filter((x) => typeof x === "string");
    }
  } catch {
    // Storage unavailable: start from nothing.
  }
  return out;
}

function writeLocalProgress(p: QuestProgressLocal): void {
  try {
    window.localStorage.setItem(REALM_DONE_KEY, JSON.stringify(p.realmsDone));
    window.localStorage.setItem(
      EXTRA_KEY,
      JSON.stringify({
        sectionReached: p.sectionReached,
        unlockedStages: p.unlockedStages,
        perks: p.perks,
      }),
    );
  } catch {
    // Storage unavailable: the account copy still holds the progress.
  }
}

/** Merge two copies; the result is never behind either one. */
export function mergeProgress(
  a: QuestProgressLocal,
  b: QuestProgressLocal,
): QuestProgressLocal {
  const union = <T,>(x: T[], y: T[]) => [...new Set([...x, ...y])];
  const sections = new Map<number, number>();
  for (const [stage, sec] of [...a.sectionReached, ...b.sectionReached]) {
    sections.set(stage, Math.max(sections.get(stage) ?? 0, sec));
  }
  return {
    realmsDone: union(a.realmsDone, b.realmsDone).sort((x, y) => x - y),
    sectionReached: [...sections.entries()].sort((x, y) => x[0] - y[0]),
    unlockedStages: union(a.unlockedStages, b.unlockedStages),
    perks: union(a.perks, b.perks),
  };
}

/** The highest level beaten in a stage (0 when none); stage 1 has 6 levels. */
export function levelsBeaten(stage: number, p: QuestProgressLocal = readLocalProgress()): number {
  if (stage === 1 && p.realmsDone.includes(1)) return 6;
  return p.sectionReached.find(([s]) => s === stage)?.[1] ?? 0;
}

function same(a: QuestProgressLocal, b: QuestProgressLocal): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function fromWire(w: Wire): QuestProgressLocal {
  return {
    realmsDone: w.realmsDone.map(Number),
    sectionReached: w.sectionReached.map(([s, n]) => [Number(s), Number(n)]),
    unlockedStages: [...w.unlockedStages],
    perks: [...w.perks],
  };
}

function toWire(p: QuestProgressLocal): Wire {
  return {
    realmsDone: p.realmsDone.map((n) => BigInt(n)),
    sectionReached: p.sectionReached.map(([s, n]) => [BigInt(s), BigInt(n)]),
    unlockedStages: p.unlockedStages,
    perks: p.perks,
    updatedAt: 0n,
  };
}

/**
 * Pull the account copy, merge it with this browser's copy, keep the result in
 * both places. Returns true when this browser's copy changed. Quietly does
 * nothing when the backend is not reachable or the player is signed out.
 */
export async function syncQuestProgress(): Promise<boolean> {
  try {
    const actor = (await getActor()) as unknown as ProgressActor;
    if (!actor.getMyQuestProgress || !actor.saveMyQuestProgress) return false;
    const local = readLocalProgress();
    const remote = fromWire(await actor.getMyQuestProgress());
    const merged = mergeProgress(local, remote);
    const changedHere = !same(merged, local);
    if (changedHere) writeLocalProgress(merged);
    if (!same(merged, remote)) {
      await actor.saveMyQuestProgress(toWire(merged));
    }
    return changedHere;
  } catch {
    return false;
  }
}

/**
 * Take perks out of the progress ("Redo quest"). A signed-in player's account is asked first, because the
 * account copy is merged back in on every sync and would bring the perks back; only when it has let them go
 * are they taken out of this browser too. Returns "failed" (the account could not be reached) or "old-server" (the
 * server has not been updated to know the call yet), having changed nothing.
 */
export async function removeQuestPerks(remove: string[], signedIn: boolean, opts: { keepHeld?: boolean } = {}): Promise<true | "old-server" | "failed"> {
  if (remove.length === 0) return true;
  if (signedIn) {
    try {
      const actor = (await getActor()) as unknown as ProgressActor;
      if (!actor.removeMyQuestPerks) return "old-server";
      await actor.removeMyQuestPerks(remove);
    } catch (e) {
      // A canister that was not updated yet has no such method.
      return /no (update|query) method|has no method|not a function/i.test(String(e)) ? "old-server" : "failed";
    }
  }
  const gone = new Set(remove);
  const local = readLocalProgress();
  writeLocalProgress({ ...local, perks: local.perks.filter((p) => !gone.has(p)) });
  if (!opts.keepHeld) {
    try {
      window.localStorage.removeItem("jalca-held");
    } catch {
      // Storage unavailable: nothing is held here.
    }
  }
  return true;
}

/** Record progress locally and, when signed in, in the account. */
export function recordQuestProgress(
  change: Partial<QuestProgressLocal>,
  signedIn: boolean,
): void {
  const merged = mergeProgress(readLocalProgress(), {
    ...emptyProgress(),
    ...change,
  });
  writeLocalProgress(merged);
  if (signedIn) void syncQuestProgress();
}

/**
 * Sync when the player signs in. The number it returns goes up whenever the
 * account brought in something new, so a screen can redraw.
 */
export function useQuestProgressSync(): number {
  const { identity } = useInternetIdentity();
  const [version, setVersion] = useState(0);
  const who = identity ? identity.getPrincipal().toText() : "";
  useEffect(() => {
    if (!who) return;
    let live = true;
    void syncQuestProgress().then((changed) => {
      if (live && changed) setVersion((v) => v + 1);
    });
    return () => {
      live = false;
    };
  }, [who]);
  return version;
}
