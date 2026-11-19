"use client";
import { useResourceListQuery } from "../guild/useResourceQuery";
export function useRequestsListQuery(
  accountId: string,
  enabled = true,
  params: import("../guild/useResourceQuery").QueryParams = {},
) {
  return useResourceListQuery(accountId, "requests", params, enabled);
}
