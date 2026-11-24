import { monsterSkillDescription } from "./monsterSkillEffects";
import { missionMoodLoss } from "./memberCondition";
import { classifyMonster } from "./monsterClassification";
import type {
  Adventurer,
  GuildEquipment,
  GuildRequest,
  GuildState,
} from "@/Types/guild";
import type { MonsterDefinition } from "@/Types/monster";
import type {
  MissionAssessment,
  MissionStance,
  MissionOptions,
} from "@/Types/mission";
import { assessMission } from "./mission";
import { planJourney, GUILD_ORIGIN } from "./travel";
import { canDeploy } from "./guildPrototype";

export const DUNGEON_LOCATION = "silverdeep";
export const DUNGEON_FLOORS = 10;
export type DungeonEncounter = "inhabitants" | "boss";
export interface DungeonFloor {
  number: number;
  name: string;
  description: string;
  inhabitants: MonsterDefinition;
  count: number;
  boss: MonsterDefinition;
}

function creature(
  id: string,
  name: string,
  floor: number,
  style: "physical" | "flying" | "poison" | "magic" | "armored",
  boss: boolean,
): MonsterDefinition {
  const factor = boss ? 1.75 : 1;
  const magic = style === "magic";
  const flying = style === "flying";
  const poison = style === "poison";
  const definition: MonsterDefinition = {
    id,
    name,
    prototype: true,
    tier: 1,
    family: magic ? "Undead" : style === "armored" ? "Construct" : "Beast",
    role: boss ? "Floor guardian" : "Dungeon inhabitant",
    element: magic ? "Water" : flying ? "Wind" : "Neutral",
    grouping: boss ? "Solitary" : "Pack",
    habitats: [DUNGEON_LOCATION],
    traits: [
      flying ? "Flying" : "Ground",
      magic ? "Magic attacks" : "Physical attacks",
      ...(poison ? ["Poison"] : []),
      ...(style === "armored" ? ["Heavy armor"] : []),
    ],
    behavior: "Guards Silverdeep’s chambers and attacks intruders.",
    combat: {
      movement: flying ? "flying" : "ground",
      distance: flying ? 28 : magic ? 15 : 0,
    },
    temperament: {
      disposition: "Aggressive",
      aggression: 75,
      motivation: "Defending territory",
      approach: "Blocks explorers",
      retreatBelowHpPercent: 0,
    },
    remains: "crystal",
    aftermath: { cleanup: "Its body crystallizes when defeated." },
    skills: poison
      ? [
          {
            id: `${id}-venom`,
            name: "Silverdeep Venom",
            description:
              "Poison damages HP each round after enemy attacks. A Priest reduces the dose by 60%; poison ends with the encounter.",
            effects: [
              {
                kind: "poison",
                percent: boss ? 3 : 2,
                when: "always",
                counter: { job: "Priest", mitigation: 0.6 },
              },
            ],
          },
        ]
      : magic
        ? [
            {
              id: `${id}-arcane`,
              name: "Arcane Pulse",
              description:
                "Magic increases by 15%; Resistance reduces magic damage.",
              effects: [
                {
                  kind: "stat-percent",
                  stat: "magic",
                  percent: 15,
                  when: "always",
                },
              ],
            },
          ]
        : style === "armored"
          ? [
              {
                id: `${id}-armor`,
                name: "Crystal Plating",
                description:
                  "Defense increases by 20%; magic attacks face its lower Resistance.",
                effects: [
                  {
                    kind: "stat-percent",
                    stat: "defense",
                    percent: 20,
                    when: "always",
                  },
                ],
              },
            ]
          : [
              {
                id: `${id}-rush`,
                name: "Guardian Rush",
                description: "Attack increases by 10%.",
                effects: [
                  {
                    kind: "stat-percent",
                    stat: "attack",
                    percent: 10,
                    when: "always",
                  },
                ],
              },
            ],
    worldEffects: [],
    weakness: flying
      ? "The target is 28 m away. Use attacks with sufficient range or an explicit grounding ability."
      : poison
        ? "A Priest reduces poison; Resistance helps against accompanying attacks."
        : magic
          ? "Prioritize Resistance and attacks that reach distant enemies."
          : style === "armored"
            ? "High physical defense; consider magic attacks."
            : "Physical defense and healing support improve survival.",
    stats: {
      hp: Math.round((45 + floor * 24) * factor),
      attack: Math.round((magic ? 7 + floor * 2 : 14 + floor * 6) * factor),
      defense: Math.round(
        (10 + floor * (style === "armored" ? 7 : 3)) * factor,
      ),
      magic: Math.round((magic ? 18 + floor * 7 : 3 + floor * 2) * factor),
      resistance: Math.round((8 + floor * (magic ? 5 : 2)) * factor),
      speed: Math.round((14 + floor * (flying ? 6 : 3)) * (boss ? 1.2 : 1)),
    },
  };
  return {
    ...definition,
    skills: definition.skills.map((skill) => ({
      ...skill,
      description: monsterSkillDescription(skill),
    })),
    tier: classifyMonster(definition),
  };
}
const definitions = [
  ["Ruined Threshold", "Crystal Rat", "Threshold Guardian", "physical"],
  ["Wing Gallery", "Crystal Bat", "Greywing Queen", "flying"],
  ["Venom Garden", "Venom Spider", "Venomweaver Matriarch", "poison"],
  ["Armored Passage", "Stone Beetle", "Walking Bastion", "armored"],
  ["Silent Library", "Script Wraith", "Manuscript Keeper", "magic"],
  ["Sky Nest", "Wind Ray", "Vault Predator", "flying"],
  ["Green Well", "Venom Centipede", "Centipede King", "poison"],
  ["Ancient Workshop", "Shard Golem", "Crystal Smith", "armored"],
  ["Resonance Chamber", "Prism Wraith", "Nameless Caster", "magic"],
  ["Heart of Silverdeep", "Core Guard", "Heart Guardian", "magic"],
] as const;

