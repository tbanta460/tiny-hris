import type { GuildState, GuildReport } from "@/Types/guild";
import {
  COLLAPSE_DAYS,
  COLLAPSE_THRESHOLD,
  governmentLocked,
  initialGovernment,
} from "@/Data/government";
import {
  localScores,
  regionalScores,
  needKeys,
  locationById,
} from "@/Data/world";
import { attackProfiles, siteKey } from "@/Data/monsterAttack";
import { adminResolveAttack, triggerMonsterAttack } from "./monsterAttack";
import { adminResolveEpidemic } from "./epidemic";

function report(state: GuildState, id: string, title: string, body: string) {
  if (state.reports.some((r) => r.id === id)) return;
  const entry: GuildReport = {
    id,
    day: state.day,
    title,
    body,
    type: "guild",
    unread: true,
  };
  state.reports.unshift(entry);
}

/** Accumulated disruption is derived from unresolved needs, never from a story chapter. */
export function advanceRegionalDistress(state: GuildState) {
  const pressure = { ...state.world.distress };
  for (const region of state.world.serviceAreas) {
    const scores = localScores(state, region, true);
    if (!scores) continue;
    const previous = pressure[region] ?? 0;
    const severe = Object.values(scores).filter((n) => n <= 25).length;
    const change =
      scores.food <= 15 || scores.health <= 15
        ? severe >= 3
          ? 4
          : 3
        : scores.food >= 35 &&
            scores.health >= 35 &&
            scores.safety >= 35 &&
            scores.access >= 35
          ? -8
          : -2;
    const next = Math.max(0, Math.min(100, previous + change));
    if (next > 0 || previous > 0) pressure[region] = next;
    for (const threshold of [30, 60, 85])
      if (previous < threshold && next >= threshold)
        report(
          state,
          `distress-${region}-${threshold}-${state.day}`,
          `Disruption deepens in ${locationById(region)?.name}`,
          "Prolonged shortages and untreated illness are disrupting trade, work, and public order. Address the underlying causes to restore stability.",
        );
  }
  if (Object.keys(pressure).length)
    state.world = { ...state.world, distress: pressure };
}

/** Only a simultaneous, sustained collapse of all five regional indicators locks the ending. */
export function assessGovernmentCollapse(state: GuildState) {
  const government = state.government ?? initialGovernment(state.day - 1);
  if (governmentLocked(government) || government.lastDay >= state.day) return;
  const scores = regionalScores(state);
  const allCritical =
    state.world.serviceAreas.length > 0 &&
    needKeys.every((key) => scores[key] <= COLLAPSE_THRESHOLD);
  const allSevere =
    state.world.serviceAreas.length > 0 &&
    needKeys.every((key) => scores[key] <= 25);
  const criticalDays = allCritical ? government.criticalDays + 1 : 0;
  state.government = {
    ...government,
    lastDay: state.day,
    criticalDays,
    phase: allSevere ? "warning" : "normal",
  };
  if (allSevere && government.phase !== "warning") {
    state.government.warningDay = state.day;
    report(
      state,
      `collapse-warning-${state.day}`,
      "All regional needs are collapsing",
      `All five welfare indicators are critically low. If every indicator remains at ${COLLAPSE_THRESHOLD} or below for ${COLLAPSE_DAYS} consecutive days, government takeover becomes irreversible. Restore at least one indicator above that threshold before the third critical day.`,
    );
  }
  if (!allSevere && government.phase === "warning")
    report(
      state,
      `collapse-averted-${state.day}`,
      "Immediate collapse averted",
      "Conditions have improved enough to avert an immediate takeover. Unresolved sources of trouble still need attention.",
    );
  if (criticalDays < COLLAPSE_DAYS) return;
  state.government = {
    ...state.government,
    phase: "takeover",
    takeoverDay: state.day,
  };
  state.eventSystem!.schedulingEnabled = false;
  report(
    state,
    `takeover-${state.day}`,
    "The government takes control",
    "With every essential service collapsed, Valencia has taken over relief operations. Guild operations are suspended. Troops, healers, and supply convoys are on their way. This takeover cannot be reversed.",
  );
}

