"use client";
import { useQuery, useInfiniteQuery } from "@tanstack/react-query";
import { useApi } from "../useApi";
import { keys } from "../keys";
import type { GuildResource, ResourceResponse } from "@/Types/api";
export type QueryParams = Record<string, string | number | boolean | undefined>;
export function useResourceQuery(
  accountId: string,
  resource: GuildResource,
  params: QueryParams = {},
  enabled = true,
  path?: string,
) {
  const api = useApi();
  return useQuery({
    queryKey: [...keys.resource(accountId, resource), params],
    enabled: !!accountId && enabled,
    queryFn: async ({ signal }) =>
      (
        await api.get<ResourceResponse>(
          path ?? (resource === "summary" ? "guild/summary" : resource),
          { params, signal },
        )
      ).data,
  });
}
export function useResourceListQuery(
  accountId: string,
  resource: GuildResource,
  params: QueryParams = {},
  enabled = true,
) {
  const api = useApi();
  return useInfiniteQuery({
    queryKey: [...keys.resource(accountId, resource), "list", params],
    enabled: !!accountId && enabled,
    initialPageParam: 1,
    queryFn: async ({ signal, pageParam }) =>
      (
        await api.get<ResourceResponse>(resource, {
          params: { ...params, page: pageParam },
          signal,
        })
      ).data,
    getNextPageParam: (last) =>
      last.hasMore ? (last.page ?? 1) + 1 : undefined,
  });
}