export const dungeonFloors: DungeonFloor[] = definitions.map(
  ([name, inhabitant, boss, style], index) => {
    const number = index + 1;
    return {
      number,
      name,
      description: `Chamber ${number} of Silverdeep. Defeat its guardian to clear this floor.`,
      count: number < 4 ? 2 : number < 8 ? 3 : 4,
      inhabitants: creature(
        `silverdeep-${number}-inhabitant`,
        inhabitant,
        number,
        style,
        false,
      ),
      boss: creature(`silverdeep-${number}-boss`, boss, number, style, true),
    };
  },
);
export const dungeonFloor = (floor: number) =>
  dungeonFloors.find((entry) => entry.number === floor);
export function highestDungeonFloor(state: Pick<GuildState, "dungeon">) {
  let highest = 1;
  while (
    highest < DUNGEON_FLOORS &&
    state.dungeon?.clearedFloors[String(highest)] !== undefined
  )
    highest++;
  return highest;
}
export const dungeonCost = (floor: number) => 20 + floor * 8;
export const dungeonEncounterFatigue = (floor: number, boss = false) =>
  Math.min(18, 6 + floor + (boss ? 2 : 0));
/** Monetary baseline covers a suggested party's journey, work, preparation and care.
 * Actual smaller parties benefit from their efficiency; extra loot remains separate. */
export function dungeonEncounterCoins(floor: number, boss: boolean) {
  const team = Math.min(4, 1 + Math.ceil(floor / 3));
  const journey = planJourney(GUILD_ORIGIN, DUNGEON_LOCATION);
  const days = (journey?.roundTripDays ?? 4) + 2;
  const memberDays = team * days;
  const gross =
    Math.ceil(
      (memberDays * (18 + 20 + floor * 2) +
        dungeonCost(floor) +
        team * (10 + floor * 3)) /
        0.7 /
        10,
    ) * 10;
  const inhabitants = Math.floor(gross * 0.3);
  return boss ? gross - inhabitants : inhabitants;
}
export function dungeonJourney(state: Pick<GuildState, "world">) {
  return planJourney(GUILD_ORIGIN, DUNGEON_LOCATION, {
    knownLocationIds: Object.keys(state.world.discovered),
  });
}
export function dungeonDropChances(floor: number, boss = true) {
  const rare = (boss ? 4 : 1) + floor * (boss ? 3 : 1);
  const superior = (boss ? 22 : 10) + floor * 2;
  return { Common: 100 - rare - superior, Superior: superior, Rare: rare };
}
export function dungeonRequest(
  floor: number,
  stage: DungeonEncounter,
): GuildRequest {
  const definition = dungeonFloor(floor)!;
  const monster = stage === "boss" ? definition.boss : definition.inhabitants;
  return {
    id: `silverdeep-${floor}-${stage}`,
    title: `Silverdeep · Floor ${floor} · ${monster.name}`,
    kind: "exploration",
    rank: "I",
    location: "Silverdeep Rift",
    locationId: DUNGEON_LOCATION,
    issuer: "Silverbranch",
    description: definition.description,
    briefing: monster.weakness,
    reward: 0,
    duration: 1,
    workDays: 1,
    cost: 0,
    recommended: 0,
    partySize: 1,
    traits: [],
    postedDay: 0,
    status: "open",
    threatReduction: 0,
    encounter: {
      monsterId: monster.id,
      count: stage === "boss" ? 1 : definition.count,
    },
  };
}

