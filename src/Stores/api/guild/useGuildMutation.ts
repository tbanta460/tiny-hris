"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useApi } from "../useApi";
import { ApiError } from "../client";
import { keys } from "../keys";
import type { CommandResponse, ResourceResponse } from "@/Types/api";
import type { GuildCommand } from "@/server/guild/commands";
import { commandEndpoint } from "@/Types/apiRoutes";
import { useGuildUiStore } from "@/Stores/ui/useGuildUiStore";
const locks = new Set<string>();
export function useGuildMutation(accountId: string) {
  const api = useApi();
  const client = useQueryClient();
  const router = useRouter();
  const invalidate = async () => {
    await client.invalidateQueries({
      queryKey: keys.guild(accountId),
      refetchType: "active",
    });
  };
  return useMutation({
    mutationKey: [...keys.guild(accountId), "command"],
    retry: false,
    mutationFn: async (command: GuildCommand) => {
      if (locks.has(accountId))
        throw new Error("Wait for the previous action to finish.");
      const summary = client.getQueryData<ResourceResponse>([
        ...keys.resource(accountId, "summary"),
        {},
      ]);
      if (!summary) throw new Error("Load guild conditions first.");
      locks.add(accountId);
      try {
        return (
          await api.post<CommandResponse>(commandEndpoint(command), {
            revision: summary.revision,
            command,
          })
        ).data;
      } catch (error) {
        locks.delete(accountId);
        throw error;
      }
    },
    onSuccess: async (result, command) => {
      useGuildUiStore.getState().setNotice(result.notice ?? null);
      try {
        await Promise.all(
          result.changed.map((resource) =>
            client.invalidateQueries({
              queryKey: keys.resource(accountId, resource),
              refetchType: "active",
            }),
          ),
        );
        if (command[0] === "reset") useGuildUiStore.getState().markReset();
      } finally {
        locks.delete(accountId);
      }
    },
    onError: async (error) => {
      if (error.message === "Wait for the previous action to finish.") return;
      try {
        useGuildUiStore
          .getState()
          .setNotice({ tone: "error", text: error.message });
        if (error instanceof ApiError && error.status === 401) {
          await client.cancelQueries();
          client.clear();
          router.replace("/login");
          router.refresh();
        } else await invalidate();
      } finally {
        locks.delete(accountId);
      }
    },
  });
}
