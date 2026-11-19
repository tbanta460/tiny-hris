"use client";
import { useResourceQuery } from "./useResourceQuery";
export function useGuildSummaryQuery(accountId: string) {
  return useResourceQuery(accountId, "summary");
}
