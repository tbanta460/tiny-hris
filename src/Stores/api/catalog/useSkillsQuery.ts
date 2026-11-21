"use client";
import { useQuery } from "@tanstack/react-query";
import { useApi } from "../useApi";
import type { MemberSkill } from "@/Types/skills";
export function useSkillsQuery(accountId: string) {
  const api = useApi();
  return useQuery({
    queryKey: ["guild", accountId, "catalog", "skills", 2],
    staleTime: 3600000,
    queryFn: async ({ signal }) =>
      (await api.get<{ data: MemberSkill[] }>("skills", { signal })).data.data,
  });
}
