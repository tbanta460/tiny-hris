"use client";
import { createContext, useContext, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useIsMutating } from "@tanstack/react-query";
import type { AccountView, GuildCounts, ResourceResponse } from "@/Types/api";
import type { GuildState, GuildNotice } from "@/Types/guild";
import { useGuildSummaryQuery } from "../api/guild/useGuildSummaryQuery";
import { useResourceQuery } from "../api/guild/useResourceQuery";
import { useMembersListQuery } from "../api/members/useMembersListQuery";
import { useMemberDetailQuery } from "../api/members/useMemberDetailQuery";
import { useRequestsListQuery } from "../api/requests/useRequestsListQuery";
import { useGuildMutation } from "../api/guild/useGuildMutation";
import { useGuildUiStore } from "../ui/useGuildUiStore";
import { keys } from "../api/keys";
import type { GuildActions } from "../guildActions";

export type GuildClient = GuildState &
  GuildActions & {
    account: AccountView;
    counts: GuildCounts;
    adminEnabled: boolean;
    busy: boolean;
    revision: number | null;
    notice: GuildNotice | null;
    resetGeneration: number;
    loadError: string | null;
    load: () => Promise<void>;
    dismissNotice: () => void;
  };
const Context = createContext<GuildClient | null>(null);
const empty: GuildState = {
  guildName: "Guild Manager",
  day: 1,
  gold: 0,
  publicTrust: 0,
  regionalThreat: 0,
  capacity: 0,
  lastSummaryDay: null,
  community: { grainDays: 0, reserveOpened: false },
  westernArc: {
    phase: "village",
    riverDay: null,
    outbreakDay: null,
    outbreakLinked: false,
  },
  storyStarted: {},
  stories: {},
  world: {
    version: 1,
    discovered: {},
    serviceAreas: [],
    incidents: [],
    remains: [],
    prosperity: {},
  },
  members: [],
  requests: [],
  expeditions: [],
  institutions: [],
  equipment: [],
  applicants: [],
  reports: [],
};
const emptyCounts: GuildCounts = {
  members: 0,
  ready: 0,
  injured: 0,
  requests: 0,
  applicants: 0,
  expeditions: 0,
  dungeonRuns: 0,
  unread: 0,
};

