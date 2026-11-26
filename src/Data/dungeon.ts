import { monsterById } from "./monsters";
import { assignmentOptions } from "./tactics";
import type { DungeonPlan, DungeonGoal } from "@/Types/dungeon";
import type { EquipmentRarity } from "@/Types/guild";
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
  residents?: MonsterDefinition[];
  environment?: import("@/Types/mission").CombatEnvironment;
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

const legacyDungeonFloors: DungeonFloor[] = definitions.map(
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

export const dungeonGoalLabels: Record<DungeonGoal, string> = {
  loot: "Search for Loot",
  training: "Train Members",
  boss: "Defeat the Boss",
};
export const dungeonGoalDescriptions: Record<DungeonGoal, string> = {
  loot: "Search the floor for equipment. Return without challenging the boss.",
  training:
    "Gain more member EXP from successful exploration. Return without challenging the boss.",
  boss: "Clear the approach and challenge the guardian. Victory unlocks the next floor.",
};
export const MAX_DUNGEON_DAYS = 30;
export function validDungeonPlan(value: unknown): value is DungeonPlan {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const plan = value as DungeonPlan;
  return (
    Object.keys(plan).every((key) => key === "goal" || key === "days") &&
    ["loot", "training", "boss"].includes(plan.goal) &&
    Number.isSafeInteger(plan.days) &&
    plan.days >= (plan.goal === "boss" ? 2 : 1) &&
    plan.days <= MAX_DUNGEON_DAYS
  );
}

function resident(
  floor: number,
  key: string,
  name: string,
  source: string,
  factor: number,
  behavior: string,
  changes: Partial<MonsterDefinition> = {},
): MonsterDefinition {
  const original = monsterById(source)!;
  const monster: MonsterDefinition = {
    ...structuredClone(original),
    ...changes,
    id: `silverdeep-${floor}-${key}`,
    name,
    habitats: [DUNGEON_LOCATION],
    role: key === "boss" ? "Floor guardian" : "Dungeon inhabitant",
    remains: "crystal",
    aftermath: { cleanup: "Its body crystallizes when defeated." },
    worldEffects: [],
    behavior,
    weakness: behavior,
    stats: Object.fromEntries(
      Object.entries(original.stats).map(([stat, value]) => [
        stat,
        Math.round(value * (stat === "speed" ? Math.sqrt(factor) : factor)),
      ]),
    ) as unknown as MonsterDefinition["stats"],
  };
  monster.traits = [
    monster.combat.movement === "flying" ? "Flying" : "Ground",
    monster.stats.magic > monster.stats.attack
      ? "Magic attacks"
      : "Physical attacks",
    ...(monster.skills.some((s) => s.effects.some((e) => e.kind === "poison"))
      ? ["Poison"]
      : []),
  ];
  monster.tier = classifyMonster(monster);
  monster.skills = monster.skills.map((skill) => ({
    ...skill,
    id: `${monster.id}-${skill.id}`,
    description: monsterSkillDescription(skill),
  }));
  return monster;
}
const plated = {
  id: "plating",
  name: "Crystal Plating",
  description: "",
  effects: [
    {
      kind: "stat-percent" as const,
      stat: "defense" as const,
      percent: 20,
      when: "always" as const,
    },
  ],
};
const disruption = {
  id: "rune-drain",
  name: "Disrupting Runes",
  description: "",
  effects: [
    {
      kind: "party-stat-percent" as const,
      stat: "magic" as const,
      percent: -20,
      when: "always" as const,
      counter: {
        job: "Mage" as const,
        mitigation: 0.65,
        skill: "ward" as const,
      },
    },
  ],
};
const arcaneAttack = {
  id: "arcane-strike",
  name: "Arcane Strike",
  description: "",
  effects: [
    {
      kind: "stat-percent" as const,
      stat: "magic" as const,
      percent: 20,
      when: "always" as const,
    },
  ],
};
const pressure = {
  id: "crossfire",
  name: "Crossfire",
  description: "",
  effects: [
    {
      kind: "pressure" as const,
      points: 3,
      when: "always" as const,
      counter: {
        job: "Warrior" as const,
        mitigation: 0.6,
        skill: "guard" as const,
      },
    },
  ],
};

export const dungeonFloors: DungeonFloor[] = [
  {
    number: 1,
    name: "Ruined Threshold",
    description:
      "Scavengers swarm the broken entrance, surrounding intruders who linger among the ruins.",
    count: 2,
    inhabitants: resident(
      1,
      "inhabitant",
      "Crystal Rat",
      "granary-rat",
      1.5,
      "Swarms intruders around the fallen gate.",
    ),
    residents: [
      resident(
        1,
        "scorpion",
        "Tunnel Scorpion",
        "duskfang-bat",
        1.5,
        "Ambushes intruders from cracks near the ground.",
        {
          combat: { movement: "ground", distance: 0 },
          traits: ["Ground", "Physical attacks"],
        },
      ),
    ],
    boss: resident(
      1,
      "boss",
      "Threshold Guardian",
      "stone-boar",
      1.2,
      "Charges through the narrow entrance and holds the path below.",
    ),
  },
  {
    number: 2,
    name: "Wing Gallery",
    description:
      "Creatures occupy the upper ledges, firing crystal shards at anyone crossing the open gallery below.",
    count: 2,
    inhabitants: resident(
      2,
      "inhabitant",
      "Crystal Bat",
      "duskfang-bat",
      1.5,
      "Fires shards from the upper ledges.",
      { combat: { movement: "flying", distance: 28 } },
    ),
    residents: [
      resident(
        2,
        "spitter",
        "Shardspitter",
        "goblin-scout",
        1.5,
        "Shelters on distant ledges while firing at the passage.",
        { combat: { movement: "ground", distance: 28 } },
      ),
    ],
    boss: resident(
      2,
      "boss",
      "Greywing Queen",
      "harpy",
      1.5,
      "Controls the gallery from above and drives intruders into crossfire.",
      { combat: { movement: "flying", distance: 32 }, skills: [pressure] },
    ),
  },
  {
    number: 3,
    name: "Venom Garden",
    description:
      "Venomous creatures nest among pale growths. Repeated exposure wears down explorers before they reach the guardian.",
    count: 2,
    inhabitants: resident(
      3,
      "inhabitant",
      "Venom Spider",
      "dunestinger-scorpion",
      1.5,
      "Poisons intruders while guarding its nest.",
    ),
    residents: [
      resident(
        3,
        "moth",
        "Silverdeep Moth",
        "spore-moth",
        1.5,
        "Spreads toxic dust over the garden.",
      ),
    ],
    boss: resident(
      3,
      "boss",
      "Venomweaver Matriarch",
      "basilisk",
      1.4,
      "Floods its nesting chamber with venom.",
    ),
  },
  {
    number: 4,
    name: "Armored Passage",
    description:
      "Hardened shells and empty suits of armor crowd the narrow passage. Their plated bodies withstand repeated physical blows.",
    count: 2,
    inhabitants: resident(
      4,
      "inhabitant",
      "Stone Beetle",
      "stone-boar",
      1.5,
      "Blocks the passage with its hardened shell.",
      { skills: [plated] },
    ),
    residents: [
      resident(
        4,
        "armor",
        "Living Armor",
        "living-armor",
        1.25,
        "Closes around intruders behind the beetles.",
      ),
    ],
    boss: resident(
      4,
      "boss",
      "Walking Bastion",
      "living-armor",
      1.6,
      "An enormous plated guardian holds the stairway.",
      { skills: [plated] },
    ),
  },
  {
    number: 5,
    name: "Silent Library",
    description:
      "Rune-bound skeletons guard the shelves while spectral keepers drain intruders' magical strength.",
    count: 3,
    inhabitants: resident(
      5,
      "inhabitant",
      "Script Wraith",
      "spore-moth",
      1.8,
      "Disrupts spellcasting from between the shelves.",
      {
        family: "Undead",
        combat: { movement: "ground", distance: 15 },
        skills: [disruption, arcaneAttack],
      },
    ),
    residents: [
      resident(
        5,
        "skeleton",
        "Rune Skeleton",
        "skeleton",
        2.5,
        "Guards the spectral keepers beneath protective runes.",
        { skills: [plated] },
      ),
    ],
    boss: resident(
      5,
      "boss",
      "Manuscript Keeper",
      "basilisk",
      1.7,
      "Defends the library with draining runes and arcane force.",
      {
        family: "Undead",
        combat: { movement: "ground", distance: 18 },
        skills: [
          disruption,
          {
            id: "arcane",
            name: "Arcane Pulse",
            description: "",
            effects: [
              {
                kind: "stat-percent",
                stat: "magic",
                percent: 25,
                when: "always",
              },
            ],
          },
        ],
      },
    ),
  },
  {
    number: 6,
    name: "Sky Nest",
    description:
      "A vast vertical cavern shelters aerial predators. They remain above the broken paths, striking intruders from several directions.",
    count: 3,
    inhabitants: resident(
      6,
      "inhabitant",
      "Silverdeep Harpy",
      "harpy",
      1.75,
      "Hunts explorers above the broken paths.",
      { combat: { movement: "flying", distance: 30 } },
    ),
    residents: [
      resident(
        6,
        "ray",
        "Wind Ray",
        "harpy",
        1.6,
        "Circles over the nest and drives intruders toward the guardian.",
        { combat: { movement: "flying", distance: 30 }, skills: [pressure] },
      ),
    ],
    boss: resident(
      6,
      "boss",
      "Vault Predator",
      "wyvern",
      1.3,
      "Claims the upper cavern and attacks from beyond the paths.",
      { combat: { movement: "flying", distance: 35 } },
    ),
  },
  {
    number: 7,
    name: "Fractured Sanctuary",
    description:
      "Chaotic mana disrupts spellcasting and weakens magical healing. The creatures here survive through hardened bodies and brute strength.",
    count: 3,
    environment: { magicMultiplier: 0.65, healingMultiplier: 0.6 },
    inhabitants: resident(
      7,
      "inhabitant",
      "Crag Orc",
      "orc",
      2,
      "Overwhelms intruders with physical force.",
    ),
    residents: [
      resident(
        7,
        "scorpion",
        "Crystal Scorpion",
        "dunestinger-scorpion",
        2,
        "Stalks the sanctuary beneath a heavy crystal shell.",
        { skills: [plated] },
      ),
    ],
    boss: resident(
      7,
      "boss",
      "Pale Burrower",
      "white-dune-whale",
      1.15,
      "A white land whale moves beneath the chamber, crushing intruders with its immense body.",
    ),
  },
  {
    number: 8,
    name: "Ancient Workshop",
    description:
      "Heavy sentinels hold the front while distant forge constructs fire crystal energy through the workshop.",
    count: 3,
    inhabitants: resident(
      8,
      "inhabitant",
      "Shard Golem",
      "ruin-golem",
      1.4,
      "Holds the entrance while other constructs fire from behind.",
      { skills: [plated, pressure] },
    ),
    residents: [
      resident(
        8,
        "sentinel",
        "Forge Sentinel",
        "living-armor",
        1.4,
        "Fires crystal energy over the defending constructs.",
        { combat: { movement: "ground", distance: 24 }, skills: [pressure] },
      ),
    ],
    boss: resident(
      8,
      "boss",
      "Crystal Smith",
      "ruin-golem",
      2.2,
      "A plated forge guardian commands the workshop's defenses.",
      { skills: [plated, pressure] },
    ),
  },
  {
    number: 9,
    name: "Resonance Chamber",
    description:
      "Resonating crystals sap physical and magical strength. Spectral inhabitants shelter behind wards and strike through the distorted air.",
    count: 3,
    inhabitants: resident(
      9,
      "inhabitant",
      "Prism Wraith",
      "death-knight",
      0.7,
      "Drains magical strength from behind its wards.",
      { combat: { movement: "ground", distance: 18 }, skills: [disruption] },
    ),
    residents: [
      resident(
        9,
        "mimic",
        "Resonant Mimic",
        "mimic",
        2.5,
        "Its resonant shell weakens the force of nearby attacks.",
        {
          skills: [
            {
              ...disruption,
              id: "resonance",
              name: "Resonant Shell",
              effects: [
                {
                  kind: "party-stat-percent",
                  stat: "attack",
                  percent: -20,
                  when: "always",
                  counter: { job: "Priest", mitigation: 0.6, skill: "ward" },
                },
              ],
            },
          ],
        },
      ),
    ],
    boss: resident(
      9,
      "boss",
      "Nameless Caster",
      "death-knight",
      1.5,
      "Attacks through draining runes and layered wards.",
      {
        combat: { movement: "ground", distance: 20 },
        skills: [
          arcaneAttack,
          disruption,
          { ...plated, id: "ward", name: "Prism Ward" },
        ],
      },
    ),
  },
  {
    number: 10,
    name: "Heart of Silverdeep",
    description:
      "The inner guardians combine heavy blows, arcane attacks, and layered defenses. Beyond them waits the creature bound to Silverdeep's heart.",
    count: 4,
    inhabitants: resident(
      10,
      "inhabitant",
      "Core Guard",
      "living-armor",
      2,
      "Defends the heart with physical force and arcane pressure.",
      { skills: [plated, pressure] },
    ),
    residents: [
      resident(
        10,
        "sentinel",
        "Heartbound Sentinel",
        "ruin-golem",
        1.6,
        "Supports the core guards with attacks from the inner chamber.",
        { combat: { movement: "ground", distance: 18 }, skills: [disruption] },
      ),
    ],
    boss: resident(
      10,
      "boss",
      "Heart Guardian",
      "death-knight",
      1.7,
      "A unique guardian protects the heart with heavy blows and arcane wards.",
      {
        skills: [
          pressure,
          disruption,
          { ...plated, id: "heart-armor", name: "Heart Armor" },
        ],
      },
    ),
  },
];
export const dungeonMonster = (
  floor: number,
  stage: DungeonEncounter,
  step = 0,
  legacy = false,
) => {
  const definition = (legacy ? legacyDungeonFloors : dungeonFloors)[floor - 1];
  if (stage === "boss") return definition.boss;
  const residents = [definition.inhabitants, ...(definition.residents ?? [])];
  return residents[step % residents.length];
};
/** Version 2 expeditions retain the reward curve quoted at departure. */
export const dungeonDailyXp = (floor: number, balanceVersion = 3) =>
  balanceVersion === 2 ? floor * 2 : 12 + floor * 2;
export const dungeonLootAttempts = (goal: DungeonGoal) =>
  goal === "loot" ? 2 : 1;
export const dungeonLootChance = (goal: DungeonGoal) =>
  goal === "loot" ? 0.75 : goal === "training" ? 0.3 : 0.55;
export const dungeonXpMultiplier = (goal: DungeonGoal) =>
  goal === "training" ? 1.5 : 1;
export const dungeonExplorationFatigue = (floor: number) =>
  Math.min(10, 3 + Math.ceil(floor / 2));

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
export function dungeonDropChances(
  floor: number,
  boss = true,
): Record<EquipmentRarity, number> {
  const f = Math.max(1, Math.min(10, Math.floor(floor)));
  const result: Record<EquipmentRarity, number> = boss
    ? {
        Common: 0,
        Uncommon: 0,
        Rare: 20 + 2 * f,
        Epic: 3 + 1.5 * f,
        Legendary: Math.max(0, f - 2),
        Mythic: Math.max(0, f - 5) * 0.35,
        Ethereal: Math.max(0, f - 8) * 0.05,
      }
    : {
        Common: 0,
        Uncommon: 15 + f,
        Rare: 5 + 1.2 * f,
        Epic: Math.max(0, f - 2),
        Legendary: Math.max(0, f - 4) * 0.45,
        Mythic: Math.max(0, f - 6) * 0.12,
        Ethereal: Math.max(0, f - 8) * 0.015,
      };
  const rest = boss ? "Uncommon" : "Common";
  result[rest] = 100 - Object.values(result).reduce((sum, n) => sum + n, 0);
  return result;
}
export function dungeonRequest(
  floor: number,
  stage: DungeonEncounter,
  step = 0,
  legacy = false,
): GuildRequest {
  const definition = dungeonFloor(floor)!;
  const monster = dungeonMonster(floor, stage, step, legacy);
  return {
    id: `silverdeep-${floor}-${stage}`,
    title: `Silverdeep · Floor ${floor} · ${monster.name}`,
    kind: "exploration",
    rank: "I",
    location: "Silverdeep Rift",
    locationId: DUNGEON_LOCATION,
    issuer: "Guild Manager",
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
  planned = false,
  step = 0,
): MissionAssessment {
  const definition = (planned ? dungeonFloors : legacyDungeonFloors)[floor - 1];
  const result = assessMission(
    members,
    dungeonRequest(floor, stage, step, !planned),
    equipment,
    stance,
    dungeonMonster(floor, stage, step, !planned),
    options,
    planned ? definition.environment : undefined,
  );
  const mustWithdraw =
    !result.canComplete ||
    (planned &&
      members.length > 0 &&
      members.every((member) => member.health <= 25 || member.fatigue >= 95)) ||
    (!planned &&
      stance === "safe" &&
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
  plan?: DungeonPlan,
) {
  if (plan) return previewDungeonPlan(members, equipment, floor, options, plan);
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
  plan?: DungeonPlan,
) {
  const available = roster.filter(canDeploy);
  if (plan)
    return recommendPlannedTeam(available, equipment, floor, options, plan);
  let best: string[] = [];
  let bestScore = -Infinity;
  function visit(start: number, team: Adventurer[]) {
    if (team.length) {
      const preview = previewDungeon(
        team,
        equipment,
        floor,
        stance,
        assignmentOptions(team, options ?? { tactics: "balanced" }),
        plan,
      );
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
    const maximumWins = plan ? plan.days : 2;
    if (
      team.length === 4 ||
      bestScore > maximumWins * 10000 - (team.length + 1)
    )
      return;
    for (let i = start; i < available.length; i++)
      visit(i + 1, [...team, available[i]]);
  }
  visit(0, []);
  return best;
}

export function projectDungeonCondition(
  members: Adventurer[],
  assessment: MissionAssessment,
  fatigue: number,
) {
  for (const risk of assessment.risks) {
    const member = members.find((m) => m.id === risk.memberId);
    if (!member) continue;
    member.mood = Math.max(
      0,
      member.mood -
        missionMoodLoss(risk.healthLoss, risk.critical, false, member.fatigue),
    );
    member.health = Math.max(1, member.health - risk.healthLoss);
    if (risk.critical || member.health < 70)
      member.injury = "Assignment injury";
    member.fatigue = Math.min(100, member.fatigue + fatigue);
  }
}
export function previewDungeonPlan(
  members: Adventurer[],
  equipment: GuildEquipment[],
  floor: number,
  options: MissionOptions | undefined,
  plan: DungeonPlan,
) {
  if (!validDungeonPlan(plan)) return [];
  const team = structuredClone(members);
  const outward = planJourney(GUILD_ORIGIN, DUNGEON_LOCATION)?.oneWayDays ?? 0;
  for (const member of team)
    member.fatigue = Math.min(100, member.fatigue + outward * 3);
  const entries: {
    stage: DungeonEncounter;
    assessment: MissionAssessment;
    day?: number;
    days?: number;
  }[] = [];
  let spent = 0,
    guards = false;
  while (spent < plan.days) {
    const stage: DungeonEncounter =
      plan.goal === "boss" && guards ? "boss" : "inhabitants";
    const assessment = assessDungeonEncounter(
      team,
      equipment,
      floor,
      stage,
      "balanced",
      options,
      true,
      entries.length,
    );
    const days = Math.max(1, assessment.workDays ?? 1);
    if (spent + days > plan.days) break;
    entries.push({ stage, assessment, day: spent + days, days });
    if (!assessment.likelySuccess) break;
    spent += days;
    guards = true;
    projectDungeonCondition(
      team,
      assessment,
      dungeonExplorationFatigue(floor) * days,
    );
    if (stage === "boss") break;
  }
  return entries;
}

function recommendPlannedTeam(
  roster: Adventurer[],
  equipment: GuildEquipment[],
  floor: number,
  options: MissionOptions | undefined,
  plan: DungeonPlan,
) {
  let beam: Adventurer[][] = [[]],
    best: Adventurer[] = [],
    bestScore = -Infinity;
  for (let size = 1; size <= 4; size++) {
    const seen = new Set<string>();
    const candidates: { team: Adventurer[]; score: number }[] = [];
    for (const prefix of beam)
      for (const member of roster) {
        if (prefix.some((m) => m.id === member.id)) continue;
        const team = [...prefix, member];
        const key = team
          .map((m) => m.id)
          .sort()
          .join("|");
        if (seen.has(key)) continue;
        seen.add(key);
        const selection = assignmentOptions(
          team,
          options ?? { tactics: "balanced" },
        );
        const preview = previewDungeonPlan(
          team,
          equipment,
          floor,
          selection,
          plan,
        );
        const won = preview.filter((e) => e.assessment.likelySuccess);
        const completed = won.reduce((sum, e) => sum + (e.days ?? 1), 0);
        const boss = won.some((e) => e.stage === "boss");
        const losses = preview.reduce(
          (sum, e) =>
            sum +
            e.assessment.risks.reduce(
              (n, r) => n + r.healthLoss + r.deathChance * 1000,
              0,
            ),
          0,
        );
        const score =
          (boss ? 100000 : 0) +
          (plan.goal === "boss" ? won.length : completed) * 1000 -
          losses -
          team.length;
        candidates.push({ team, score });
        if (score > bestScore) {
          best = team;
          bestScore = score;
        }
      }
    candidates.sort((a, b) => b.score - a.score);
    beam = candidates.slice(0, 4).map((c) => c.team);
    if (!beam.length) break;
    const ideal = (plan.goal === "boss" ? 102000 : plan.days * 1000) - size;
    if (bestScore >= ideal) break;
  }
  return best.map((m) => m.id);
}
