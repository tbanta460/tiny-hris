import type { GuildNotice, GuildState } from "./guild";
export type AccountView = {
  id: string;
  username: string;
  role: "player" | "admin";
};
export type GuildResource =
  | "summary"
  | "members"
  | "requests"
  | "expeditions"
  | "world"
  | "institutions"
  | "equipment"
  | "recruitment"
  | "dungeon"
  | "stories"
  | "reports";
export type GuildCounts = {
  members: number;
  ready: number;
  injured: number;
  requests: number;
  applicants: number;
  expeditions: number;
  dungeonRuns: number;
  unread: number;
};
export type ResourceResponse = {
  data: Partial<GuildState>;
  revision: number;
  guildId: string;
  counts?: GuildCounts;
  adminEnabled?: boolean;
  page?: number;
  hasMore?: boolean;
  total?: number;
  statusCounts?: Record<string, number>;
};
export type CommandResponse = {
  ok: boolean;
  revision: number;
  changed: GuildResource[];
  notice?: GuildNotice | null;
  conflict?: boolean;
};
export type ApiErrorBody = {
  error: string;
  code?: string;
  revision?: number;
  changed?: GuildResource[];
  notice?: GuildNotice | null;
};
