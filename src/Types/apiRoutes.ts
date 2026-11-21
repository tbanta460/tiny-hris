import type { GuildCommand } from "@/server/guild/commands";
const id = (value: unknown) => encodeURIComponent(String(value));
export function commandEndpoint(command: GuildCommand): string {
  switch (command[0]) {
    case "nextDay":
      return "guild/day";
    case "reset":
      return "guild/reset";
    case "dispatch":
      return `requests/${id(command[1])}/dispatch`;
    case "recruit":
      return `recruitment/${id(command[1])}/recruit`;
    case "equipSkills":
      return `members/${id(command[1])}/skills`;
    case "studySkill":
      return `members/${id(command[1])}/skill-study`;
    case "schedule":
      return `members/${id(command[1])}/training`;
    case "rest":
      return `members/${id(command[1])}/rest`;
    case "examine":
      return `members/${id(command[1])}/examination`;
    case "buyEquipment":
      return "equipment/purchases";
    case "purchaseStock":
      return "equipment/stock";
    case "claimLoot":
      return "equipment/loot";
    case "equip":
      return "equipment/equip";
    case "partner":
      return `institutions/${id(command[1])}/partnership`;
    case "enterDungeon":
      return "dungeon/runs";
    case "readReports":
      return "reports/read";
    case "playStory":
    case "nextStory":
    case "startChapter":
      return "stories/progress";
    case "coverLocation":
      return "world/service-areas";
    case "requestRelief":
      return "imports/requests";
    case "rename":
    case "expand":
    case "repair":
      return "guild/profile";
    default:
      return "admin/commands";
  }
}