function suspendAssignments(state: GuildState) {
  for (const expedition of state.expeditions)
    if (expedition.status === "active") {
      expedition.status = "completed";
      expedition.outcome = "cancelled";
      expedition.returnDay = state.day;
      expedition.resolutionReason =
        "Guild operations suspended during government takeover. No assignment reward awarded.";
    }
  for (const request of state.requests)
    if (["open", "active"].includes(request.status) && request.kind !== "story")
      request.status = "expired";
  for (const run of state.dungeon?.runs ?? [])
    if (run.phase !== "completed") {
      run.phase = "completed";
      run.outcome = "retreated";
      run.returnDay = state.day;
      run.settledDay = state.day;
      run.coins = 0;
      run.pendingDrops = [];
      run.log.push({
        day: state.day,
        text: "Exploration ended during government takeover. No expedition rewards were settled.",
      });
    }
  state.members = state.members.map((m) =>
    m.status === "dead"
      ? m
      : {
          ...m,
          status: m.injury ? "rest" : "ready",
          availableDay: undefined,
          training: undefined,
          skillStudy: undefined,
          activity: "Guild operations suspended",
        },
  );
}

function governmentRecovery(state: GuildState, step: number) {
  const system = state.eventSystem!;
  if (step === 1) {
    suspendAssignments(state);
    for (const attack of system.attacks)
      if (attack.status === "active") adminResolveAttack(state, attack.id);
    for (const remains of state.world.remains) remains.handledDay ??= state.day;
    for (const outbreak of state.epidemics?.outbreaks ?? [])
      if (outbreak.status !== "resolved") {
        outbreak.identified = true;
        outbreak.contamination = 0;
        outbreak.status = "recovering";
        for (const source of outbreak.sources) source.contained = true;
      }
    for (const fire of state.forests?.fires ?? [])
      if (fire.status !== "resolved") {
        fire.status = "recovering";
        fire.intensity = 0;
        fire.pressure = 0;
        fire.extinguishedDay ??= state.day;
      }
    for (const group of state.forests?.migrations ?? [])
      if (group.status !== "resolved") {
        group.status = "resolved";
        group.resolvedDay = state.day;
      }
  }
  for (const site of Object.values(system.sites)) {
    site.occupiedBy = null;
    site.damage = Math.max(0, site.damage - 40);
    site.clearedDay = state.day;
  }
  for (const profile of attackProfiles) {
    const supply = system.supplies[profile.id];
    supply.stock = Math.max(
      supply.stock,
      (locationById(profile.id)!.population ?? 1) * step * 3,
    );
    supply.foodScore = [0, 35, 60, 85][step];
    supply.shortageDays = Math.max(0, supply.shortageDays - 8);
  }
  for (const outbreak of state.epidemics?.outbreaks ?? [])
    if (outbreak.status !== "resolved") {
      outbreak.illness = Math.max(0, outbreak.illness - 35);
      if (step === 3 || outbreak.illness === 0) {
        outbreak.illness = 0;
        outbreak.status = "resolved";
        outbreak.resolvedDay = state.day;
      }
    }
  if (state.forests)
    for (const zone of Object.values(state.forests.zones))
      zone.damage = Math.max(0, zone.damage - 35);
  for (const fire of state.forests?.fires ?? [])
    if (step === 3) {
      fire.status = "resolved";
      fire.resolvedDay ??= state.day;
    }
  state.world.distress = Object.fromEntries(
    state.world.serviceAreas.map((id) => [id, [0, 70, 35, 0][step]]),
  );
  if (step === 3) {
    for (const site of Object.values(system.sites)) site.damage = 0;
    for (const profile of attackProfiles)
      system.supplies[profile.id].shortageDays = 0;
    for (const incident of state.world.incidents)
      incident.resolvedDay ??= state.day;
  }
}

