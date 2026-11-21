import type { Adventurer, Institution } from "@/Types/guild";
import type { SkillFocus, SkillLoadout, SkillStudy } from "@/Types/skills";
import { institutionQuote } from "./institutions";
import {
  learnedSkills,
  memberSkills,
  skillById,
  skillRandom,
  skillSeed,
  skillSlots,
} from "./memberSkills";

export const skillFocusLabels: Record<SkillFocus, string> = {
  offense: "Offense",
  protection: "Protection",
  support: "Support",
};
export const isSkillFocus = (value: unknown): value is SkillFocus =>
  value === "offense" || value === "protection" || value === "support";
export function validSkillLoadout(input: unknown): input is SkillLoadout {
  if (!input || typeof input !== "object") return false;
  const load = input as SkillLoadout;
  return (["active", "passive"] as const).every(
    (kind) =>
      Array.isArray(load[kind]) &&
      load[kind].length <= skillSlots[kind] &&
      load[kind].every((id) => typeof id === "string" && id.length <= 100) &&
      new Set(load[kind]).size === load[kind].length,
  );
}
export function canEquipSkillLoadout(member: Adventurer, load: SkillLoadout) {
  const learned = learnedSkills(member);
  return (
    validSkillLoadout(load) &&
    (["active", "passive"] as const).every((kind) =>
      load[kind].every((id) =>
        learned.some(
          (s) => s.id === id && s.kind === kind && s.job === member.job,
        ),
      ),
    )
  );
}
export function skillStudyPreview(
  member: Adventurer,
  institution: Institution,
  focus: SkillFocus,
  day: number,
): SkillStudy | null {
  if (!isSkillFocus(focus) || institution.type !== "academy") return null;
  const known = new Set(learnedSkills(member).map((s) => s.id));
  const candidates = memberSkills.filter(
    (s) => s.job === member.job && s.focus === focus && !known.has(s.id),
  );
  if (!candidates.length) return null;
  // Study one tier at a time; the player always sees every possible result.
  const tier = Math.min(...candidates.map((s) => s.tier));
  const pool = candidates
    .filter((s) => s.tier === tier)
    .map((s) => s.id)
    .sort();
  const quote = institutionQuote(
    institution,
    Math.ceil(institution.price * (1 + tier * 0.5)),
    tier + 1,
  );
  return {
    institutionId: institution.id,
    focus,
    pool,
    seed: skillSeed(`${member.id}/${day}/${known.size}/${focus}`),
    startedDay: day,
    endDay: day + quote.days,
    cost: quote.cost,
  };
}
export function finishSkillStudy(member: Adventurer, study: SkillStudy) {
  const known = new Set(learnedSkills(member).map((s) => s.id));
  const pool = study.pool.filter((id) => {
    const s = skillById(id);
    return s?.job === member.job && !known.has(id);
  });
  if (!pool.length) return { member, skill: undefined };
  const chosen = skillById(
    pool[Math.floor(skillRandom(study.seed)() * pool.length)],
  )!;
  // Learning never silently changes the player's selected loadout.
  return {
    member: { ...member, skills: [...member.skills, chosen.id] },
    skill: chosen,
  };
}
