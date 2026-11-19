"use client";
import { useQuery } from "@tanstack/react-query";
import { useApi } from "../useApi";
import { keys } from "../keys";
import type { AccountView } from "./types";
export function useMe() {
  const api = useApi();
  return useQuery({
    queryKey: keys.auth,
    queryFn: async ({ signal }) =>
      (await api.get<{ account: AccountView }>("auth/me", { signal })).data
        .account,
    retry: false,
  });
}
