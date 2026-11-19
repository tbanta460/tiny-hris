"use client";
import { useResourceQuery } from "../guild/useResourceQuery";
export function useRequestDetailQuery(accountId: string, id: string) {
  return useResourceQuery(
    accountId,
    "requests",
    { id },
    !!id,
    `requests/${encodeURIComponent(id)}`,
  );
}