/** A terminal gameplay sequence: no normal costs, rewards, story steps or player progression tick here. */
export function advanceGovernmentDay(previous: GuildState): GuildState {
  if (previous.government?.phase === "closed") return previous;
  const state = structuredClone(previous);
  state.day++;
  const elapsed = state.day - state.government!.takeoverDay!;
  state.government!.lastDay = state.day;
  if (elapsed <= 3) {
    governmentRecovery(state, elapsed);
    state.government!.phase = elapsed === 3 ? "secured" : "stabilizing";
    const messages = [
      ["", ""],
      [
        "Relief forces arrive",
        "Royal troops secure occupied sites while healers contain contamination. Food convoys begin reaching the settlements. Guild assignments have been suspended.",
      ],
      [
        "Relief operations make progress",
        "Damaged routes reopen, food reaches more homes, and treatment continues. Residents cautiously return to their daily activities.",
      ],
      [
        "The region is safe again",
        "Markets reopen and supply carts return. The major threats are contained. For the first time in days, the streets are calm.",
      ],
    ];
    report(
      state,
      `government-relief-${state.government!.takeoverDay}-${elapsed}`,
      messages[elapsed][0],
      messages[elapsed][1],
    );
  } else {
    state.government!.phase = "closed";
    state.government!.closedDay = state.day;
    report(
      state,
      `government-closure-${state.government!.takeoverDay}`,
      `${state.guildName} is dissolved`,
      `Royal officers arrive at the guildhall. The guildmaster is arrested, the doors are sealed, and ${state.guildName} is dissolved. The region has survived, but your guild's journey ends here.`,
    );
  }
  state.lastSummaryDay = state.day;
  return state;
}

/** Debug fixture uses real supplies, occupied sites and unrest; no fake welfare override. */
export function governmentTestScenario(
  state: GuildState,
  scenario: "collapse" | "recover",
) {
  if (governmentLocked(state.government))
    return "Takeover is irreversible. Reset the guild to start another test.";
  if (!state.eventSystem) return "The world simulation is not active.";
  state.world.distress ??= {};
  if (scenario === "collapse") {
    for (const profile of attackProfiles) {
      let attack = state.eventSystem.attacks.find(
        (a) => a.regionId === profile.id && a.status === "active",
      );
      if (!attack) {
        triggerMonsterAttack(state, profile.id, profile.path[0], "high", true);
        attack = state.eventSystem.attacks.at(-1)!;
      }
      for (const site of locationById(profile.id)!.sites)
        state.eventSystem.sites[siteKey(profile.id, site.id)] = {
          occupiedBy: attack.id,
          damage: 100,
          clearedDay: null,
        };
      Object.assign(state.eventSystem.supplies[profile.id], {
        stock: 0,
        shortageDays: 25,
        foodScore: 0,
      });
      state.world.distress[profile.id] = 100;
    }
  } else {
    for (const attack of state.eventSystem.attacks)
      if (attack.status === "active") adminResolveAttack(state, attack.id);
    for (const outbreak of state.epidemics?.outbreaks ?? [])
      if (outbreak.status !== "resolved")
        adminResolveEpidemic(state, outbreak.id);
    for (const site of Object.values(state.eventSystem.sites)) {
      site.damage = 0;
      site.occupiedBy = null;
    }
    for (const profile of attackProfiles)
      Object.assign(state.eventSystem.supplies[profile.id], {
        stock: locationById(profile.id)!.population! * 13,
        shortageDays: 0,
        foodScore: 95,
      });
    if (state.forests) {
      for (const zone of Object.values(state.forests.zones)) zone.damage = 0;
      for (const fire of state.forests.fires) {
        fire.status = "resolved";
        fire.intensity = 0;
        fire.pressure = 0;
        fire.resolvedDay = state.day;
      }
    }
    for (const remains of state.world.remains) remains.handledDay ??= state.day;
    state.world.distress = Object.fromEntries(
      state.world.serviceAreas.map((id) => [id, 0]),
    );
    if (state.government)
      state.government = {
        ...state.government,
        phase: "normal",
        criticalDays: 0,
        lastDay: state.day,
      };
  }
  report(
    state,
    `government-debug-${state.day}-${scenario}`,
    "Government test scenario applied",
    scenario === "collapse"
      ? "All three settlements are critically disrupted. Advance days to test the warning and takeover sequence."
      : "Regional conditions restored before takeover for testing.",
  );
  return null;
}
