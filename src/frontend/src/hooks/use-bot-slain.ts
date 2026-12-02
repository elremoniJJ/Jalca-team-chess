import { useQuery } from "@tanstack/react-query";
import { useActorState } from "../lib/backend-actor";

/**
 * use-bot-slain: which logged-in players have checkmated which Jalca bots.
 * Returns a map from roster key to six counters (rotation order). It refreshes
 * every 15 seconds and is empty until the backend answers. The call is made
 * through a narrow type so the app still builds before the generated backend
 * bindings are refreshed.
 */
type SlainRow = { principal: string; slain: bigint[] };
type SlainActor = { getPlayerSlain?: () => Promise<SlainRow[]> };

export function useBotSlain(): Record<string, number[]> {
  const { actor } = useActorState();
  const query = useQuery<Record<string, number[]>, Error>({
    queryKey: ["playerSlain"],
    enabled: !!actor,
    refetchInterval: 15000,
    queryFn: async () => {
      const a = actor as unknown as SlainActor | null;
      if (!a?.getPlayerSlain) return {};
      const rows = await a.getPlayerSlain();
      const out: Record<string, number[]> = {};
      for (const r of rows) out[r.principal] = r.slain.map((n) => Number(n));
      return out;
    },
  });
  return query.data ?? {};
}
