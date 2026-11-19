"use client";
import { useGuildMutation } from "./useGuildMutation";
export function useNextDayMutation(accountId: string) {
  const mutation = useGuildMutation(accountId);
  return {
    ...mutation,
    mutate: () => mutation.mutate(["nextDay"]),
    mutateAsync: () => mutation.mutateAsync(["nextDay"]),
  };
}
