import type {
  Adventurer,
  GuildEquipment,
  GuildRequest,
  GuildState,
} from "@/Types/guild";
import type { MonsterDefinition } from "@/Types/monster";
import type { MissionAssessment, MissionStance } from "@/Types/mission";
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
  return {
    id,
    name,
    prototype: true,
    role: boss ? "Penjaga lantai" : "Penghuni dungeon",
    element: magic ? "Air" : flying ? "Angin" : "Netral",
    grouping: boss ? "Soliter" : "Bergerombol",
    habitats: [DUNGEON_LOCATION],
    traits: [
      flying ? "Terbang" : "Darat",
      magic ? "Serangan sihir" : "Serangan fisik",
      ...(poison ? ["Racun"] : []),
      ...(style === "armored" ? ["Zirah tebal"] : []),
    ],
    behavior: "Menjaga ruangan Silverdeep dan menyerang penyusup.",
    combat: {
      movement: flying ? "flying" : "ground",
      distance: flying ? 28 : magic ? 15 : 0,
    },
    temperament: {
      aggression: 75,
      motivation: "Menjaga wilayah",
      approach: "Menghadang penjelajah",
      retreatBelowHpPercent: 0,
    },
    remains: "crystal",
    aftermath: { cleanup: "Tubuh berubah menjadi kristal setelah dikalahkan." },
    skills: poison
      ? [
          {
            id: `${id}-venom`,
            name: "Bisa Silverdeep",
            description:
              "Racun mengurangi HP setiap ronde setelah serangan lawan. Priest mengurangi dosis racun 60%; racun berakhir saat pertarungan selesai.",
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
              name: "Denyut Arkanum",
              description:
                "Magic meningkat 15%; Resistance mengurangi kerusakan sihir.",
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
                name: "Lapisan Kristal",
                description:
                  "Defense meningkat 20%; serangan sihir menghadapi Resistance yang lebih rendah.",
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
                name: "Serbuan Penjaga",
                description: "Attack meningkat 10%.",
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
      ? "Target berada 28 m dari tim. Gunakan serangan yang menjangkau atau kemampuan menjatuhkan target."
      : poison
        ? "Priest mengurangi racun; Resistance membantu menghadapi serangan yang menyertainya."
        : magic
          ? "Utamakan Resistance dan kemampuan menyerang lawan di kejauhan."
          : style === "armored"
            ? "Pertahanan fisik tinggi; pertimbangkan serangan sihir."
            : "Pertahanan fisik dan dukungan penyembuhan membantu tim bertahan.",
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
}
const definitions = [
  ["Ambang Reruntuhan", "Tikus Kristal", "Penjaga Ambang", "physical"],
  ["Galeri Sayap", "Kelelawar Kristal", "Ratu Sayap Kelabu", "flying"],
  ["Kebun Bisa", "Laba-laba Bisa", "Induk Pemintal Racun", "poison"],
  ["Lorong Berzirah", "Kumbang Batu", "Benteng Berkaki", "armored"],
  ["Perpustakaan Sunyi", "Arwah Aksara", "Penjaga Naskah", "magic"],
  ["Sarang Langit", "Pari Angin", "Pemangsa Kubah", "flying"],
  ["Sumur Hijau", "Kelabang Bisa", "Raja Kelabang", "poison"],
  ["Bengkel Purba", "Golem Pecahan", "Pandai Besi Kristal", "armored"],
  ["Ruang Resonansi", "Arwah Prisma", "Perapal Tanpa Nama", "magic"],
  ["Jantung Silverdeep", "Pengawal Inti", "Sang Penjaga Jantung", "magic"],
] as const;

export const dungeonFloors: DungeonFloor[] = definitions.map(
  ([name, inhabitant, boss, style], index) => {
    const number = index + 1;
    return {
      number,
      name,
      description: `Ruang ke-${number} Silverdeep. Kalahkan penjaganya untuk menaklukkan lantai ini.`,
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
export function dungeonJourney(state: Pick<GuildState, "world">) {
  return planJourney(GUILD_ORIGIN, DUNGEON_LOCATION, {
    knownLocationIds: Object.keys(state.world.discovered),
  });
}
export function dungeonDropChances(floor: number, boss = true) {
  const rare = (boss ? 4 : 1) + floor * (boss ? 3 : 1);
  const superior = (boss ? 22 : 10) + floor * 2;
  return { Umum: 100 - rare - superior, Unggul: superior, Langka: rare };
}
export function dungeonRequest(
  floor: number,
  stage: DungeonEncounter,
): GuildRequest {
  const definition = dungeonFloor(floor)!;
  const monster = stage === "boss" ? definition.boss : definition.inhabitants;
  return {
    id: `silverdeep-${floor}-${stage}`,
    title: `Silverdeep · Lantai ${floor} · ${monster.name}`,
    kind: "exploration",
    rank: "I",
    location: "Celah Silverdeep",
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
): MissionAssessment {
  const definition = dungeonFloor(floor)!;
  const result = assessMission(
    members,
    dungeonRequest(floor, stage),
    equipment,
    stance,
    stage === "boss" ? definition.boss : definition.inhabitants,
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
      ? "Tim mundur sebelum bertarung: tidak dapat menjangkau target."
      : "Tim mundur sebelum bertarung: ancaman atau kondisi anggota melewati batas keselamatan.",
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
    );
    encounters.push({ stage, assessment });
    for (const risk of assessment.risks) {
      const member = team.find((entry) => entry.id === risk.memberId)!;
      member.health = Math.max(1, member.health - risk.healthLoss);
      if (risk.critical || member.health < 70)
        member.injury = "Cedera penugasan";
      member.fatigue = Math.min(100, member.fatigue + 6);
      member.mood = Math.max(0, member.mood - 2);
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
) {
  const available = roster.filter(canDeploy);
  let best: string[] = [];
  let bestScore = -Infinity;
  function visit(start: number, team: Adventurer[]) {
    if (team.length) {
      const preview = previewDungeon(team, equipment, floor, stance);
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
