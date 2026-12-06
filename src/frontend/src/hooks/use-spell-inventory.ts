import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { DestinationInfo, InventoryItem } from "../backend";
import { getActor, useActorState } from "../lib/backend-actor";

/**
 * The player's own spells (kept in their Internet Identity account, or as
 * temporary guest spells) and the choice of where the next earned spell goes.
 */

const MY_SPELLS_KEY = "mySpells";
const REWARD_DESTINATION_KEY = "rewardDestination";

export function useMySpells(rosterKey: string, enabled = true) {
  const { principal } = useActorState();
  return useQuery<InventoryItem[]>({
    queryKey: [MY_SPELLS_KEY, rosterKey, principal ?? "guest"],
    queryFn: async () => {
      const actor = await getActor();
      return actor.getMySpells(rosterKey);
    },
    enabled: enabled && rosterKey !== "",
    refetchInterval: 5000,
    staleTime: 2000,
  });
}

export function useRewardDestination(rosterKey: string, enabled = true) {
  const { principal } = useActorState();
  return useQuery<DestinationInfo>({
    queryKey: [REWARD_DESTINATION_KEY, rosterKey, principal ?? "guest"],
    queryFn: async () => {
      const actor = await getActor();
      return actor.getRewardDestination(rosterKey);
    },
    enabled: enabled && rosterKey !== "",
    refetchInterval: 15000,
    staleTime: 5000,
  });
}

/** Choose where the next earned spell goes: true = wallet, false = account. */
export function useSetRewardDestination(rosterKey: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (wallet: boolean) => {
      const actor = await getActor();
      await actor.setRewardDestination(rosterKey, wallet);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [REWARD_DESTINATION_KEY] });
    },
  });
}

/** Cast a spell from the player's own spells instead of burning an NFT. */
export function useCastFromSpells(rosterKey: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (itemId: bigint) => {
      const actor = await getActor();
      const result = await actor.burnAndPlayFromSpells(rosterKey, itemId);
      if (result.__kind__ === "err") {
        throw new Error(result.err);
      }
      return result;
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: [MY_SPELLS_KEY] });
      void queryClient.invalidateQueries({ queryKey: ["burnState"] });
      void queryClient.invalidateQueries({
        queryKey: ["shieldResolutionSnapshot"],
      });
    },
  });
}
