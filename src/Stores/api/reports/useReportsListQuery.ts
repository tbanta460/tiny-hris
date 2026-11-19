"use client";
import {
  useResourceListQuery,
  type QueryParams,
} from "../guild/useResourceQuery";
export function useReportsListQuery(
  accountId: string,
  params: QueryParams = {},
  enabled = true,
) {
  return useResourceListQuery(accountId, "reports", params, enabled);
}
