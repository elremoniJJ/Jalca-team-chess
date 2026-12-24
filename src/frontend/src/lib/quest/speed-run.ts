import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { getActor } from "../backend-actor";

/**
 * Quest speed runs. Only a player signed in with Internet Identity who also
 * has an in-game name takes part: nobody else gets a clock or a place on the
 * board. The backend measures the time itself; this file only starts and
 * stops the clock and shows the results.
 *
 * Level keys are "<stage>-<level>": Kingdom level 4 is "1-4"; The Chase step
 * 5 (3.1, counted from 1) is "2-5". The calls go through a narrow type so the
 * app still builds before the generated backend bindings are refreshed.
 */
export interface SpeedEntry {
  name: string;
  ms: bigint;
}
export interface SpeedBoard {
  levels: [string, SpeedEntry[]][];
  stages: [bigint, SpeedEntry[]][];
  mine: [string, bigint][];
}
/** Candid optionals arrive as [] or [value]; accept null/plain values too. */
function unopt<T>(v: unknown): T | null {
  if (Array.isArray(v)) return v.length > 0 ? (v[0] as T) : null;
  return (v as T | null | undefined) ?? null;
}
type SpeedActor = {
  getMySpeedRunName?: () => Promise<unknown>;
  startSpeedLevel?: (key: string) => Promise<boolean>;
  finishSpeedLevel?: (key: string) => Promise<unknown>;
  setSpeedRunName?: (name: string) => Promise<boolean>;
  getSpeedBoard?: () => Promise<SpeedBoard>;
};

/** How many levels each stage's speed time is added up over. */
export const STAGE_LEVELS: Record<number, number> = { 1: 6, 2: 6 };

export const levelKey = (stage: number, n: number) => `${stage}-${n}`;

/** 83456 -> "1:23.4"; an hour or more -> "1:02:03". */
export function formatMs(ms: number | bigint): string {
  const total = Math.max(0, Number(ms));
  const tenths = Math.floor((total % 1000) / 100);
  const secs = Math.floor(total / 1000) % 60;
  const mins = Math.floor(total / 60000) % 60;
  const hours = Math.floor(total / 3600000);
  const two = (n: number) => String(n).padStart(2, "0");
  if (hours > 0) return `${hours}:${two(mins)}:${two(secs)}`;
  return `${mins}:${two(secs)}.${tenths}`;
}

async function speedActor(): Promise<SpeedActor> {
  return (await getActor()) as unknown as SpeedActor;
}

/**
 * The player's own switch and the clock, shared by every Quest screen so the
 * corner badge can show them. The switch is remembered in this browser.
 */
const ON_KEY = "jalca-speedrun-on-v1";
function readOn(): boolean {
  try {
    return window.localStorage.getItem(ON_KEY) === "1";
  } catch {
    return false;
  }
}
export interface SpeedUi {
  /** The player switched the speed run on. */
  on: boolean;
  /** When the running clock started (ms since epoch), or null. */
  startedAt: number | null;
  /** The result of the last finished level, shown briefly. */
  note: { text: string; until: number } | null;
}
let ui: SpeedUi = { on: readOn(), startedAt: null, note: null };
const listeners = new Set<() => void>();
function setUi(patch: Partial<SpeedUi>) {
  ui = { ...ui, ...patch };
  for (const f of listeners) f();
}
export function useSpeedUi(): SpeedUi {
  return useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => ui,
  );
}
export function setSpeedRunOn(on: boolean) {
  try {
    window.localStorage.setItem(ON_KEY, on ? "1" : "0");
  } catch {
    /* the switch just will not be remembered */
  }
  setUi({ on, startedAt: on ? ui.startedAt : null });
}

export interface SpeedName {
  /** The saved speed-run name, or null when none is set. */
  name: string | null;
  /** True when the backend does not have the speed-run calls yet. */
  unavailable: boolean;
  loading: boolean;
}

/** The player's speed-run name (chosen in Quest, saved against their Internet Identity). */
export function useSpeedRunName(): SpeedName {
  const { identity, isAuthenticated } = useInternetIdentity();
  const who = identity ? identity.getPrincipal().toText() : "";
  const query = useQuery<{ name: string | null; unavailable: boolean }, Error>({
    queryKey: ["speedRunName", who],
    enabled: isAuthenticated && who !== "",
    staleTime: 30_000,
    queryFn: async () => {
      try {
        const a = await speedActor();
        if (typeof a.getMySpeedRunName !== "function") return { name: null, unavailable: true };
        return { name: unopt<string>(await a.getMySpeedRunName()), unavailable: false };
      } catch {
        return { name: null, unavailable: false };
      }
    },
  });
  return {
    name: isAuthenticated ? (query.data?.name ?? null) : null,
    unavailable: query.data?.unavailable ?? false,
    loading: isAuthenticated && query.isLoading,
  };
}

