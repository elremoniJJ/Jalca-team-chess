import { createActorWithConfig, useInternetIdentity } from "@caffeineai/core-infrastructure";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { createActor } from "../../backend";

/**
 * How often Quest mode is entered. Every entry is counted once: a signed-in player under their Internet Identity, a guest
 * under a random anonymous id kept in this browser (clearing the browser's data makes a new guest). Only the owner can
 * read the totals (the backend answers nobody else).
 */
export interface QuestStats {
  guestDevices: bigint;
  identityPlayers: bigint;
  players: { name: string; entries: bigint }[];
}

type StatsActor = {
  recordQuestEntry?: (guestId: [] | [string]) => Promise<void>;
  getQuestStats?: () => Promise<[] | [QuestStats]>;
};
type Who = ReturnType<typeof useInternetIdentity>["identity"];

const GUEST_KEY = "jalca-quest-guest-id";

/** The anonymous id of this browser, made once. */
function guestId(): string {
  try {
    const have = window.localStorage.getItem(GUEST_KEY);
    if (have && have.length >= 8 && have.length <= 64) return have;
    const id = `g-${crypto.randomUUID()}`;
    window.localStorage.setItem(GUEST_KEY, id);
    return id;
  } catch {
    // No storage: this visit counts as a one-off guest.
    return `g-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  }
}

const statsActor = (identity: Who): Promise<StatsActor> =>
  createActorWithConfig(createActor, identity ? { agentOptions: { identity } } : undefined).then((a) => a as unknown as StatsActor);

/**
 * Counts this visit to Quest mode once. A signed-in player is counted as soon as the identity is known; if none appears
 * within a few seconds the visitor is a guest.
 */
export function useRecordQuestEntry(): void {
  const { identity, isAuthenticated } = useInternetIdentity();
  const done = useRef(false);
  const idRef = useRef<Who>(identity);
  idRef.current = identity;
  const send = () => {
    if (done.current) return;
    done.current = true;
    const who = idRef.current;
    statsActor(who)
      .then((a) => a.recordQuestEntry?.(who ? [] : [guestId()]))
      .catch(() => {
        // Counting is never allowed to get in the player's way.
      });
  };
  useEffect(() => {
    if (isAuthenticated && identity) send();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, identity]);
  useEffect(() => {
    const id = window.setTimeout(send, 3000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** The totals for the owner's window: null for everybody else (and while loading). */
export function useQuestStats() {
  const { identity, isAuthenticated } = useInternetIdentity();
  const who = identity ? identity.getPrincipal().toText() : "";
  return useQuery<QuestStats | null, Error>({
    queryKey: ["quest-stats", who],
    enabled: isAuthenticated,
    staleTime: 0,
    refetchOnMount: "always",
    retry: false,
    queryFn: async () => {
      try {
        const a = await statsActor(identity);
        if (typeof a.getQuestStats !== "function") return null;
        const r = await a.getQuestStats();
        return r.length ? r[0] : null;
      } catch {
        return null;
      }
    },
  });
}