export default function GuildDataProvider({
  account,
  children,
}: {
  account: AccountView;
  children: ReactNode;
}) {
  const path = usePathname();
  const ui = useGuildUiStore();
  const memberId = path.startsWith("/adventurers/")
    ? decodeURIComponent(path.split("/")[2])
    : undefined;
  const admin = path === "/admin";
  const storiesEnabled = path === "/stories" || path.startsWith("/stories/");
  const stories = useResourceQuery(account.id, "stories", {}, storiesEnabled);
  const membersEnabled = [
    "/requests",
    "/inventory",
    "/institutions",
    "/recruitment",
    "/imports",
    "/guild",
    "/admin",
    "/world/silverdeep",
  ].includes(path);
  const worldEnabled =
    !!memberId ||
    path === "/" ||
    path === "/dashboard" ||
    path.startsWith("/world") ||
    ["/requests", "/imports", "/monsters", "/guild", "/admin"].includes(path);
  const institutionsEnabled =
    !!memberId ||
    ["/institutions", "/inventory", "/requests", "/admin"].includes(path);
  const equipmentEnabled = !!memberId || membersEnabled;
  const summary = useGuildSummaryQuery(account.id);
  const members = useMembersListQuery(account.id, membersEnabled && !memberId);
  const detail = useMemberDetailQuery(account.id, memberId);
  const requests = useRequestsListQuery(
    account.id,
    ["/imports", "/admin"].includes(path) ||
      (path.startsWith("/world/") && path !== "/world/silverdeep"),
  );
  const world = useResourceQuery(account.id, "world", { admin }, worldEnabled);
  const institutions = useResourceQuery(
    account.id,
    "institutions",
    {},
    institutionsEnabled,
  );
  const equipment = useResourceQuery(
    account.id,
    "equipment",
    { memberId },
    equipmentEnabled,
  );
  const expeditions = useResourceQuery(
    account.id,
    "expeditions",
    {},
    ["/requests", "/admin"].includes(path),
  );
  const recruitment = useResourceQuery(
    account.id,
    "recruitment",
    {},
    path === "/recruitment" || admin,
  );
  const dungeon = useResourceQuery(
    account.id,
    "dungeon",
    {},
    path === "/world/silverdeep" || admin,
  );
  const mutation = useGuildMutation(account.id);
  const pending = useIsMutating({
    mutationKey: [...keys.guild(account.id), "command"],
  });
  const active = [
    storiesEnabled ? stories : null,
    worldEnabled ? world : null,
    institutionsEnabled ? institutions : null,
    equipmentEnabled ? equipment : null,
    membersEnabled && !memberId ? members : null,
    memberId ? detail : null,
    ["/imports", "/admin"].includes(path) ||
    (path.startsWith("/world/") && path !== "/world/silverdeep")
      ? requests
      : null,
    ["/requests", "/admin"].includes(path) ? expeditions : null,
    path === "/recruitment" || admin ? recruitment : null,
    path === "/world/silverdeep" || admin ? dungeon : null,
  ].filter((query) => query !== null);
  const resources: Partial<GuildState>[] = [];
  const collect = (response: ResourceResponse | undefined) => {
    if (response) resources.push(response.data);
  };
  if (membersEnabled && !memberId && members.data)
    resources.push({
      members: members.data.pages.flatMap((page) => page.data.members ?? []),
    });
  if (memberId) collect(detail.data);
  if (requests.data && active.includes(requests))
    resources.push({
      requests: requests.data.pages.flatMap((page) => page.data.requests ?? []),
    });
  for (const query of [
    stories,
    world,
    institutions,
    equipment,
    expeditions,
    recruitment,
    dungeon,
  ])
    if (active.includes(query)) collect(query.data);
  const error = summary.error ?? active.find((query) => query.error)?.error;
  const loading = summary.isPending || active.some((query) => query.isPending);
  const send: GuildActions["runCommand"] = async (command) => {
    try {
      await mutation.mutateAsync(command);
      return true;
    } catch {
      return false;
    }
  };
  const actions: GuildActions = {
    runCommand: send,
    enterDungeon: (...args) => send(["enterDungeon", ...args]),
    dispatch: (...args) => send(["dispatch", ...args]),
    recruit: (id) => send(["recruit", id]),
    schedule: (id, institution, training) =>
      send(
        training
          ? ["schedule", id, institution, training]
          : ["schedule", id, institution],
      ),
    buyEquipment: (...args) => send(["buyEquipment", ...args]),
    purchaseStock: (...args) => send(["purchaseStock", ...args]),
    claimLoot: (...args) => send(["claimLoot", ...args]),
    rest: (id) => send(["rest", id]),
    examine: (id) => send(["examine", id]),
    equip: (id, member) => send(["equip", id, member ?? null]),
    partner: (id) => send(["partner", id]),
    repair: () => send(["repair"]),
    rename: (name) => send(["rename", name]),
    expand: () => send(["expand"]),
    readReports: () => send(["readReports"]),
    startChapter: (id) => send(["startChapter", id]),
    playStory: (id) => send(["playStory", id]),
    nextStory: (id) => send(["nextStory", id]),
    coverLocation: (id) => send(["coverLocation", id]),
    nextDay: () => send(["nextDay"]),
    reset: () => send(["reset"]),
  };
  const state = Object.assign(
    {},
    empty,
    summary.data?.data,
    ...resources,
  ) as GuildState;
  state.world = { ...empty.world, ...state.world };
  const value: GuildClient = {
    ...state,
    ...actions,
    account,
    counts: summary.data?.counts ?? emptyCounts,
    adminEnabled: summary.data?.adminEnabled ?? false,
    busy: pending > 0,
    revision: loading || error ? null : (summary.data?.revision ?? null),
    notice: ui.notice,
    resetGeneration: ui.resetGeneration,
    loadError: error?.message ?? null,
    load: async () => {
      await Promise.all([
        summary.refetch(),
        ...active.map((query) => query.refetch()),
      ]);
    },
    dismissNotice: () => ui.setNotice(null),
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useGuildData(): GuildClient;
export function useGuildData<T>(selector: (state: GuildClient) => T): T;
export function useGuildData<T>(selector?: (state: GuildClient) => T) {
  const state = useContext(Context);
  if (!state) throw new Error("GuildDataProvider is required");
  return selector ? selector(state) : state;
}
