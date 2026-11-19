"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useApi } from "../useApi";
import { keys } from "../keys";
import type { Credentials, AccountView } from "./types";
import { useGuildUiStore } from "@/Stores/ui/useGuildUiStore";
export function useLoginMutation(mode: "login" | "register" = "login") {
  const api = useApi();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (input: Credentials) =>
      (await api.post<{ account: AccountView }>(`auth/${mode}`, input)).data
        .account,
    onSuccess: async (account) => {
      await client.cancelQueries();
      client.clear();
      useGuildUiStore.getState().clear();
      client.setQueryData(keys.auth, account);
    },
  });
}
