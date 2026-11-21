import type {
  Adventurer,
  Attribute,
  Institution,
  TrainingRecord,
  TrainingSelection,
} from "@/Types/guild";
import { institutionQuote } from "./institutions";
import { usesStarterScale, trainingAttributeCap } from "./memberBalance";
export const trainingAttributes: Attribute[] = [
  "strength",
  "agility",
  "vitality",
  "intelligence",
  "willpower",
  "perception",
];
export const trainingPrograms = {
  short: { label: "Short training", days: 2, gain: 2, rankXp: 4 },
  intensive: { label: "Intensive training", days: 4, gain: 5, rankXp: 8 },
  combined: { label: "Combined training", days: 5, gain: 3, rankXp: 6 },
};
export function validTraining(input: unknown): input is TrainingSelection {
  if (!input || typeof input !== "object") return false;
  const { program, attributes } = input as TrainingSelection;
  return (
    Object.hasOwn(trainingPrograms, program) &&
    Array.isArray(attributes) &&
    attributes.length >= 1 &&
    attributes.length <= 3 &&
    new Set(attributes).size === attributes.length &&
    attributes.every((a) => trainingAttributes.includes(a)) &&
    (program === "combined" ? attributes.length >= 2 : attributes.length === 1)
  );
}
export function trainingPreview(
  member: Adventurer,
  selection: TrainingSelection,
  institution: Institution,
  day: number,
): TrainingRecord | null {
  if (!validTraining(selection) || institution.type !== "academy") return null;
  const program = trainingPrograms[selection.program];
  const duration = program.days + (selection.attributes.length === 3 ? 2 : 0);
  const quote = institutionQuote(
    institution,
    Math.ceil((institution.price * duration) / 3),
    duration,
  );
  const gains: Partial<Record<Attribute, number>> = {};
  for (const a of selection.attributes) {
    const current = member.attributes[a];
    const gain = usesStarterScale(member)
      ? selection.program === "intensive"
        ? 2
        : 1
      : current >= 80
        ? Math.max(1, Math.floor(program.gain * 0.4))
        : current >= 60
          ? Math.max(1, Math.floor(program.gain * 0.7))
          : program.gain;
    gains[a] = Math.max(
      0,
      Math.min(trainingAttributeCap(member) - current, gain),
    );
  }
  if (selection.attributes.some((a) => !gains[a])) return null;
  const rankXp =
    member.rank >= 5
      ? 0
      : Math.max(
          0,
          Math.min(
            program.rankXp,
            30 - (member.trainingRankXp ?? 0),
            100 - (member.rankXp ?? member.xp),
          ),
        );
  return {
    ...selection,
    attributes: [...selection.attributes],
    institutionId: institution.id,
    startedDay: day,
    endDay: day + quote.days,
    cost: quote.cost,
    baseCost: quote.baseCost,
    baseDays: quote.baseDays,
    gains,
    rankXp,
  };
}