/** Save the player's speed-run name; resolves true when the backend accepted it. */
export function useSaveSpeedRunName(): (name: string) => Promise<boolean> {
  const qc = useQueryClient();
  return useCallback(
    async (name: string) => {
      try {
        const a = await speedActor();
        const ok = (await a.setSpeedRunName?.(name.trim())) ?? false;
        if (ok) await qc.invalidateQueries({ queryKey: ["speedRunName"] });
        return ok;
      } catch {
        return false;
      }
    },
    [qc],
  );
}

/** The top 3 per level and stage, and the player's own times. */
export function useSpeedBoard(): SpeedBoard | null {
  const { identity } = useInternetIdentity();
  const who = identity ? identity.getPrincipal().toText() : "";
  const query = useQuery<SpeedBoard | null, Error>({
    queryKey: ["speedBoard", who],
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: async () => {
      try {
        const a = await speedActor();
        return (await a.getSpeedBoard?.()) ?? null;
      } catch {
        return null;
      }
    },
  });
  return query.data ?? null;
}

export interface SpeedRun {
  /** True when this player is taking part (signed in, switched on, named). */
  eligible: boolean;
  /** Stop the clock after a win; resolves to the recorded time, if any. */
  finish: () => Promise<number | null>;
}

/**
 * The clock for one level. It runs only when the player has switched the
 * speed run on and has a speed-run name. Starts when `key` becomes non-null
 * (and restarts if it changes), keeps running through retries, and stops when
 * `finish` is called after the win.
 */
export function useSpeedRun(key: string | null): SpeedRun {
  const { name } = useSpeedRunName();
  const { on } = useSpeedUi();
  const eligible = on && name !== null && key !== null;

  useEffect(() => {
    setUi({ startedAt: null });
    if (!eligible || key === null) return;
    let live = true;
    const t0 = Date.now();
    void speedActor()
      .then((a) => a.startSpeedLevel?.(key))
      .then((ok) => {
        if (live) {
          setUi(ok ? { startedAt: t0 } : { note: { text: "Clock did not start", until: Date.now() + 5000 } });
        }
      })
      .catch(() => {
        if (live) setUi({ note: { text: "Clock did not start", until: Date.now() + 5000 } });
      });
    return () => {
      live = false;
      setUi({ startedAt: null });
    };
  }, [eligible, key]);

  const finish = useCallback(async (): Promise<number | null> => {
    if (!eligible || key === null || ui.startedAt === null) return null;
    try {
      const a = await speedActor();
      const ms = unopt<bigint>(await a.finishSpeedLevel?.(key));
      const result = ms === null ? null : Number(ms);
      setUi({
        startedAt: null,
        note: {
          text: result === null ? "Time not saved" : `Saved ${formatMs(result)}`,
          until: Date.now() + 6000,
        },
      });
      return result;
    } catch {
      setUi({ note: { text: "Time not saved", until: Date.now() + 6000 } });
      return null;
    }
  }, [eligible, key]);

  return { eligible, finish };
}

/**
 * The Chase has 13 steps but 6 levels: 1.1 and 1.2 are one level, 2.1 and 2.2
 * are one level, and so on. This gives the level (1-6) of each step, in order.
 */
export const STAGE2_GROUP = [1, 1, 2, 2, 3, 3, 4, 4, 4, 5, 5, 6, 6];

/** Names of The Chase's 6 levels, for the speed run board. */
export const STAGE2_LABELS = [
  "Level 1: the sewer and the Rat King",
  "Level 2: the outfall and the slime",
  "Level 3: the road and the traffic officer",
  "Level 4: the balloon, the crab-man and Tricky Jalca",
  "Level 5: story time and Khru Kai Kaew",
  "Level 6: the trance and the two Juggernauts",
];

/** The top 3 entries of a level (or stage total) from the board. */
export function topFor(board: SpeedBoard | null, key: string): SpeedEntry[] {
  return board?.levels.find(([k]) => k === key)?.[1] ?? [];
}
export function topForStage(board: SpeedBoard | null, stage: number): SpeedEntry[] {
  return board?.stages.find(([s]) => Number(s) === stage)?.[1] ?? [];
}
export function myBest(board: SpeedBoard | null, key: string): bigint | null {
  return board?.mine.find(([k]) => k === key)?.[1] ?? null;
}
/** The player's stage total, or null until every level of the stage has a time. */
export function myStageTotal(board: SpeedBoard | null, stage: number): number | null {
  const count = STAGE_LEVELS[stage] ?? 0;
  if (!board || count === 0) return null;
  let total = 0;
  for (let n = 1; n <= count; n++) {
    const t = myBest(board, levelKey(stage, n));
    if (t === null) return null;
    total += Number(t);
  }
  return total;
}
