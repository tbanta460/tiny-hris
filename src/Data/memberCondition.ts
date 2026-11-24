import type { Adventurer } from "@/Types/guild";

export const MIN_DEPLOY_STAMINA = 20;
export const COMFORT_MOOD = 75;
export const MILESTONE_MOOD = 85;
export const STANDBY_MOOD_RECOVERY = 1;
export const REST_MOOD_RECOVERY = 3;
export const NEGLECT_MOOD_LOSS = 2;
export const UNMET_NEEDS_MOOD_LOSS = 3;

/** Recovery never lowers an existing mood above its recovery ceiling. */
export function recoverMood(
  mood: number,
  amount: number,
  ceiling = COMFORT_MOOD,
) {
  return Math.max(
    0,
    Math.min(100, Math.max(mood, Math.min(ceiling, mood + amount))),
  );
}

/** Comfortable members perform normally; exceptional morale adds at most 3%. */
export function moodPerformance(mood: number) {
  const value = Math.max(0, Math.min(100, mood));
  return value <= COMFORT_MOOD
    ? 0.7 + (value / COMFORT_MOOD) * 0.3
    : 1 + ((value - COMFORT_MOOD) / (100 - COMFORT_MOOD)) * 0.03;
}

/** Noncombat readiness uses the same comfortable baseline. */
export function moodReadiness(mood: number) {
  const value = Math.max(0, Math.min(100, mood));
  return value <= COMFORT_MOOD
    ? (value / COMFORT_MOOD) * 100
    : 100 + ((value - COMFORT_MOOD) / (100 - COMFORT_MOOD)) * 3;
}

export function awaitingCare(member: Adventurer) {
  return (
    (member.status === "ready" || member.status === "rest") &&
    (!!member.injury || member.health < 70)
  );
}

export function missionMoodLoss(
  healthLoss: number,
  critical: boolean,
  alliesFallen = false,
  fatigue = 0,
) {
  return (
    (critical || healthLoss >= 35 ? 4 : 0) +
    (alliesFallen ? 6 : 0) +
    (fatigue >= 60 ? 2 : 0)
  );
}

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
