import { calendarAt, DAYS_PER_YEAR } from "./calendar";
import { seededRandom, seedFromString } from "./monsterAttack";
import { initialAttributes, STARTING_MEMBER_SILVER } from "./memberBalance";
import type {
  AdventurerJob,
  Applicant,
  Attribute,
  Institution,
} from "@/Types/guild";

export const graduateQualityLabels = {
  ordinary: "Ordinary",
  promising: "Promising",
  excellent: "Excellent",
};
export function graduationPeriod(day: number) {
  const { year } = calendarAt(day);
  const startDay = (year - 1) * DAYS_PER_YEAR + 86;
  const expiresDay = startDay + 10;
  return {
    year,
    startDay,
    expiresDay,
    active: day >= startDay && day < expiresDay,
    remaining: Math.max(0, expiresDay - Math.max(day, startDay)),
  };
}
export function nextCalendarDate(
  currentDay: number,
  seasonIndex: number,
  dayOfSeason: number,
) {
  const year = calendarAt(currentDay).year;
  const target = (year - 1) * DAYS_PER_YEAR + seasonIndex * 30 + dayOfSeason;
  return target < currentDay ? target + DAYS_PER_YEAR : target;
}
export function generateGraduates(
  institution: Institution,
  year: number,
  seed: number,
  smallScale = false,
): Applicant[] {
  const rng = seededRandom(
    seed ^ seedFromString(`graduates/${institution.id}/${year}`),
  );
  const integer = (min: number, max: number) =>
    min + Math.floor(rng() * (max - min + 1));
  const names = [
    "Avel",
    "Celia",
    "Darian",
    "Eira",
    "Finn",
    "Iris",
    "Luca",
    "Nadia",
    "Orin",
    "Sylva",
    "Tarin",
    "Vera",
  ];
  const families = [
    "Dawnmere",
    "Ashvale",
    "Silverleaf",
    "Briarwood",
    "Starfall",
    "Windhaven",
    "Oakwell",
    "Moonbrook",
  ];
  const jobs: AdventurerJob[] = ["Warrior", "Archer", "Mage", "Priest"];
  const core: Record<AdventurerJob, Attribute[]> = {
    Warrior: ["strength", "vitality"],
    Archer: ["agility", "perception"],
    Mage: ["intelligence", "willpower"],
    Priest: ["willpower", "intelligence"],
  };
  const support: Record<AdventurerJob, Attribute[]> = {
    Warrior: ["willpower", "agility"],
    Archer: ["vitality", "willpower"],
    Mage: ["agility", "perception"],
    Priest: ["vitality", "perception"],
  };
  const techniques = {
    Warrior: ["Sword Guard", "Heavy Strike", "Iron Resolve"],
    Archer: ["Quick Shot", "Forest Tracking", "Precision Shot"],
    Mage: ["Arcane Bolt", "Mana Sense", "Rune Reading"],
    Priest: ["Healing Light", "Purify", "Sanctuary"],
  };
  const attributes: Attribute[] = [
    "strength",
    "agility",
    "vitality",
    "intelligence",
    "willpower",
    "perception",
  ];
  const band =
    institution.relationship < 25
      ? 0
      : institution.relationship < 50
        ? 1
        : institution.relationship < 75
          ? 2
          : 3;
  const ordinary = [0.85, 0.65, 0.35, 0.1][band];
  const excellent = [0.01, 0.05, 0.15, 0.4][band];
  return Array.from({ length: 3 }, (_, index) => {
    const roll = rng();
    const quality =
      roll < ordinary
        ? "ordinary"
        : roll >= 1 - excellent
          ? "excellent"
          : "promising";
    const tier = quality === "ordinary" ? 0 : quality === "promising" ? 1 : 2;
    const job = jobs[integer(0, 3)];
    const id = `graduate-${institution.id}-${year}-${index}`;
    const values = smallScale
      ? initialAttributes(job, quality, rng)
      : (Object.fromEntries(
          attributes.map((attribute) => {
            const range = core[job].includes(attribute)
              ? [
                  [40, 55],
                  [56, 72],
                  [73, 88],
                ][tier]
              : support[job].includes(attribute)
                ? [
                    [30, 45],
                    [40, 57],
                    [50, 67],
                  ][tier]
                : [
                    [20, 35],
                    [25, 42],
                    [30, 47],
                  ][tier];
            return [attribute, integer(range[0], range[1])];
          }),
        ) as Record<Attribute, number>);
    const progress = [10, 20, 30][tier];
    return {
      id: `app-${id}`,
      source: "Academy recommendation",
      fee: integer(
        ...([
          [120, 180],
          [230, 320],
          [380, 500],
        ][tier] as [number, number]),
      ),
      motivation: "Ready to join and gain field experience with the guild.",
      recommendation: {
        cohortId: `${institution.id}-${year}`,
        institutionId: institution.id,
        year,
        quality,
        expiresDay: (year - 1) * DAYS_PER_YEAR + 96,
      },
      member: {
        ...(smallScale
          ? { statScale: 2 as const, startingQuality: quality }
          : {}),
        id,
        name: `${names[integer(0, names.length - 1)]} ${families[(integer(0, families.length - 1) + index) % families.length]}`,
        age: integer(18, 23),
        job,
        rank: 1,
        level: smallScale ? 1 + tier : integer(3 + tier * 3, 5 + tier * 3),
        origin: institution.name,
        bio: "",
        ambition: "",
        traits: ["Academy graduate"],
        skills: techniques[job].slice(0, tier + 1),
        status: "ready",
        activity: "Ready for assignment",
        mood: integer(78, 92),
        fatigue: 0,
        trust: 60,
        health: 100,
        xp: progress,
        rankXp: progress,
        trainingRankXp: progress,
        levelXp: 0,
        gold: smallScale ? STARTING_MEMBER_SILVER : 120,
        idleDays: 0,
        attributes: values,
        accent: {
          Warrior: "rust",
          Archer: "green",
          Mage: "violet",
          Priest: "gold",
        }[job],
      },
    };
  });
}
