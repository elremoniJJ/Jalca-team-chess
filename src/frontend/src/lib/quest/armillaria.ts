import { createActorWithConfig, useInternetIdentity } from "@caffeineai/core-infrastructure";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { createActor } from "../../backend";

/**
 * The Armillaria board: short public posts, newest first, every one kept. Anyone can read. Only a signed-in player can write, and the
 * backend adds the date itself. No names are shown, and no words are filtered. After writing, the player must zipline back
 * to the ghost town before writing again; that lock lives in this browser.
 */
export const POST_MAX = 140;

export interface ArmPost {
  id: bigint;
  text: string;
  /** Canister time in nanoseconds. */
  at: bigint;
  mine: boolean;
}

export type PostOutcome = "ok" | "empty" | "tooLong" | "tooSoon" | "notSignedIn" | "error";

export interface ArmPage {
  /** The number of the newest entry (0 when the sheet is bare). */
  highest: bigint;
  /** How many entries there are in all. */
  count: bigint;
  /** Up to 40 entries, newest first. */
  posts: ArmPost[];
}
const EMPTY_PAGE: ArmPage = { highest: 0n, count: 0n, posts: [] };
/** The jump-to field only appears when there are more entries than this. */
export const JUMP_FROM = 20;

type ArmActor = {
  getArmillariaPage?: (center: [] | [bigint]) => Promise<ArmPage>;
  postArmillaria?: (text: string) => Promise<Record<string, unknown>>;
  deleteArmillaria?: (id: bigint) => Promise<boolean>;
};
type Who = ReturnType<typeof useInternetIdentity>["identity"];
// The sheet builds its own actor from the identity it was handed, so a signed-in player is never sent as anonymous
// (the shared accessor only learns the identity when another screen has mounted).
const actorCache = new Map<string, Promise<ArmActor>>();
const armActor = (identity: Who): Promise<ArmActor> => {
  const key = identity ? identity.getPrincipal().toText() : "anonymous";
  const have = actorCache.get(key);
  if (have) return have;
  const p: Promise<ArmActor> = createActorWithConfig(createActor, identity ? { agentOptions: { identity } } : undefined).then(
    (a) => a as unknown as ArmActor,
  );
  p.catch(() => actorCache.delete(key));
  actorCache.set(key, p);
  return p;
};

export const outcomeText: Record<PostOutcome, string> = {
  ok: "Your words are on the page.",
  empty: "Write something first.",
  tooLong: `Keep it to ${POST_MAX} characters.`,
  tooSoon: "Wait a minute before writing again.",
  notSignedIn: "Only signed-in players can write on the sheet.",
  error: "The page did not answer. Try again in a moment.",
};

/** "26 Dec 2026". */
export function postDate(at: bigint): string {
  try {
    return new Date(Number(at / 1_000_000n)).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return "";
  }
}

/**
 * One page of the sheet. `center` is an entry number to build the page around (null = the newest page). `unavailable`
 * is true when the backend does not have the board yet.
 */
export function useArmillariaPage(enabled: boolean, center: bigint | null) {
  const { identity } = useInternetIdentity();
  const who = identity ? identity.getPrincipal().toText() : "";
  const query = useQuery<{ page: ArmPage; unavailable: boolean }, Error>({
    queryKey: ["armillaria", who, center === null ? "newest" : String(center)],
    enabled,
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: async () => {
      try {
        const a = await armActor(identity);
        if (typeof a.getArmillariaPage !== "function") return { page: EMPTY_PAGE, unavailable: true };
        return { page: await a.getArmillariaPage(center === null ? [] : [center]), unavailable: false };
      } catch {
        return { page: EMPTY_PAGE, unavailable: false };
      }
    },
  });
  return { page: query.data?.page ?? EMPTY_PAGE, unavailable: query.data?.unavailable ?? false, loading: query.isLoading, refetch: query.refetch };
}

export function useWriteArmillaria() {
  const qc = useQueryClient();
  const { identity } = useInternetIdentity();
  const post = useCallback(
    async (text: string): Promise<PostOutcome> => {
      try {
        const a = await armActor(identity);
        if (typeof a.postArmillaria !== "function") return "error";
        const r = await a.postArmillaria(text);
        const key = (Object.keys(r)[0] ?? "error") as PostOutcome;
        if (key === "ok") await qc.invalidateQueries({ queryKey: ["armillaria"] });
        return key in outcomeText ? key : "error";
      } catch {
        return "error";
      }
    },
    [qc, identity],
  );
  const remove = useCallback(
    async (id: bigint): Promise<boolean> => {
      try {
        const a = await armActor(identity);
        const ok = (await a.deleteArmillaria?.(id)) ?? false;
        if (ok) await qc.invalidateQueries({ queryKey: ["armillaria"] });
        return ok;
      } catch {
        return false;
      }
    },
    [qc, identity],
  );
  return { post, remove };
}

// ---- the lock: one post per trip

const lockKey = (who: string) => `jalca-arm-lock-v1:${who || "anon"}`;
export function isWriteLocked(who: string): boolean {
  try {
    return window.localStorage.getItem(lockKey(who)) === "1";
  } catch {
    return false;
  }
}
export function setWriteLocked(who: string, on: boolean) {
  try {
    if (on) window.localStorage.setItem(lockKey(who), "1");
    else window.localStorage.removeItem(lockKey(who));
  } catch {
    /* the lock just will not be remembered */
  }
}
