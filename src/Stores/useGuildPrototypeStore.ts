"use client";

import { create } from "zustand";
import type { MissionStance } from "@/Types/mission";
import type { GuildNotice, GuildState, TrainingSelection } from "@/Types/guild";
import type { GuildCommand } from "@/server/guild/commands";
import type { StoryId } from "@/Types/guild";
import { initialWorld } from "@/Data/world";

type Action = Promise<boolean>;
type GuildClient = GuildState & {
  enterDungeon: (
    floor: number,
    members: string[],
    stance: MissionStance,
  ) => Action;
  adminEnabled: boolean;
  runCommand: (command: GuildCommand) => Action;
  resetGeneration: number;
  revision: number | null;
  busy: boolean;
  loadError: string | null;
  notice: GuildNotice | null;
  load: () => Promise<void>;
  dismissNotice: () => void;
  dispatch: (
    requestId: string,
    memberIds: string[],
    stance?: MissionStance,
  ) => Action;
  recruit: (id: string) => Action;
  schedule: (
    memberId: string,
    institutionId: string,
    training?: TrainingSelection,
  ) => Action;
  buyEquipment: (equipmentId: string, memberId: string) => Action;
  purchaseStock: (templateId: string, quantity: number) => Action;
  claimLoot: (lootId: string, equipmentId: string, memberId: string) => Action;
  rest: (id: string) => Action;
  examine: (id: string) => Action;
  equip: (equipmentId: string, memberId?: string) => Action;
  partner: (id: string) => Action;
  repair: () => Action;
  rename: (name: string) => Action;
  expand: () => Action;
  readReports: () => Action;
  startChapter: (id: string) => Action;
  playStory: (id: StoryId) => Action;
  nextStory: (id: StoryId) => Action;
  coverLocation: (id: string) => Action;
  nextDay: () => Action;
  reset: () => Action;
};

type SaveResponse = {
  state: GuildState;
  adminEnabled?: boolean;
  revision: number;
  ok?: boolean;
  notice?: GuildNotice | null;
  error?: string;
};

export const useGuildPrototypeStore = create<GuildClient>((set, get) => {
  const send = async (command: GuildCommand) => {
    const { revision, busy } = get();
    if (busy || revision === null) return false;
    set({ busy: true, notice: null });
    try {
      const response = await fetch("/api/guild", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revision, command }),
      });
      const result: SaveResponse = await response.json();
      if (result.state) {
        set({
          ...result.state,
          adminEnabled: result.adminEnabled ?? false,
          revision: result.revision,
          notice: result.notice ?? null,
        });
      } else {
        set({
          notice: {
            tone: "error",
            text: result.error ?? "Perintah gagal diproses.",
          },
        });
      }
      return result.ok === true;
    } catch {
      set({
        notice: {
          tone: "error",
          text: "Server guild tidak dapat dihubungi. Coba lagi.",
        },
      });
      return false;
    } finally {
      set({ busy: false });
    }
  };
  return {
    adminEnabled: false,
    institutionRelations: undefined,
    academyGraduation: undefined,
    dungeon: undefined,
    forests: undefined,
    runCommand: send,
    guildName: "Silverbranch",
    day: 0,
    gold: 0,
    publicTrust: 0,
    regionalThreat: 0,
    community: { grainDays: 0, reserveOpened: false },
    westernArc: {
      phase: "village",
      riverDay: null,
      outbreakDay: null,
      outbreakLinked: false,
    },
    storyStarted: {},
    world: initialWorld(18),
    stories: {},
    capacity: 0,
    lastSummaryDay: null,
    members: [],
    requests: [],
    expeditions: [],
    institutions: [],
    equipment: [],
    applicants: [],
    reports: [],
    resetGeneration: 0,
    revision: null,
    busy: false,
    loadError: null,
    notice: null,
    load: async () => {
      if (get().busy || get().revision !== null) return;
      set({ busy: true, loadError: null });
      try {
        const response = await fetch("/api/guild", { cache: "no-store" });
        if (!response.ok) throw new Error("Save request failed");
        const result: SaveResponse = await response.json();
        set({
          ...result.state,
          revision: result.revision,
          adminEnabled: result.adminEnabled ?? false,
        });
      } catch {
        set({ loadError: "Simpanan guild belum dapat dimuat." });
      } finally {
        set({ busy: false });
      }
    },
    dismissNotice: () => set({ notice: null }),
    enterDungeon: (floor, members, stance) =>
      send(["enterDungeon", floor, members, stance]),
    dispatch: (id, members, stance = "safe") =>
      send(["dispatch", id, members, stance]),
    recruit: (id) => send(["recruit", id]),
    schedule: (member, institution, training) =>
      send(
        training
          ? ["schedule", member, institution, training]
          : ["schedule", member, institution],
      ),
    purchaseStock: (template, quantity) =>
      send(["purchaseStock", template, quantity]),
    buyEquipment: (item, member) => send(["buyEquipment", item, member]),
    claimLoot: (loot, item, member) => send(["claimLoot", loot, item, member]),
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
    reset: async () => {
      const ok = await send(["reset"]);
      if (ok) set({ resetGeneration: get().resetGeneration + 1 });
      return ok;
    },
  };
});
