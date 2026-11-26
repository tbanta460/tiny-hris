import { validSkillLoadout, isSkillFocus } from "@/Data/skillTraining";
import type { SkillLoadout, SkillFocus } from "@/Types/skills";
import { validTraining } from "@/Data/education";
import type { TrainingSelection } from "@/Types/guild";
import type { MissionOptions, MissionStance } from "@/Types/mission";
import type { ForestZoneId } from "@/Types/forest";
import { isForestZoneId } from "@/Data/forests";
import type { AttackRegion, AttackTier } from "@/Types/monsterAttack";

import { validDungeonPlan } from "@/Data/dungeon";
import type { DungeonPlan } from "@/Types/dungeon";
import { validMissionOptions } from "@/Data/tactics";
import { isStoryId } from "@/Data/story";
export type GuildCommand =
  | ["adminGovernmentScenario", "collapse" | "recover"]
  | ["adminMemberRank", string, number]
  | ["equipSkills", string, SkillLoadout]
  | ["studySkill", string, string, SkillFocus]
  | ["adminForestFire", ForestZoneId, AttackTier]
  | ["adminForestMigration" | "adminExtinguishForest", string]
  | ["adminForestDryness", ForestZoneId, number]
  | [
      "enterDungeon",
      number,
      string[],
      MissionStance,
      MissionOptions?,
      DungeonPlan?,
    ]
  | ["adminOutbreak", AttackRegion, AttackTier]
  | ["adminRemains", AttackRegion, string, string]
  | ["adminResolveEpidemic", string]
  | ["adminAttack", AttackRegion, string, AttackTier, string?]
  | ["adminResolveAttack", string]
  | ["adminSetGuildLevel", number]
  | ["adminSetSchedule", boolean]
  | ["adminSetCalendar", number, number]
  | ["requestRelief", AttackRegion]
  | ["dispatch", string, string[], MissionStance?, MissionOptions?]
  | ["schedule", string, string, TrainingSelection?]
  | ["buyEquipment", string, string]
  | ["purchaseStock", string, number]
  | ["claimLoot", string, string, string]
  | ["equip", string, string | null]
  | [
      (
        | "recruit"
        | "rest"
        | "examine"
        | "partner"
        | "rename"
        | "startChapter"
        | "playStory"
        | "nextStory"
        | "coverLocation"
      ),
      string,
    ]
  | ["repair" | "expand" | "readReports" | "nextDay" | "reset"];

function isId(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 100;
}

function isCommand(input: unknown): input is GuildCommand {
  if (!Array.isArray(input)) return false;
  const [action, first, second] = input;
  switch (action) {
    case "adminGovernmentScenario":
      return (
        input.length === 2 && ["collapse", "recover"].includes(first as string)
      );
    case "adminMemberRank":
      return (
        input.length === 3 &&
        isId(first) &&
        Number.isSafeInteger(second) &&
        second >= 1 &&
        second <= 5
      );
    case "adminForestFire":
      return (
        input.length === 3 &&
        isForestZoneId(first) &&
        ["low", "medium", "high"].includes(second as string)
      );
    case "adminForestMigration":
    case "adminExtinguishForest":
      return input.length === 2 && isId(first);
    case "adminForestDryness":
      return (
        input.length === 3 &&
        isForestZoneId(first) &&
        Number.isSafeInteger(second) &&
        second >= 0 &&
        second <= 100
      );
    case "enterDungeon":
      return (
        (input.length === 4 ||
          ((input.length === 5 ||
            (input.length === 6 && validDungeonPlan(input[5]))) &&
            validMissionOptions(input[4]))) &&
        Number.isSafeInteger(first) &&
        first >= 1 &&
        first <= 10 &&
        Array.isArray(second) &&
        second.length >= 1 &&
        second.length <= 4 &&
        second.every(isId) &&
        new Set(second).size === second.length &&
        ["safe", "balanced", "determined"].includes(input[3] as string)
      );
    case "adminOutbreak":
      return (
        input.length === 3 &&
        ["aurelia", "alderfall", "willowmere"].includes(first as string) &&
        ["low", "medium", "high"].includes(second as string)
      );
    case "adminRemains":
      return (
        input.length === 4 &&
        ["aurelia", "alderfall", "willowmere"].includes(first as string) &&
        isId(second) &&
        isId(input[3])
      );
    case "adminResolveEpidemic":
      return input.length === 2 && isId(first);
    case "adminAttack":
      return (
        (input.length === 4 || (input.length === 5 && isId(input[4]))) &&
        ["aurelia", "alderfall", "willowmere"].includes(first as string) &&
        isId(second) &&
        ["low", "medium", "high"].includes(input[3] as string)
      );
    case "adminResolveAttack":
      return input.length === 2 && isId(first);
    case "adminSetGuildLevel":
      return (
        input.length === 2 &&
        Number.isSafeInteger(first) &&
        (first as number) >= 1 &&
        (first as number) <= 10
      );
    case "adminSetCalendar":
      return (
        input.length === 3 &&
        Number.isSafeInteger(first) &&
        first >= 0 &&
        first <= 3 &&
        Number.isSafeInteger(second) &&
        second >= 1 &&
        second <= 30
      );
    case "adminSetSchedule":
      return input.length === 2 && typeof first === "boolean";
    case "requestRelief":
      return (
        input.length === 2 &&
        ["aurelia", "alderfall", "willowmere"].includes(first as string)
      );
    case "dispatch":
      return (
        (input.length === 3 ||
          ((input.length === 4 ||
            (input.length === 5 && validMissionOptions(input[4]))) &&
            ["safe", "balanced", "determined"].includes(input[3] as string))) &&
        isId(first) &&
        Array.isArray(second) &&
        second.length >= 1 &&
        second.length <= 4 &&
        second.every(isId)
      );
    case "equipSkills":
      return input.length === 3 && isId(first) && validSkillLoadout(second);
    case "studySkill":
      return (
        input.length === 4 &&
        isId(first) &&
        isId(second) &&
        isSkillFocus(input[3])
      );
    case "schedule":
      return (
        (input.length === 3 ||
          (input.length === 4 && validTraining(input[3]))) &&
        isId(first) &&
        isId(second)
      );
    case "purchaseStock":
      return (
        input.length === 3 &&
        isId(first) &&
        Number.isSafeInteger(second) &&
        second >= 1 &&
        second <= 10
      );
    case "buyEquipment":
      return input.length === 3 && isId(first) && isId(second);
    case "claimLoot":
      return (
        input.length === 4 && isId(first) && isId(second) && isId(input[3])
      );
    case "equip":
      return (
        input.length === 3 && isId(first) && (second === null || isId(second))
      );
    case "rename":
      return (
        input.length === 2 &&
        typeof first === "string" &&
        first.length <= 30 &&
        !!first.trim()
      );
    case "recruit":
    case "rest":
    case "examine":
    case "partner":
    case "startChapter":
    case "coverLocation":
      return input.length === 2 && isId(first);
    case "playStory":
    case "nextStory":
      return (
        input.length === 2 && typeof first === "string" && isStoryId(first)
      );
    case "repair":
    case "expand":
    case "readReports":
    case "nextDay":
    case "reset":
      return input.length === 1;
    default:
      return false;
  }
}

export function parseGuildMutation(input: unknown) {
  if (
    !input ||
    typeof input !== "object" ||
    !("revision" in input) ||
    !("command" in input)
  )
    return null;
  const { revision, command } = input;
  if (
    typeof revision !== "number" ||
    !Number.isSafeInteger(revision) ||
    revision < 0 ||
    !isCommand(command)
  )
    return null;
  return { revision, command };
}
