"use client";
import { useResourceQuery } from "../guild/useResourceQuery";
export function useMemberDetailQuery(
  accountId: string,
  id: string | undefined,
) {
  return useResourceQuery(
    accountId,
    "members",
    { id },
    !!id,
    id ? `members/${encodeURIComponent(id)}` : undefined,
  );
}
