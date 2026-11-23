import { nextCalendarDate } from "@/Data/academyGraduation";
import { generateSeasonSchedule } from "@/Data/monsterAttack";
import { generateEpidemicSchedule } from "@/Data/epidemic";
import { generateForestSchedule } from "@/Data/forests";
import type { GuildState } from "@/Types/guild";

/** Debug-only calendar translation. No daily costs, rewards or world ticks run. */
export function setDebugCalendar(
  previous: GuildState,
  seasonIndex: number,
  dayOfSeason: number,
): GuildState {
  if (
    !Number.isInteger(seasonIndex) ||
    seasonIndex < 0 ||
    seasonIndex > 3 ||
    !Number.isInteger(dayOfSeason) ||
    dayOfSeason < 1 ||
    dayOfSeason > 30
  )
    throw new Error("Invalid test date.");
  const target = nextCalendarDate(previous.day, seasonIndex, dayOfSeason);
  const delta = target - previous.day;
  if (!delta) return structuredClone(previous);
  const state = structuredClone(previous);
  const shift = (value: number | undefined | null) =>
    typeof value === "number" ? value + delta : value;
  state.day = target;
  if (state.government) {
    state.government.lastDay += delta;
    for (const key of ["warningDay", "takeoverDay", "closedDay"] as const)
      if (state.government[key] !== undefined) state.government[key] += delta;
  }
  state.lastSummaryDay = null;
  if (state.forests) {
    const forests = state.forests;
    for (const fire of forests.fires) {
      fire.startDay += delta;
      fire.graceUntil += delta;
      if (fire.handledDay !== undefined) fire.handledDay += delta;
      if (fire.extinguishedDay !== undefined) fire.extinguishedDay += delta;
      if (fire.resolvedDay !== undefined) fire.resolvedDay += delta;
    }
    for (const group of forests.migrations) {
      group.departureDay += delta;
      group.arrivalDay += delta;
      if (group.resolvedDay !== undefined) group.resolvedDay += delta;
    }
    forests.lastDay = target;
    forests.schedule = [];
    forests.generatedSeasons = [];
    generateForestSchedule(
      forests,
      target,
      state.eventSystem?.guildXp ?? 0,
      target + 1,
    );
  }
  if (state.dungeon) {
    for (const floor of Object.keys(state.dungeon.clearedFloors))
      state.dungeon.clearedFloors[floor] += delta;
    for (const run of state.dungeon.runs) {
      run.departedDay += delta;
      run.nextActionDay += delta;
      run.returnDay += delta;
      if (run.settledDay !== undefined) run.settledDay += delta;
      for (const entry of run.log) entry.day += delta;
    }
  }
  for (const member of state.members) {
    if (member.availableDay !== undefined) member.availableDay += delta;
    if (member.skillStudy) {
      member.skillStudy.startedDay += delta;
      member.skillStudy.endDay += delta;
    }
    if (member.training) {
      member.training.startedDay += delta;
      member.training.endDay += delta;
    }
    if (member.death) member.death.day += delta;
  }
  for (const request of state.requests) {
    request.postedDay += delta;
    if (request.deadline !== undefined) request.deadline += delta;
  }
  for (const expedition of state.expeditions) {
    expedition.departedDay += delta;
    expedition.returnDay += delta;
    for (const key of [
      "objectiveDay",
      "objectiveResolvedDay",
      "missionResolvedDay",
    ] as const)
      if (expedition[key] !== undefined) expedition[key] += delta;
  }
  for (const incident of state.world.incidents) {
    incident.openedDay += delta;
    if (incident.resolvedDay !== undefined) incident.resolvedDay += delta;
  }
  for (const remains of state.world.remains) {
    remains.day += delta;
    if (remains.handledDay !== undefined) remains.handledDay += delta;
    if (remains.waterRiskDay !== undefined) remains.waterRiskDay += delta;
  }
  for (const id of Object.keys(state.world.discovered))
    state.world.discovered[id] += delta;
  for (const id of Object.keys(state.storyStarted))
    state.storyStarted[id] += delta;
  for (const story of Object.values(state.stories))
    if (story) story.startedDay += delta;
  for (const report of state.reports) report.day += delta;
  state.westernArc.riverDay = shift(state.westernArc.riverDay) as number | null;
  state.westernArc.outbreakDay = shift(state.westernArc.outbreakDay) as
    | number
    | null;
  if (state.institutionRelations)
    for (const id of Object.keys(state.institutionRelations.nextOfferDay))
      state.institutionRelations.nextOfferDay[id] += delta;
  if (state.eventSystem) {
    for (const attack of state.eventSystem.attacks) {
      attack.startDay += delta;
      attack.nextSpreadDay += delta;
      attack.resolvedDay = shift(attack.resolvedDay) as number | null;
    }
    for (const site of Object.values(state.eventSystem.sites))
      site.clearedDay = shift(site.clearedDay) as number | null;
    state.eventSystem.schedule = [];
    state.eventSystem.generatedSeasons = [];
    generateSeasonSchedule(state.eventSystem, target, target + 1);
  }
  if (state.epidemics) {
    for (const outbreak of state.epidemics.outbreaks) {
      outbreak.startDay += delta;
      if (outbreak.resolvedDay !== undefined) outbreak.resolvedDay += delta;
      if (outbreak.waterUntil > 0) outbreak.waterUntil += delta;
      if (outbreak.careUntil > 0) outbreak.careUntil += delta;
    }
    state.epidemics.lastDay = target;
    state.epidemics.schedule = [];
    state.epidemics.generatedSeasons = [];
    generateEpidemicSchedule(
      state.epidemics,
      target,
      state.eventSystem?.guildXp ?? 0,
      target + 1,
    );
  }
  return state;
}