/** Both preview and server use the same encounter rules. */
export function assessDungeonEncounter(
  members: Adventurer[],
  equipment: GuildEquipment[],
  floor: number,
  stage: DungeonEncounter,
  stance: MissionStance,
  options?: MissionOptions,
): MissionAssessment {
  const definition = dungeonFloor(floor)!;
  const result = assessMission(
    members,
    dungeonRequest(floor, stage),
    equipment,
    stance,
    stage === "boss" ? definition.boss : definition.inhabitants,
    options,
  );
  const mustWithdraw =
    !result.canComplete ||
    (stance === "safe" &&
      (!result.likelySuccess ||
        members.some(
          (member) =>
            member.health < 60 || member.fatigue >= 70 || !!member.injury,
        ) ||
        result.risks.some(
          (risk) => risk.deathChance > 0 || risk.healthLoss >= 35,
        )));
  if (!mustWithdraw) return result;
  return {
    ...result,
    likelySuccess: false,
    retreated: true,
    injuryRisk: "none",
    deathRisk: "none",
    reason: !result.canComplete
      ? "The team withdraws before combat: the target is out of reach."
      : "The team withdraws before combat: enemy strength or member condition exceeds safety limits.",
    risks: result.risks.map((risk) => ({
      ...risk,
      healthLoss: 0,
      deathChance: 0,
      critical: false,
    })),
  };
}

export function previewDungeon(
  members: Adventurer[],
  equipment: GuildEquipment[],
  floor: number,
  stance: MissionStance,
  options?: MissionOptions,
) {
  const team = structuredClone(members);
  const encounters: {
    stage: DungeonEncounter;
    assessment: MissionAssessment;
  }[] = [];
  for (const stage of ["inhabitants", "boss"] as const) {
    const assessment = assessDungeonEncounter(
      team,
      equipment,
      floor,
      stage,
      stance,
      options,
    );
    encounters.push({ stage, assessment });
    for (const risk of assessment.risks) {
      const member = team.find((entry) => entry.id === risk.memberId)!;
      member.mood = Math.max(
        0,
        member.mood -
          missionMoodLoss(
            risk.healthLoss,
            risk.critical,
            false,
            member.fatigue,
          ),
      );
      member.health = Math.max(1, member.health - risk.healthLoss);
      if (risk.critical || member.health < 70)
        member.injury = "Assignment injury";
      member.fatigue = Math.min(
        100,
        member.fatigue + dungeonEncounterFatigue(floor, stage === "boss"),
      );
    }
    if (!assessment.likelySuccess) break;
  }
  return encounters;
}

export function recommendDungeonTeam(
  roster: Adventurer[],
  equipment: GuildEquipment[],
  floor: number,
  stance: MissionStance,
  options?: MissionOptions,
) {
  const available = roster.filter(canDeploy);
  let best: string[] = [];
  let bestScore = -Infinity;
  function visit(start: number, team: Adventurer[]) {
    if (team.length) {
      const preview = previewDungeon(team, equipment, floor, stance, {
        ...options,
        tactics: options?.tactics ?? "balanced",
        activeSkills: Object.fromEntries(
          Object.entries(options?.activeSkills ?? {}).filter(([id]) =>
            team.some((m) => m.id === id),
          ),
        ),
      });
      const wins = preview.filter(
        (entry) => entry.assessment.likelySuccess,
      ).length;
      const score =
        wins * 10000 -
        preview.reduce(
          (sum, entry) =>
            sum +
            entry.assessment.risks.reduce(
              (total, risk) =>
                total + risk.deathChance * 1000 + risk.healthLoss,
              0,
            ),
          0,
        ) -
        team.length;
      if (score > bestScore) {
        bestScore = score;
        best = team.map((member) => member.id);
      }
    }
    if (team.length === 4) return;
    for (let i = start; i < available.length; i++)
      visit(i + 1, [...team, available[i]]);
  }
  visit(0, []);
  return best;
}
