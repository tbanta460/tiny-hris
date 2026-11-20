import { seededRandom } from "@/Data/monsterAttack";
import {
  initialAttributes,
  STARTING_MEMBER_SILVER,
  type MemberQuality,
} from "@/Data/memberBalance";
import type { Adventurer, AdventurerJob } from "@/Types/guild";

export const starterPackageChances = {
  ordinary: 80,
  promising: 18,
  excellent: 2,
} as const;
export function starterPackage(roll: number): MemberQuality {
  return roll < 0.8 ? "ordinary" : roll < 0.98 ? "promising" : "excellent";
}
const names = [
  "Elara",
  "Rowan",
  "Lyra",
  "Theo",
  "Kael",
  "Mira",
  "Sera",
  "Oren",
  "Nell",
  "Arin",
  "Finn",
  "Luna",
  "Iris",
  "Leon",
  "Rhea",
  "Silas",
];
const families = [
  "Windmere",
  "Ashford",
  "Moonveil",
  "Brightwell",
  "Ironwood",
  "Fernwick",
  "Vale",
  "Sunward",
  "Hawthorne",
  "Brook",
  "Reed",
  "Aster",
];
const jobs: AdventurerJob[] = ["Warrior", "Archer", "Mage", "Priest"];
const techniques: Record<AdventurerJob, string[]> = {
  Warrior: ["Sword Guard"],
  Archer: ["Quick Shot"],
  Mage: ["Arcane Bolt"],
  Priest: ["Healing Light"],
};
const accents = {
  Warrior: "rust",
  Archer: "green",
  Mage: "violet",
  Priest: "gold",
};

/** Stable IDs keep story/history links valid; account seed controls identity and stats. */
export function createStarterRoster(seed: number) {
  const random = seededRandom(seed);
  const quality = starterPackage(random());
  const chosen = Math.floor(random() * 6);
  const availableNames = [...names];
  const roles: AdventurerJob[] = [
    "Archer",
    "Warrior",
    "Mage",
    "Priest",
    jobs[Math.floor(random() * 4)],
    jobs[Math.floor(random() * 4)],
  ];
  const members: Adventurer[] = [
    "elara",
    "rowan",
    "lyra",
    "theo",
    "kael",
    "mira",
  ].map((id, index) => {
    const job = roles[index];
    const memberQuality = index === chosen ? quality : "ordinary";
    const first = availableNames.splice(
      Math.floor(random() * availableNames.length),
      1,
    )[0];
    return {
      id,
      name: `${first} ${families[Math.floor(random() * families.length)]}`,
      age: 18 + Math.floor(random() * 9),
      job,
      rank: 1,
      level: 1,
      origin: ["Aurelia", "Alderfall", "Willowmere"][Math.floor(random() * 3)],
      bio: "",
      ambition: "",
      traits: ["Novice adventurer"],
      skills: [...techniques[job]],
      status: "ready",
      activity: "Ready for assignment",
      health: 100,
      mood: 85,
      fatigue: 0,
      trust: 75,
      xp: 0,
      rankXp: 0,
      trainingRankXp: 0,
      levelXp: 0,
      gold: STARTING_MEMBER_SILVER,
      idleDays: 0,
      statScale: 2,
      startingQuality: memberQuality,
      attributes: initialAttributes(job, memberQuality, random),
      accent: accents[job],
    };
  });
  return { members, quality };
}
