import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { getActor } from "../lib/backend-actor";
import { readChosenSprite } from "../lib/sprites";

/** Everyone's chosen sprite, keyed by roster key. */
export function useSprites(enabled = true) {
  return useQuery<Record<string, string>>({
    queryKey: ["sprites"],
    queryFn: async () => {
      const actor = await getActor();
      const rows = await actor.getSprites();
      const out: Record<string, string> = {};
      for (const [key, sprite] of rows) out[key] = sprite;
      return out;
    },
    enabled,
    refetchInterval: 6000,
    staleTime: 3000,
  });
}

/**
 * Sends this device's chosen sprite to the server once the player is in the
 * game. The server forgets sprites when it upgrades, so this runs again
 * whenever the game screen opens.
 */
export function useSendMySprite(rosterKey: string, isSpectator: boolean) {
  useEffect(() => {
    if (!rosterKey || isSpectator) return;
    let cancelled = false;
    (async () => {
      try {
        const actor = await getActor();
        if (!cancelled) await actor.setSprite(rosterKey, readChosenSprite());
      } catch {
        // The default sprite is used if this fails; nothing to tell the player.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [rosterKey, isSpectator]);
}
