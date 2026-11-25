import type { DungeonPlan } from "@/Types/dungeon";
import type { MissionOptions, MissionStance } from "@/Types/mission";
import type { TrainingSelection, StoryId } from "@/Types/guild";
import type { GuildCommand } from "@/server/guild/commands";
type Action = Promise<boolean>;
export type GuildActions = {
  enterDungeon: (
    floor: number,
    members: string[],
    stance: MissionStance,
    options?: MissionOptions,
    plan?: DungeonPlan,
  ) => Action;
  runCommand: (command: GuildCommand) => Action;
  dispatch: (
    requestId: string,
    memberIds: string[],
    stance?: MissionStance,
    options?: MissionOptions,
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
