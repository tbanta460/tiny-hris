import type { Adventurer } from "@/Types/guild";

export const MIN_DEPLOY_STAMINA = 20;

// Keep existing saves and fatigue-based simulation compatible. Player-facing
// stamina runs in the same positive direction as health, mood and trust.
export const memberStamina = (
  member: Pick<Adventurer, "fatigue" | "status">,
) =>
  member.status === "dead"
    ? 0
    : Math.max(0, Math.min(100, 100 - member.fatigue));

export const staminaTone = (value: number) =>
  value >= 60 ? "green" : value >= 30 ? "gold" : "rust";
