import { limitBattleStats } from "./memberBalance";
import { assignmentTrust } from "./questBalance";
import { moodPerformance } from "./memberCondition";
import { evaluateCombat } from "./missionCombat";
import {
  assignmentOptions,
  missionMembers,
  missionLoadoutError,
} from "./tactics";
import type { MissionOptions } from "@/Types/mission";
import {
  effectiveAttributes,
  wornEquipment,
  equipmentEffects,
} from "./equipment";
import {
  careTier,
  skillValue,
  purificationTier,
  techniqueStats,
} from "./memberSkills";
import { teamCertified } from "./memberProgression";
import type {
  Adventurer,
  AdventurerJob,
  GuildEquipment,
  GuildRequest,
} from "@/Types/guild";
import type {
  CombatCapabilities,
  MissionAssessment,
  MissionPlan,
  MissionRecommendation,
  MissionStance,
  RiskLevel,
} from "@/Types/mission";
import type { MonsterDefinition } from "@/Types/monster";
import { adventurerBattleStats, monsterById } from "./monsters";
import { canDeploy, teamReadiness } from "./guildPrototype";

export const stanceLabels: Record<MissionStance, string> = {
  safe: "Prioritize safety",
  balanced: "Balanced",
  determined: "Complete the objective",
};
export const stanceDescriptions: Record<MissionStance, string> = {
  safe: "Withdraw earlier when members are injured.",
  balanced: "Continue while the team can still hold its ground.",
  determined:
    "Accept greater exposure to complete the objective; casualties become more likely.",
};
export const riskLabels: Record<RiskLevel, string> = {
  none: "None detected",
  low: "Low",
  medium: "Moderate",
  high: "High",
};
const kits: Record<AdventurerJob, CombatCapabilities> = {
  Warrior: { physicalRange: 2, magicRange: 0, groundingRange: 0, healing: 0 },
  Archer: { physicalRange: 40, magicRange: 0, groundingRange: 0, healing: 0 },
  Mage: { physicalRange: 2, magicRange: 20, groundingRange: 0, healing: 0 },
  Priest: { physicalRange: 2, magicRange: 12, groundingRange: 0, healing: 1 },
};
export function memberHealing(
  member: Adventurer,
  magic: number,
  healing: number,
) {
  return Math.max(
    0,
    magic * 0.18 * healing +
      skillValue(member, "healingFlat") +
      magic * skillValue(member, "healingScale"),
  );
}
export function missionSkillRequirement(
  members: Adventurer[],
  request: GuildRequest,
): string | null {
  const tier = { low: 1, medium: 2, high: 3 }[request.eventPriority ?? "low"];
  if (
    request.epidemicAction === "purify" &&
    !members.some((m) => purificationTier(m) >= tier)
  )
    return `This contamination requires ${["", "a Mage with Basic Purification", "Greater Purification", "Grand Purification"][tier]}. Equip the required skill before departure.`;
  if (
    request.epidemicAction === "care" &&
    !members.some((m) => careTier(m) >= tier)
  )
    return `Medical care requires ${["", "a Priest with First Aid", "Greater Heal", "Restoration"][tier]}. Equip the required skill before departure.`;
  return null;
}
export function memberBattleProfile(
  member: Adventurer,
  equipment: GuildEquipment[] = [],
) {
  const attributes = effectiveAttributes(member, equipment);
  const stats = { ...adventurerBattleStats({ ...member, attributes }) };
  for (const [key, value] of Object.entries(techniqueStats(member)))
    stats[key as keyof typeof stats] += value;
  const capabilities = { ...kits[member.job], ...member.combat };
  for (const item of wornEquipment(member, equipment)) {
    const effects = equipmentEffects(item);
    for (const key of Object.keys(
      effects.stats ?? {},
    ) as (keyof typeof stats)[])
      stats[key] += Math.round(
        ((effects.stats![key] ?? 0) * item.condition) / 100,
      );
    for (const key of Object.keys(
      effects.capabilities ?? {},
    ) as (keyof CombatCapabilities)[])
      capabilities[key] = Math.max(
        capabilities[key],
        effects.capabilities![key] ?? 0,
      );
  }
  Object.assign(stats, limitBattleStats(stats));
  const conditioning =
    Math.max(0.35, 1 - member.fatigue / 180) * moodPerformance(member.mood);
  stats.attack = Math.round(stats.attack * conditioning);
  stats.magic = Math.round(stats.magic * conditioning);
  stats.speed = Math.round(
    stats.speed * Math.max(0.4, 1 - member.fatigue / 180),
  );
  Object.assign(stats, limitBattleStats(stats));
  return { stats, capabilities, attributes };
}

