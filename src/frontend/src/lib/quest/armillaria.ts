import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { getActor } from "../backend-actor";

/**
 * The Armillaria board: short public posts, newest first. Anyone can read. Only a signed-in, named player can write
 * (the name is the speed-run name), and the backend adds the date itself. After writing, the player must zipline back
 * to the ghost town before writing again; that lock lives in this browser.
 */
export const POST_MAX = 140;

export interface ArmPost {
  id: bigint;
  name: string;
  text: string;
  /** Canister time in nanoseconds. */
  at: bigint;
  mine: boolean;
}

export type PostOutcome = "ok" | "needsName" | "empty" | "tooLong" | "tooSoon" | "blocked" | "error";

type ArmActor = {
  getArmillariaPosts?: () => Promise<ArmPost[]>;
  postArmillaria?: (text: string) => Promise<Record<string, unknown>>;
  deleteArmillaria?: (id: bigint) => Promise<boolean>;
};
const armActor = async () => (await getActor()) as unknown as ArmActor;

export const outcomeText: Record<PostOutcome, string> = {
  ok: "Your words are on the page.",
  needsName: "Choose a name first.",
  empty: "Write something first.",
  tooLong: `Keep it to ${POST_MAX} characters.`,
  tooSoon: "Wait a minute before writing again.",
  blocked: "Those words are not allowed on the page.",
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

/** The newest 50 posts. `unavailable` is true when the backend does not have the board yet. */
export function useArmillariaPosts(enabled: boolean) {
  const { identity } = useInternetIdentity();
  const who = identity ? identity.getPrincipal().toText() : "";
  const query = useQuery<{ posts: ArmPost[]; unavailable: boolean }, Error>({
    queryKey: ["armillaria", who],
    enabled,
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: async () => {
      try {
        const a = await armActor();
        if (typeof a.getArmillariaPosts !== "function") return { posts: [], unavailable: true };
        return { posts: await a.getArmillariaPosts(), unavailable: false };
      } catch {
        return { posts: [], unavailable: false };
      }
    },
  });
  return { posts: query.data?.posts ?? [], unavailable: query.data?.unavailable ?? false, loading: query.isLoading, refetch: query.refetch };
}

export function useWriteArmillaria() {
  const qc = useQueryClient();
  const post = useCallback(
    async (text: string): Promise<PostOutcome> => {
      try {
        const a = await armActor();
        if (typeof a.postArmillaria !== "function") return "error";
        const r = await a.postArmillaria(text);
        const key = (Object.keys(r)[0] ?? "error") as PostOutcome;
        if (key === "ok") await qc.invalidateQueries({ queryKey: ["armillaria"] });
        return key in outcomeText ? key : "error";
      } catch {
        return "error";
      }
    },
    [qc],
  );
  const remove = useCallback(
    async (id: bigint): Promise<boolean> => {
      try {
        const a = await armActor();
        const ok = (await a.deleteArmillaria?.(id)) ?? false;
        if (ok) await qc.invalidateQueries({ queryKey: ["armillaria"] });
        return ok;
      } catch {
        return false;
      }
    },
    [qc],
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
