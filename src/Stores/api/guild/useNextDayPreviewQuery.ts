"use client";
import { useQuery } from "@tanstack/react-query";
import { useApi } from "../useApi";
export type DayPreview = {
  upkeep: number;
  living: number;
  due: { id: string; name: string; status: string }[];
  returningExpeditions: number;
  returningDungeon: number;
  untreated: boolean;
};
export function useNextDayPreviewQuery(accountId: string, day: number) {
  const api = useApi();
  return useQuery({
    queryKey: ["guild", accountId, "summary", "day-preview", day],
    queryFn: async ({ signal }) =>
      (await api.get<DayPreview>("guild/day-preview", { signal })).data,
  });
}