function recommendations(
  request: GuildRequest,
  override?: MonsterDefinition,
): MissionRecommendation[] {
  const monster =
    override ?? (request.encounter && monsterById(request.encounter.monsterId));
  const medical = !!request.epidemicAction;
  if (!monster) {
    if (request.forestAction === "suppress")
      return [
        {
          job: "Warrior",
          reason: "Strength and endurance for firebreaks and water supply",
        },
        {
          job: "Priest",
          reason: "Healing support and protection from smoke exposure",
        },
        {
          job: "Archer",
          reason: "Observe fire movement and evacuation routes",
        },
      ];
    if (request.epidemicAction === "purify")
      return [
        {
          job: "Priest",

          reason: "Exposure protection and support for medical workers",
        },
        {
          job: "Mage",

          reason: "Arcane knowledge to assist purification",
        },
      ];
    if (medical && request.epidemicAction !== "water")
      return [
        {
          job: "Priest",

          reason: "Handle medicinal ingredients and reduce exposure",
        },
        {
          job: "Archer",

          reason: "Observation and field gathering",
        },
      ];
    return request.kind === "escort"
      ? [
          {
            job: "Warrior",
            reason: "Protect the party",
          },
          { job: "Archer", reason: "Watch the travel route" },
        ]
      : [];
  }
  const target = monster.combat;
  const result: MissionRecommendation[] = [];
  if (target.movement === "flying" || target.distance > 20)
    result.push({
      job: "Archer",

      reason: `Reach targets up to ${target.distance} m`,
    });
  if (
    monster.stats.defense > monster.stats.resistance * 1.5 ||
    (monster.grouping === "Pack" && target.distance <= 20)
  )
    result.push({
      job: "Mage",

      reason:
        monster.stats.defense > monster.stats.resistance * 1.5
          ? "Bypass physical defenses with magic"
          : "Handle groups with area attacks",
    });
  if (result.length < 2)
    result.push({
      job: "Warrior",

      reason: "Absorb attacks and protect vulnerable members",
    });
  result.push({
    job: "Priest",

    reason: "Healing and stabilization for critical members",
  });
  return result;
}

const injuryLevel = (loss: number): RiskLevel =>
  loss === 0 ? "none" : loss < 15 ? "low" : loss < 40 ? "medium" : "high";
const deathLevel = (chance: number): RiskLevel =>
  chance <= 0
    ? "none"
    : chance < 0.15
      ? "low"
      : chance < 0.4
        ? "medium"
        : "high";

