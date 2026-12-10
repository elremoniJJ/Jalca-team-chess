import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { BotChoiceState } from "../backend";
import { getActor, useActorState } from "../lib/backend-actor";

/**
 * use-bot-choice: whether the caller may choose a Jalca opponent now (the only
 * human, no game in progress), the current choice, and the two actions.
 */
export function useBotChoice(enabled: boolean) {
  const { actor } = useActorState();
  return useQuery<BotChoiceState | null, Error>({
    queryKey: ["botChoice"],
    enabled: enabled && !!actor,
    refetchInterval: 3000,
    queryFn: async () => {
      if (!actor) return null;
      return actor.getBotChoiceState();
    },
  });
}

export function useStartVsBot() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      principal,
      tier,
      persona,
    }: { principal: string; tier: number; persona: number }) => {
      const actor = await getActor();
      const result = await actor.startVsBot(principal, BigInt(tier), BigInt(persona));
      if (result !== "ok") throw new Error(result);
      return result;
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["botChoice"] });
      void queryClient.invalidateQueries({ queryKey: ["gameState"] });
    },
  });
}

export function useWaitForHuman() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ principal }: { principal: string }) => {
      const actor = await getActor();
      const result = await actor.waitForHuman(principal);
      if (result !== "ok") throw new Error(result);
      return result;
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["botChoice"] });
      void queryClient.invalidateQueries({ queryKey: ["gameState"] });
    },
  });
}
