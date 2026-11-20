import { graduationPeriod, generateGraduates } from "@/Data/academyGraduation";
import type { Applicant, GuildState } from "@/Types/guild";

export function recommendationAvailable(
  state: GuildState,
  applicant: Applicant,
) {
  const recommendation = applicant.recommendation;
  if (!recommendation) return true;
  const cohort = state.academyGraduation?.cohorts[recommendation.cohortId];
  return (
    !!cohort &&
    state.day >= cohort.startDay &&
    state.day < cohort.expiresDay &&
    cohort.candidates.some((candidate) => candidate.id === applicant.id) &&
    !state.members.some((member) => member.id === applicant.member.id)
  );
}
export function initializeAcademyGraduation(
  previous: GuildState,
  seed: number,
): GuildState {
  const state: GuildState = {
    ...previous,
    academyGraduation: structuredClone(
      previous.academyGraduation ?? {
        version: 1,
        announcements: {},
        cohorts: {},
      },
    ),
    reports: [...previous.reports],
  };
  const system = state.academyGraduation!;
  const period = graduationPeriod(state.day);
  const publicApplicants = state.applicants
    .filter((applicant) => !applicant.recommendation)
    .map((applicant) =>
      applicant.source === "Academy recommendation"
        ? { ...applicant, source: "Open applications" as const }
        : applicant,
    );
  const offers: Applicant[] = [];
  for (const institution of state.institutions.filter(
    (item) => item.type === "academy",
  )) {
    const id = `${institution.id}-${period.year}`;
    if (
      state.day >= period.startDay - 5 &&
      state.day < period.startDay &&
      !system.announcements[id]
    ) {
      system.announcements[id] = true;
      state.reports.unshift({
        id: `graduation-notice-${id}`,
        day: state.day,
        type: "academy",
        title: `${institution.name} is preparing graduate recommendations`,
        body: "Recommendations are available from Autumn 26 through Winter 5. Prepare funds and capacity for new members.",
        unread: true,
      });
    }
    if (!period.active) continue;
    if (!system.cohorts[id]) {
      system.cohorts[id] = {
        institutionId: institution.id,
        year: period.year,
        relationship: institution.relationship,
        issuedDay: state.day,
        startDay: period.startDay,
        expiresDay: period.expiresDay,
        candidates: generateGraduates(
          institution,
          period.year,
          seed,
          state.starterSeed !== undefined,
        ),
      };
      state.reports.unshift({
        id: `graduation-open-${id}`,
        day: state.day,
        type: "academy",
        title: `Graduate recommendations from ${institution.name} available`,
        body: "Review candidates in Recruitment. Recommendations close after Winter 5.",
        unread: true,
      });
    }
    for (const applicant of system.cohorts[id].candidates)
      if (recommendationAvailable(state, applicant))
        offers.push(structuredClone(applicant));
  }
  return { ...state, applicants: [...publicApplicants, ...offers] };
}
