import type { Adventurer, BattleStats, GuildRequest } from "@/Types/guild";

export interface MonsterDefinition {
  id: string;
  name: string;
  element: "Netral" | "Tanah" | "Air" | "Angin";
  grouping: "Bergerombol" | "Soliter" | "Keluarga kecil";
  behavior: string;
  remains: "corpse" | "crystal";
  diseaseRisk: boolean;
  skills: string[];
  weakness: string;
  stats: BattleStats;
}
export const monsters: MonsterDefinition[] = [
  {
    id: "thorn-wolf",
    name: "Serigala Duri",
    element: "Netral",
    grouping: "Bergerombol",
    behavior: "Mengejar mangsa dan menyergap rombongan di jalan hutan.",
    remains: "corpse",
    diseaseRisk: false,
    skills: ["Gigitan kawanan", "Serangan cepat"],
    weakness: "Pertahanan tipis; serangan area memecah kawanan.",
    stats: {
      hp: 85,
      attack: 38,
      defense: 18,
      magic: 0,
      resistance: 15,
      speed: 65,
    },
  },
  {
    id: "stone-boar",
    name: "Babi Hutan Batu",
    element: "Tanah",
    grouping: "Keluarga kecil",
    behavior: "Menyeruduk penyusup, merusak ladang, dan menutup akses tambang.",
    remains: "corpse",
    diseaseRisk: true,
    skills: ["Serudukan batu", "Semburan empedu beracun"],
    weakness: "Lambat dan memiliki pertahanan sihir rendah.",
    stats: {
      hp: 160,
      attack: 58,
      defense: 66,
      magic: 12,
      resistance: 18,
      speed: 20,
    },
  },
  {
    id: "goblin-scout",
    name: "Goblin Pengintai",
    element: "Netral",
    grouping: "Bergerombol",
    behavior: "Mengintai jalur dagang, memasang jebakan, dan merampas pasokan.",
    remains: "corpse",
    diseaseRisk: false,
    skills: ["Jebakan tali", "Penyergapan"],
    weakness: "Penembak dan pengintai membantu mengenali jebakan.",
    stats: {
      hp: 75,
      attack: 32,
      defense: 22,
      magic: 0,
      resistance: 20,
      speed: 48,
    },
  },
  {
    id: "marsh-slime",
    name: "Slime Rawa",
    element: "Air",
    grouping: "Bergerombol",
    behavior: "Berkumpul di sumber air dan meninggalkan lendir.",
    remains: "crystal",
    diseaseRisk: false,
    skills: ["Lendir pekat", "Tubuh lentur"],
    weakness: "Serangan fisik kurang efektif; sihir menembus tubuhnya.",
    stats: {
      hp: 90,
      attack: 15,
      defense: 70,
      magic: 35,
      resistance: 12,
      speed: 12,
    },
  },
  {
    id: "spore-moth",
    name: "Ngengat Spora",
    element: "Angin",
    grouping: "Bergerombol",
    behavior:
      "Menyebarkan spora saat menyerang. Spora yang tertinggal perlu ditangani.",
    remains: "crystal",
    diseaseRisk: false,
    skills: ["Awan spora", "Kepakan beracun"],
    weakness:
      "Tubuh rapuh; Mage mengatasi kelompok, Priest membantu pemulihan.",
    stats: {
      hp: 55,
      attack: 12,
      defense: 10,
      magic: 52,
      resistance: 28,
      speed: 60,
    },
  },
  {
    id: "ruin-golem",
    name: "Golem Reruntuhan",
    element: "Tanah",
    grouping: "Soliter",
    behavior: "Menjaga ruang tersegel dan menghalangi pintu reruntuhan.",
    remains: "crystal",
    diseaseRisk: false,
    skills: ["Hantaman batu", "Inti arkanum"],
    weakness: "Archer membidik inti, Mage menghadapi lapisan batu.",
    stats: {
      hp: 240,
      attack: 64,
      defense: 85,
      magic: 40,
      resistance: 35,
      speed: 10,
    },
  },
];
export const monsterById = (id: string) =>
  monsters.find((monster) => monster.id === id);
export const battleLabels: Record<keyof BattleStats, string> = {
  hp: "HP",
  attack: "Attack",
  defense: "Defense",
  magic: "Magic",
  resistance: "Resistance",
  speed: "Speed",
};
export function adventurerBattleStats(member: Adventurer): BattleStats {
  const { strength, agility, vitality, intelligence, willpower, perception } =
    member.attributes;
  return {
    hp: Math.round(60 + vitality * 2 + member.level * 4),
    attack: Math.round(
      (member.job === "Archer" ? agility * 0.7 + perception * 0.3 : strength) +
        member.rank * 5,
    ),
    defense: Math.round(
      vitality * 0.6 + strength * 0.25 + (member.job === "Warrior" ? 18 : 0),
    ),
    magic: Math.round(
      (intelligence * 0.7 + willpower * 0.3) *
        (member.job === "Mage" || member.job === "Priest" ? 1.2 : 0.5),
    ),
    resistance: Math.round(willpower * 0.65 + intelligence * 0.25),
    speed: Math.round(agility * 0.8 + perception * 0.2),
  };
}

export function encounterAdvantage(
  members: Adventurer[],
  request: GuildRequest,
) {
  const monster = request.encounter && monsterById(request.encounter.monsterId);
  if (!monster || !members.length) return 0;
  const stats = members.map(adventurerBattleStats);
  const attack =
    stats.reduce((sum, entry) => sum + entry.attack, 0) / stats.length;
  const magic =
    stats.reduce((sum, entry) => sum + entry.magic, 0) / stats.length;
  const physical = (attack - monster.stats.defense) / 12;
  const magical = (magic - monster.stats.resistance) / 12;
  const average = (key: keyof BattleStats) =>
    stats.reduce((sum, entry) => sum + entry[key], 0) / stats.length;
  const incoming =
    Math.max(5, monster.stats.attack - average("defense") * 0.4) +
    Math.max(0, monster.stats.magic - average("resistance") * 0.4);
  const endurance =
    (average("hp") - monster.stats.hp - incoming * request.encounter!.count) /
    90;
  const tempo = (average("speed") - monster.stats.speed) / 30;
  const support = members.some((member) => member.job === "Priest") ? 2 : 0;
  const area =
    monster.grouping === "Bergerombol" &&
    members.some((member) => member.job === "Mage")
      ? 3
      : 0;
  const pressure = Math.max(0, (request.encounter!.count - members.length) * 2);
  const scout =
    monster.id === "goblin-scout" &&
    members.some((member) => member.job === "Archer")
      ? 3
      : 0;
  return Math.max(
    -15,
    Math.min(
      12,
      Math.round(
        (physical + magical) / 2 +
          endurance +
          tempo +
          support +
          area +
          scout -
          pressure,
      ),
    ),
  );
}
