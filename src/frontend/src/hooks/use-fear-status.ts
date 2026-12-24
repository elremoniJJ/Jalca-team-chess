import { useQuery } from "@tanstack/react-query";
import { useActorState } from "../lib/backend-actor";
import { getGamePollMs } from "../lib/poll-interval";

/**
 * use-fear-status: how many more moves each team must make without moving any
 * piece forward (Hex fear spells Noisa, Runray, Tin Twung). 0 = not frightened.
 * Called through a narrow type so the app still builds before the generated
 * backend bindings are refreshed.
 */
export type FearStatus = { white: number; black: number };
type FearActor = { getFearStatus?: () => Promise<{ white: bigint; black: bigint }> };

export function useFearStatus(): FearStatus {
  const { actor } = useActorState();
  const query = useQuery<FearStatus, Error>({
    queryKey: ["fearStatus"],
    enabled: !!actor,
    refetchInterval: getGamePollMs(),
    queryFn: async () => {
      const a = actor as unknown as FearActor | null;
      if (!a?.getFearStatus) return { white: 0, black: 0 };
      const r = await a.getFearStatus();
      return { white: Number(r.white), black: Number(r.black) };
    },
  });
  return query.data ?? { white: 0, black: 0 };
}
