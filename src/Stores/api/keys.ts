import type { GuildResource } from "@/Types/api";
export const keys = {
  auth: ["auth", "me"] as const,
  guild: (accountId: string) => ["guild", accountId] as const,
  resource: (accountId: string, resource: GuildResource) =>
    ["guild", accountId, resource] as const,
};
