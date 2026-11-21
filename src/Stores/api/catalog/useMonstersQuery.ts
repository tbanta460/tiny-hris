"use client";
import { useQuery } from "@tanstack/react-query";
import { useApi } from "../useApi";
import type { MonsterDefinition } from "@/Types/monster";
export function useMonstersQuery(accountId: string) {
  const api = useApi();
  return useQuery({
    queryKey: ["guild", accountId, "catalog", "monsters", 2],
    staleTime: 3600000,
    queryFn: async ({ signal }) =>
      (await api.get<{ data: MonsterDefinition[] }>("monsters", { signal }))
        .data.data,
  });
}
