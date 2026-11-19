"use client";
import { useResourceListQuery } from "../guild/useResourceQuery";
export function useMembersListQuery(
  accountId: string,
  enabled = true,
  params: import("../guild/useResourceQuery").QueryParams = {},
) {
  return useResourceListQuery(accountId, "members", params, enabled);
}
