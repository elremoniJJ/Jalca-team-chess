import { useQuery } from "@tanstack/react-query";
import { useActorState } from "../lib/backend-actor";
import { getGamePollMs } from "../lib/poll-interval";

/**
 * use-diseased-pieces: the pieces carrying a Hex disease (Be Ben, Rat Ben,
 * Be Neyum Ben, Rat Neyum Ben, Be Hoaitoo), by square. `spreads` marks the
 * Be Hoaitoo carrier. Polled with the same cadence as the rest of the game.
 * The call is made through a narrow type so the app still builds before the
 * generated backend bindings are refreshed.
 */
export type DiseasedSquare = { square: number; spreads: boolean };
type Row = { square: bigint; turnsLeft: bigint; spreads: boolean };
type DiseaseActor = { getDiseasedPieces?: () => Promise<Row[]> };

export function useDiseasedPieces(): DiseasedSquare[] {
  const { actor } = useActorState();
  const query = useQuery<DiseasedSquare[], Error>({
    queryKey: ["diseasedPieces"],
    enabled: !!actor,
    refetchInterval: getGamePollMs(),
    queryFn: async () => {
      const a = actor as unknown as DiseaseActor | null;
      if (!a?.getDiseasedPieces) return [];
      const rows = await a.getDiseasedPieces();
      return rows.map((r) => ({ square: Number(r.square), spreads: r.spreads }));
    },
  });
  return query.data ?? [];
}
