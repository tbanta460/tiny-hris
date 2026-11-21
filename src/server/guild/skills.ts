import type { GuildState } from "@/Types/guild";
import type { SkillFocus, SkillLoadout } from "@/Types/skills";
import { initializeMemberSkills } from "@/Data/memberSkills";
import {
  canEquipSkillLoadout,
  skillFocusLabels,
  skillStudyPreview,
} from "@/Data/skillTraining";

export function initializeSkills(state: GuildState, _seed = 1): GuildState {
  const seed = state.starterSeed ?? 1;
  return {
    ...state,
    members: state.members.map((m) => initializeMemberSkills(m, seed)),
    applicants: state.applicants.map((a) => ({
      ...a,
      member: initializeMemberSkills(a.member, seed),
    })),
    ...(state.academyGraduation
      ? {
          academyGraduation: {
            ...state.academyGraduation,
            cohorts: Object.fromEntries(
              Object.entries(state.academyGraduation.cohorts).map(([id, c]) => [
                id,
                {
                  ...c,
                  candidates: c.candidates.map((a) => ({
                    ...a,
                    member: initializeMemberSkills(a.member, seed),
                  })),
                },
              ]),
            ),
          },
        }
      : {}),
  };
}
export function equipMemberSkills(
  state: GuildState,
  id: string,
  load: SkillLoadout,
): string | null {
  const member = state.members.find((m) => m.id === id);
  if (!member) return "Member not found.";
  if (!["ready", "rest"].includes(member.status))
    return "Change skills after this member returns.";
  if (!canEquipSkillLoadout(member, load))
    return "Choose up to 2 learned active skills and 2 learned passive skills for this job.";
  member.equippedSkills = structuredClone(load);
  return null;
}
export function enrollSkillStudy(
  state: GuildState,
  id: string,
  institutionId: string,
  focus: SkillFocus,
): string | null {
  const member = state.members.find((m) => m.id === id),
    institution = state.institutions.find((i) => i.id === institutionId);
  if (!member || !institution) return "Member or academy not found.";
  if (!["ready", "rest"].includes(member.status))
    return "This member is occupied with another activity.";
  if (member.health < 70 || member.injury)
    return "Restore this member's health before studying.";
  const preview = skillStudyPreview(member, institution, focus, state.day);
  if (!preview) return "No unlearned skills are available in this field.";
  if (
    state.members.filter((m) => m.status === "academy").length >=
    institution.capacity
  )
    return "This academy is at capacity.";
  if (state.gold < preview.cost)
    return "Insufficient guild funds for skill study.";
  state.gold -= preview.cost;
  member.skillStudy = preview;
  member.training = undefined;
  member.status = "academy";
  member.activity = `${skillFocusLabels[focus]} skill study · ${institution.name}`;
  member.availableDay = preview.endDay;
  member.idleDays = 0;
  return null;
}