export function assessMission(
  members: Adventurer[],
  request: GuildRequest,
  equipment: GuildEquipment[] = [],
  stance: MissionStance = "safe",
  encounterMonster?: MonsterDefinition,
  options?: MissionOptions,
  environment?: import("@/Types/mission").CombatEnvironment,
): MissionAssessment {
  const available = missionMembers(members, options).filter(
    (member) => member.status !== "dead" && member.health > 0,
  );
  const profiles = available.map((member) => ({
    member,
    ...memberBattleProfile(member, equipment),
  }));
  const recs = recommendations(request, encounterMonster);
  const monster =
    encounterMonster ??
    (request.encounter && monsterById(request.encounter.monsterId));
  const healers = profiles.filter(
    (entry) =>
      memberHealing(
        entry.member,
        entry.stats.magic,
        entry.capabilities.healing,
      ) > 0,
  );
  const skillRequirement =
    missionLoadoutError(members, options) ??
    missionSkillRequirement(available, request);
  if (!monster) {
    const roleSupport = profiles.reduce(
      (sum, entry) =>
        sum +
        (entry.capabilities.healing > 0 ? 5 : 0) +
        (request.epidemicAction === "purify" &&
        entry.capabilities.magicRange > 0
          ? 5
          : 0),
      0,
    );
    const medical =
      !!request.epidemicAction || request.forestAction === "suppress";
    const burden =
      request.forestAction === "suppress"
        ? { low: 8, medium: 18, high: 30 }[request.eventPriority ?? "low"] *
          { safe: 0.75, balanced: 1, determined: 1.25 }[stance]
        : medical
          ? { low: 8, medium: 18, high: 35 }[request.eventPriority ?? "low"]
          : 0;
    const risks = profiles.map((entry) => ({
      memberId: entry.member.id,
      canReach: true,
      healthLoss: Math.max(
        0,
        Math.round(
          burden -
            entry.stats.resistance * 0.22 -
            Math.min(
              12,
              profiles.reduce(
                (sum, p) =>
                  sum +
                  memberHealing(
                    p.member,
                    p.stats.magic,
                    p.capabilities.healing,
                  ),
                0,
              ),
            ),
        ),
      ),
      deathChance: 0,
      critical: false,
    }));
    const success =
      !skillRequirement &&
      available.length >= request.partySize &&
      teamReadiness(available, request, equipment) + roleSupport >=
        request.recommended;
    return {
      version: 2,
      stance,
      tactics: options?.tactics ?? "balanced",
      workDays: Math.max(0, Math.ceil(request.workDays ?? 1)),
      canComplete: !skillRequirement && available.length >= request.partySize,
      likelySuccess: success,
      retreated: !success,
      reason:
        skillRequirement ??
        (success
          ? "The team has the skills needed for this assignment."
          : "The team lacks sufficient ability or members."),
      risks,
      injuryRisk: injuryLevel(
        Math.max(0, ...risks.map((risk) => risk.healthLoss)),
      ),
      deathRisk: "none",
      recommendations: recs,
      reachCount: profiles.length,
      healerCount: healers.length,
    };
  }
  const result = evaluateCombat(
    profiles,
    request,
    monster,
    stance,
    options,
    environment,
  );
  const canComplete =
    !skillRequirement &&
    result.reachCount > 0 &&
    profiles.length >= request.partySize;
  const success = canComplete && result.likelySuccess;
  const reason =
    skillRequirement ??
    (!result.reachCount
      ? "No member can reach the target. Extermination cannot be completed."
      : success
        ? "The selected skills and tactics can complete this encounter."
        : result.retreated
          ? "The team is expected to withdraw before completing the objective."
          : "The team lacks the attack power needed to finish the encounter.");
  return {
    version: 2,
    stance,
    ...result,
    canComplete,
    likelySuccess: success,
    retreated: result.retreated || !success,
    reason,
    injuryRisk: injuryLevel(
      Math.max(0, ...result.risks.map((r) => r.healthLoss)),
    ),
    deathRisk: deathLevel(
      Math.max(0, ...result.risks.map((r) => r.deathChance)),
    ),
    recommendations: recs,
  };
}

export function missionPlan(assessment: MissionAssessment): MissionPlan {
  const {
    combat: _combat,
    injuryRisk: _injuryRisk,
    deathRisk: _deathRisk,
    recommendations: _recommendations,
    reachCount: _reachCount,
    healerCount: _healerCount,
    ...plan
  } = assessment;
  return plan;
}

export function recommendTeam(
  members: Adventurer[],
  request: GuildRequest,
  equipment: GuildEquipment[] = [],
  stance: MissionStance = "safe",
  options?: MissionOptions,
) {
  const available = members.filter(canDeploy);
  let best: string[] = [];
  let bestScore = -Infinity;
  let bestFitness = -Infinity;
  const evaluate = (team: Adventurer[]) => {
    if (!teamCertified(team, request)) return;
    const candidateOptions = assignmentOptions(team, {
      ...options,
      tactics: options?.tactics ?? "balanced",
    });
    const result = assessMission(
      team,
      request,
      equipment,
      stance,
      undefined,
      candidateOptions,
    );
    const score =
      (result.canComplete ? 1000 : 0) +
      (result.likelySuccess ? 1000 : 0) -
      result.risks.reduce(
        (sum, risk) => sum + risk.deathChance * 1000 + risk.healthLoss,
        0,
      ) -
      team.length * 0.75;
    // Break equally safe/successful teams by actual aptitude and condition, not roster order.
    const fitness =
      (!request.encounter
        ? teamReadiness(
            missionMembers(team, candidateOptions),
            request,
            equipment,
          )
        : 0) +
      team.reduce(
        (sum, member) =>
          sum +
          (member.health + 100 - member.fatigue) * 0.025 +
          Math.min(0, assignmentTrust(member, request, true)) * 5,
        0,
      ) /
        team.length;
    if (score > bestScore || (score === bestScore && fitness > bestFitness)) {
      bestScore = score;
      bestFitness = fitness;
      best = team.map((member) => member.id);
    }
  };
  const visit = (start: number, team: Adventurer[]) => {
    if (team.length >= request.partySize) evaluate(team);
    // A larger team cannot beat an already safe, successful smaller team.
    if (team.length === 4 || bestScore > 2000 - (team.length + 1) * 0.75)
      return;
    for (let i = start; i < available.length; i++)
      visit(i + 1, [...team, available[i]]);
  };
  visit(0, []);
  return best;
}
