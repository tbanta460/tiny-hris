"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useApi } from "../useApi";
import { useGuildUiStore } from "@/Stores/ui/useGuildUiStore";
export function useLogoutMutation() {
  const api = useApi();
  const client = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: async () => {
      await api.post("auth/logout", {});
    },
    onSuccess: async () => {
      await client.cancelQueries();
      client.clear();
      useGuildUiStore.getState().clear();
      router.replace("/login");
      router.refresh();
    },
  });
}
