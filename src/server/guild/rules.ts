import {
  assignmentBenefits,
  assignmentFatigue,
  assignmentRankXp,
  assignmentTrust,
  assignmentMoodGain,
  underRankAssignments,
  balanceOpenRequest,
  isRoutineRequest,
  DAILY_ROUTINE_TRUST_CAP,
  DAILY_ASSIGNMENT_TRUST_CAP,
} from "@/Data/questBalance";
import {
  recoverMood,
  awaitingCare,
  MILESTONE_MOOD,
  STANDBY_MOOD_RECOVERY,
  REST_MOOD_RECOVERY,
  NEGLECT_MOOD_LOSS,
  UNMET_NEEDS_MOOD_LOSS,
  missionMoodLoss,
} from "@/Data/memberCondition";
import { governmentLocked } from "@/Data/government";
import {
  advanceRegionalDistress,
  assessGovernmentCollapse,
  advanceGovernmentDay,
} from "./government";
import { refreshLocalRequests } from "@/Data/localRequests";
import { formatMoney } from "@/Data/currency";
import { recommendationAvailable } from "./academyGraduation";
import type { DungeonPlan } from "@/Types/dungeon";
import { enterDungeon, advanceDungeonDay } from "./dungeon";
import { advanceForestWorld } from "./forests";
import { institutionQuote } from "@/Data/institutions";
import {
  purchaseIronrootStock,
  settleInstitutionRequest,
} from "./institutions";
import { missionTiming } from "@/Data/missionTiming";
import { missionMembers, missionLoadoutError } from "@/Data/tactics";
import type { MissionOptions } from "@/Types/mission";
import { missionSkillRequirement } from "@/Data/mission";
import { finishSkillStudy } from "@/Data/skillTraining";
import { trainingPreview } from "@/Data/education";
import {
  addCertification,
  addLevelExperience,
  certificationReward,
  examReadiness,
  rankProgress,
  requiredLeaderRank,
  teamCertified,
} from "@/Data/memberProgression";
import { equipmentOwner } from "@/Data/equipment";
import {
  allocateLoot,
  buyMemberEquipment,
  equipMemberItem,
  settleMemberRewards,
} from "./memberEquipment";
import { starterEquipment } from "./memberSystems";
import type { TrainingSelection } from "@/Types/guild";
import { missionPlan } from "@/Data/mission";
import type { MissionStance } from "@/Types/mission";
import { advanceEpidemicWorld } from "./epidemic";
import { canDeploy, dailyUpkeep, teamReadiness } from "@/Data/guildPrototype";
import type {
  Adventurer,
  GuildReport,
  GuildState,
  GuildNotice,
} from "@/Types/guild";
import { createGuildStart } from "./seed";
import { advanceMonsterWorld, resolveEventObjectives } from "./monsterAttack";
import { calendarAt } from "@/Data/calendar";
import { requestTravel } from "@/Data/travel";
import { advanceCommunity } from "./community";
import { advanceWesternArc } from "./westernArc";
import { advanceStory } from "./story";
import { advanceNarrative } from "./narratives";
import { handleWorldDay } from "./world";
import { locationById, regionalScores } from "@/Data/world";
import type { StoryId } from "@/Types/guild";

type RulesState = GuildState & { notice: GuildNotice | null };
import { trainingAttributeCap } from "@/Data/memberBalance";
const clamp = (value: number) => Math.max(0, Math.min(100, value));

export function guildRules(
  get: () => RulesState,
  set: (update: Partial<RulesState>) => void,
) {
  const fail = (text: string) => {
    set({ notice: { text, tone: "error" } });
    return false;
  };
  const success = (text: string) => set({ notice: { text, tone: "success" } });
  const storyAction = (id: string, play: boolean) => {
    if (id !== "main" && id !== "rowan" && id !== "cael")
      return fail("Story not found.");
    if (get().eventSystem && id !== "cael")
      return fail(
        "Demo stories are disabled while the monster attack event is being tested.",
      );
    const next = advanceNarrative(get(), id as StoryId, play);
    if (!next)
      return fail("This chapter was already read or is not yet available.");
    set(next);
    success(
      play
        ? "Story started. The first chapter is open."
        : "Next chapter opened.",
    );
    return true;
  };
  const rules = {
    enterDungeon: (
      floor: number,
      ids: string[],
      stance: MissionStance = "safe",
      options?: MissionOptions,
      plan?: DungeonPlan,
    ) => {
      const state = structuredClone(get());
      const error = enterDungeon(state, floor, ids, stance, options, plan);
      if (error) return fail(error);
      set(state);
      success(`The team departs for Silverdeep floor ${floor}.`);
      return true;
    },
    dispatch: (
      requestId: string,
      ids: string[],
      stance: MissionStance = "safe",
      options?: MissionOptions,
    ) => {
      if (!["safe", "balanced", "determined"].includes(stance))
        return fail("Invalid mission stance.");
      const state = get();
      const source = state.requests.find((entry) => entry.id === requestId);
      const request =
        source && state.simulationMode === "foundation"
          ? balanceOpenRequest(source)
          : source;
      const memberIds = [...new Set(ids)];
      const members = state.members.filter((member) =>
        memberIds.includes(member.id),
      );
      if (request?.kind === "story")
        return fail("Open the story using Play and Next Chapter.");
      if (
        request?.locationId &&
        state.world.discovered[request.locationId] === undefined
      )
        return fail("The route to this location is not open.");
      if (
        !request ||
        request.status !== "open" ||
        (request.deadline !== undefined && request.deadline < state.day)
      )
        return fail("This request is no longer available.");
      if (
        members.length !== memberIds.length ||
        members.length < request.partySize ||
        members.length > 4
      )
        return fail(
          `Choose ${request.partySize}–4 members for this expedition.`,
        );
      if (members.some((member) => !canDeploy(member)))
        return fail(
          "Members need at least 70 health, 20 stamina, and no untreated injury before departure.",
        );
      if (
        state.simulationMode === "foundation" &&
        !requestTravel(request, Object.keys(state.world.discovered))
      )
        return fail("The route to the assignment location is unavailable.");
      if (!teamCertified(members, request))
        return fail(
          `This request needs a team leader of at least rank ${["", "I", "II", "III", "IV", "V"][requiredLeaderRank(request)]}. Lower-ranked members may accompany the leader.`,
        );
      const selectionError = missionLoadoutError(members, options);
      if (selectionError) return fail(selectionError);
      const missingSkill = missionSkillRequirement(
        missionMembers(members, options),
        request,
      );
      if (missingSkill) return fail(missingSkill);
      if (state.gold < request.cost)
        return fail("Insufficient guild funds for preparation.");
      const timing = missionTiming(
        members,
        request,
        state.equipment,
        stance,
        options,
        Object.keys(state.world.discovered),
      );
      if (state.simulationMode !== "foundation")
        timing.durationDays = request.duration;
      const travel = state.eventSystem
        ? requestTravel(request, Object.keys(state.world.discovered))
        : null;
      set({
        gold: state.gold - request.cost,
        requests: state.requests.map((entry) =>
          entry.id === requestId ? { ...request!, status: "active" } : entry,
        ),
        expeditions: [
          ...state.expeditions,
          {
            id: `exp-${requestId}-${state.day}`,
            requestId,
            memberIds,
            departedDay: state.day,
            returnDay: state.day + timing.durationDays,
            readiness: teamReadiness(members, request, state.equipment),
            ...(state.simulationMode === "foundation"
              ? {
                  mission: missionPlan(timing.assessment),
                }
              : {}),
            ...((request.eventAction ||
              request.epidemicAction ||
              state.simulationMode === "foundation") &&
            travel
              ? {
                  objectiveDay: state.day + timing.oneWayDays + timing.workDays,
                }
              : {}),
            status: "active",
          },
        ],
        members: state.members.map((member) =>
          memberIds.includes(member.id)
            ? {
                ...member,
                status: "expedition",
                activity: request.title,
                availableDay: state.day + timing.durationDays,
                idleDays: 0,
              }
            : member,
        ),
      });
      success(
        `The team departs for ${request.location}. Estimated return: day ${state.day + timing.durationDays}.`,
      );
      return true;
    },
    recruit: (applicantId: string) => {
      const state = get();
      const applicant = state.applicants.find(
        (entry) => entry.id === applicantId,
      );
      if (!applicant || !recommendationAvailable(state, applicant))
        return fail("This applicant is no longer available.");
      if (state.members.some((member) => member.id === applicant.member.id))
        return fail("This member has already been recruited.");
      if (
        state.members.filter((entry) => entry.status !== "dead").length >=
        state.capacity
      )
        return fail("The guild is full. Expand its facilities first.");
      if (state.gold < applicant.fee)
        return fail("Insufficient guild funds for recruitment.");
      set({
        gold: state.gold - applicant.fee,
        members: [
          ...state.members,
          {
            ...applicant.member,
            gold: applicant.member.gold ?? 120,
            rankXp: rankProgress(applicant.member),
            levelXp: applicant.member.levelXp ?? 0,
            trainingRankXp: applicant.member.trainingRankXp ?? 0,
          },
        ],
        equipment: [...state.equipment, starterEquipment(applicant.member)],
        applicants: state.applicants.filter(
          (entry) => entry.id !== applicantId,
        ),
      });
      success(
        `${applicant.member.name} has joined. Daily upkeep increases by 18 silver.`,
      );
      return true;
    },
    schedule: (
      memberId: string,
      institutionId: string,
      selection?: TrainingSelection,
    ) => {
      const state = get();
      const member = state.members.find((entry) => entry.id === memberId);
      const institution = state.institutions.find(
        (entry) => entry.id === institutionId,
      );
      if (!member || !institution || institution.type === "forge")
        return fail("Service not found.");
      if (!["ready", "rest"].includes(member.status))
        return fail("This member is occupied with another activity.");
      if (
        institution.type === "academy" &&
        (member.health < 70 || !!member.injury)
      )
        return fail(
          "Restore this member’s health before enrolling in education.",
        );
      if (institution.type === "healing" && selection)
        return fail("Training programs are only available at an academy.");
      const training =
        institution.type === "academy" && selection
          ? trainingPreview(member, selection, institution, state.day)
          : null;
      if (institution.type === "academy" && !training)
        return fail(
          "Choose a program and 1–3 attributes below the training limit.",
        );
      const quote = institutionQuote(institution);
      const price = training?.cost ?? quote.cost;
      const endDay = training?.endDay ?? state.day + quote.days;
      const status = institution.type === "academy" ? "academy" : "treatment";
      if (
        state.members.filter((entry) => entry.status === status).length >=
        institution.capacity
      )
        return fail("This service is at capacity.");
      if (state.gold < price)
        return fail("Insufficient funds for this service.");
      set({
        gold: state.gold - price,
        members: state.members.map((entry) =>
          entry.id === memberId
            ? {
                ...entry,
                status,
                activity: `${training ? training.attributes.join(" & ") : "Recovery"} · ${institution.name}`,
                availableDay: endDay,
                training: training ?? undefined,
                idleDays: 0,
              }
            : entry,
        ),
      });
      success(
        `${member.name} is scheduled at ${institution.name} until day ${endDay}.`,
      );
      return true;
    },
    rest: (memberId: string) => {
      const state = get();
      const member = state.members.find((entry) => entry.id === memberId);
      if (!member || !["ready", "rest"].includes(member.status)) {
        fail("This member is occupied with another activity.");
        return;
      }
      set({
        members: state.members.map((entry) =>
          entry.id === memberId
            ? {
                ...entry,
                status: "rest",
                activity: "Scheduled rest at the guild",
                availableDay: state.day + 1,
                idleDays: 0,
              }
            : entry,
        ),
      });
      success(`${member.name} is scheduled for one day of rest.`);
    },
    examine: (memberId: string) => {
      const state = get();
      const member = state.members.find((entry) => entry.id === memberId);
      if (!member || !examReadiness(member).eligible)
        return fail(
          "The exam requires 100 certification progress, at least 70 field experience, sufficient professional ability, and readiness for assignment.",
        );
      if (state.gold < 180)
        return fail("The certification exam costs 180 silver.");
      set({
        gold: state.gold - 180,
        members: state.members.map((entry) =>
          entry.id === memberId
            ? {
                ...entry,
                rank: entry.rank + 1,
                underRankAssignments: 0,
                xp: 0,
                rankXp: 0,
                trainingRankXp: 0,
              }
            : entry,
        ),
      });
      success(`${member.name} passed the certification exam. Rank increased!`);
      return true;
    },
    buyEquipment: (equipmentId: string, memberId: string) => {
      const state = structuredClone(get());
      const error = buyMemberEquipment(state, equipmentId, memberId);
      if (error) return fail(error);
      set(state);
      success("Purchase complete. The equipment now belongs to the member.");
      return true;
    },
    claimLoot: (lootId: string, equipmentId: string, memberId: string) => {
      const state = structuredClone(get());
      const error = allocateLoot(state, lootId, equipmentId, memberId);
      if (error) return fail(error);
      set(state);
      success("The reward entered the member’s personal inventory.");
      return true;
    },
    equip: (equipmentId: string, memberId?: string) => {
      const state = structuredClone(get());
      const error = equipMemberItem(state, equipmentId, memberId);
      if (error) return fail(error);
      set(state);
      success(
        memberId
          ? "Equipment worn."
          : "Equipment stored in personal inventory.",
      );
      return true;
    },
    partner: (_institutionId: string) => {
      void _institutionId;
      return fail("Build relationships by completing institution requests.");
    },
    purchaseStock: (templateId: string, quantity: number) => {
      const state = structuredClone(get());
      const error = purchaseIronrootStock(state, templateId, quantity);
      if (error) return fail(error);
      set(state);
      success("Ironroot stock purchased and delivered to the guild warehouse.");
      return true;
    },
    repair: () => {
      const state = get();
      if (
        !state.equipment.some(
          (entry) =>
            !equipmentOwner(entry) &&
            !entry.lootId &&
            !entry.lost &&
            entry.condition < 100,
        )
      )
        return fail("Warehouse equipment is already in good condition.");
      const forge = state.institutions.find(
        (entry) => entry.id === "ironroot" && entry.type === "forge",
      );
      if (!forge) return fail("Ironroot Forge is unavailable.");
      const quote = institutionQuote(forge);
      if (state.gold < quote.cost)
        return fail(
          `Insufficient funds for maintenance costing ${formatMoney(quote.cost)}.`,
        );
      set({
        gold: state.gold - quote.cost,
        equipment: state.equipment.map((entry) =>
          !equipmentOwner(entry) && !entry.lootId && !entry.lost
            ? { ...entry, condition: 100 }
            : entry,
        ),
      });
      success("Ironroot maintained the available warehouse equipment.");
      return true;
    },
    rename: (name: string) => {
      const clean = name.trim().slice(0, 30);
      if (clean) {
        set({ guildName: clean });
        success("Guild name updated.");
      }
    },
    expand: () => {
      const state = get();
      if (state.capacity >= 12)
        return fail("These facilities have reached their maximum capacity.");
      if (state.gold < 600) return fail("Facility expansion costs 600 silver.");
      set({ gold: state.gold - 600, capacity: state.capacity + 2 });
      success("Lodging capacity increased by two places.");
      return true;
    },
    readReports: () =>
      set({
        reports: get().reports.map((report) => ({
          ...report,
          unread: false,
        })),
      }),
    startChapter: (id: string) => {
      void id;
      return storyAction("main", true);
    },
    playStory: (id: string) => storyAction(id, true),
    nextStory: (id: string) => storyAction(id, false),
    coverLocation: (id: string) => {
      const state = get();
      const place = locationById(id);
      if (
        !place?.weights ||
        state.world.discovered[id] === undefined ||
        state.world.serviceAreas.includes(id)
      )
        return fail(
          "This region cannot yet be added to the guild’s service area.",
        );
      set({
        world: {
          ...state.world,
          serviceAreas: [...state.world.serviceAreas, id],
        },
        reports: [
          {
            id: `coverage-${id}`,
            day: state.day,
            title: `Guild coverage expands to ${place.name}`,
            body: "This settlement is now included in community welfare summaries and guild assistance coverage.",
            type: "guild",
            unread: true,
            locationIds: [id],
          },
          ...state.reports,
        ],
      });
      success(`${place.name} is now covered by the guild.`);
      return true;
    },
    nextDay: () => {
      let state = get();
      if (state.government?.phase === "closed")
        return fail(
          "This guild has been dissolved. Start a new game to continue.",
        );
      if (governmentLocked(state.government)) {
        set({ ...advanceGovernmentDay(state), notice: null });
        return true;
      }
      const day = state.day + 1;
      const openingGold = state.gold;
      const dungeonDay = advanceDungeonDay(state, day);
      const dungeonIncome = dungeonDay.gold - openingGold;
      const dungeonReturned = new Set(
        dungeonDay
          .dungeon!.runs.filter(
            (run) => run.settledDay === day && run.outcome !== "fallen",
          )
          .flatMap((run) => run.memberIds),
      );
      state = { ...dungeonDay, gold: openingGold, notice: state.notice };
      if (state.eventSystem)
        state = { ...resolveEventObjectives(state, day), notice: null };
      const foundation = state.simulationMode === "foundation";
      const cost = dailyUpkeep(state);
      const additions: GuildReport[] = [];
      let income = dungeonIncome;
      let trust = state.publicTrust;
      let routineTrust = 0,
        assignmentTrustGain = 0;
      let threat = foundation
        ? state.regionalThreat
        : Math.min(100, state.regionalThreat + (day % 2 === 0 ? 3 : 0));
      const moodRecovery = new Map<string, number>();
      let members: Adventurer[] = state.members.map((member) => {
        if (member.status === "dead") return member;
        if (dungeonReturned.has(member.id)) return member;
        if (
          member.status === "academy" &&
          (member.availableDay ?? Infinity) <= day
        ) {
          if (member.skillStudy) {
            const completed = finishSkillStudy(member, member.skillStudy);
            additions.push({
              id: `skill-study-${member.id}-${day}`,
              day,
              title: `${member.name} completed skill study`,
              body: completed.skill
                ? `Learned ${completed.skill.name}. Select it in the member's skill loadout before the next assignment.`
                : "No new skill was available.",
              type: "academy",
              memberIds: [member.id],
              unread: true,
            });
            return {
              ...completed.member,
              skillStudy: undefined,
              status: "ready",
              availableDay: undefined,
              activity: "Returned from skill study",
              mood: recoverMood(member.mood, 3, MILESTONE_MOOD),
              idleDays: 0,
            };
          }
          const training = member.training;
          const gains = training?.gains ?? {};
          const attributes = { ...member.attributes };
          for (const [key, gain] of Object.entries(gains))
            attributes[key as keyof typeof attributes] = Math.max(
              attributes[key as keyof typeof attributes],
              Math.min(
                trainingAttributeCap(member),
                attributes[key as keyof typeof attributes] + gain,
              ),
            );
          const trained = addCertification(member, training?.rankXp ?? 0, true);
          additions.push({
            id: `academy-${member.id}-${day}`,
            day,
            title: `${member.name} completed training`,
            body: `${
              Object.entries(gains)
                .map(([key, gain]) => `${key} +${gain}`)
                .join(", ") || "Previous program completed"
            }. Certification progress +${rankProgress(trained) - rankProgress(member)}.`,
            type: "academy",
            memberIds: [member.id],
            unread: true,
          });
          return {
            ...trained,
            attributes,
            training: undefined,
            status: "ready",
            activity: "Returned from the academy",
            availableDay: undefined,
            mood: recoverMood(member.mood, 3, MILESTONE_MOOD),
            idleDays: 0,
          };
        }
        if (
          member.status === "treatment" &&
          (member.availableDay ?? Infinity) <= day
        ) {
          additions.push({
            id: `health-${member.id}-${day}`,
            day,
            title: `${member.name} recovered and returned to the guild`,
            body: "Whitehaven completed treatment. Health is restored and the member can resume activities.",
            type: "health",
            memberIds: [member.id],
            unread: true,
          });
          return {
            ...member,
            status: "ready",
            activity: "Treatment completed",
            availableDay: undefined,
            health: 100,
            fatigue: Math.max(0, member.fatigue - 40),
            mood: recoverMood(member.mood, 3, MILESTONE_MOOD),
            injury: undefined,
            idleDays: 0,
          };
        }
        if (member.status === "rest" && !awaitingCare(member)) {
          moodRecovery.set(member.id, REST_MOOD_RECOVERY);
          return {
            ...member,
            status: "ready",
            activity: "Finished resting",
            availableDay: undefined,
            fatigue: Math.max(0, member.fatigue - 40),
            mood: member.mood,
            idleDays: 0,
          };
        }
        if (awaitingCare(member))
          return {
            ...member,
            mood: clamp(member.mood - NEGLECT_MOOD_LOSS),
            trust: clamp(member.trust - 1),
            idleDays: member.idleDays + 1,
          };
        if (member.status === "ready") {
          moodRecovery.set(member.id, STANDBY_MOOD_RECOVERY);
          return {
            ...member,
            fatigue: Math.max(0, member.fatigue - 12),
            idleDays: member.idleDays + 1,
            activity: "On standby at the guild",
            mood: member.mood,
          };
        }
        return member;
      });
      const equipment = structuredClone(state.equipment);
      const loot = structuredClone(state.loot ?? []);
      const institutions = structuredClone(state.institutions);
      const institutionRelations = structuredClone(state.institutionRelations);
      const completedRequests = new Set<string>();
      const returnedRequests = new Set<string>();
      const expeditions = state.expeditions.map((expedition) => {
        if (expedition.status !== "active" || expedition.returnDay > day)
          return expedition;
        const request = state.requests.find(
          (entry) => entry.id === expedition.requestId,
        )!;
        returnedRequests.add(request.id);
        const cancelled = expedition.outcome === "cancelled";
        const good = expedition.outcome
          ? expedition.outcome === "success"
          : expedition.readiness >= request.recommended;
        const reward = cancelled
          ? 0
          : good
            ? request.reward
            : request.eventAction || expedition.mission
              ? 0
              : Math.floor(request.reward * 0.4);
        const settlement = settleMemberRewards(
          { ...state, members, equipment, loot },
          expedition,
          request,
          reward,
          good,
        );
        const relationReport = settleInstitutionRequest(
          { ...state, institutions, institutionRelations },
          expedition,
          request,
          cancelled ? "cancelled" : good ? "success" : "failure",
          day,
        );
        if (relationReport) additions.push(relationReport);
        income += settlement.guildIncome;
        if (request.balanceVersion === 1) {
          if (!cancelled && good) {
            if (isRoutineRequest(request)) {
              if (Object.values(regionalScores(state)).every((n) => n > 25))
                routineTrust += assignmentBenefits(request).publicTrust;
            } else
              assignmentTrustGain += assignmentBenefits(request).publicTrust;
          } else if (!cancelled)
            trust = clamp(trust - (isRoutineRequest(request) ? 1 : 3));
        } else trust = clamp(trust + (cancelled ? 0 : good ? 2 : -3));
        if (good) {
          threat = Math.max(0, threat - request.threatReduction);
          completedRequests.add(request.id);
        }
        members = members.map((member) =>
          member.status === "dead"
            ? member
            : expedition.memberIds.includes(member.id)
              ? {
                  ...addLevelExperience(
                    addCertification(
                      member,
                      good
                        ? request.balanceVersion === 1
                          ? assignmentRankXp(member, request)
                          : certificationReward(member, request)
                        : 0,
                    ),
                    cancelled
                      ? 0
                      : good
                        ? request.balanceVersion === 1
                          ? assignmentBenefits(request).levelXp
                          : 35 + Math.min(3, requiredLeaderRank(request)) * 5
                        : request.balanceVersion === 1
                          ? 2
                          : 10,
                  ),
                  status: member.injury ? "rest" : "ready",
                  activity: member.injury
                    ? "Returned · treatment needed"
                    : "Returned from expedition",
                  availableDay: undefined,
                  fatigue: clamp(
                    member.fatigue +
                      (request.balanceVersion === 1
                        ? assignmentFatigue(
                            request,
                            expedition.returnDay - expedition.departedDay,
                            expedition.mission?.workDays,
                          )
                        : 24),
                  ),
                  mood: clamp(
                    member.mood +
                      (cancelled
                        ? 0
                        : good
                          ? assignmentMoodGain(member, request)
                          : assignmentBenefits(request).moodFailure) -
                      (!expedition.mission && !cancelled
                        ? missionMoodLoss(0, false, false, member.fatigue)
                        : 0),
                  ),
                  trust: clamp(
                    member.trust +
                      (!cancelled ? assignmentTrust(member, request, good) : 0),
                  ),
                  underRankAssignments: cancelled
                    ? member.underRankAssignments
                    : underRankAssignments(member, request),
                  idleDays: 0,
                  health:
                    expedition.mission || good || cancelled
                      ? member.health
                      : Math.max(40, member.health - 20),
                }
              : member,
        );
        const survivorNames = expedition.memberIds
          .filter((id) =>
            state.members.some(
              (entry) => entry.id === id && entry.status !== "dead",
            ),
          )
          .map(
            (id) =>
              state.members
                .find((entry) => entry.id === id)!
                .name.split(" ")[0],
          )
          .join(", ");
        const fallenNames = (expedition.casualtyIds ?? [])
          .map((id) => state.members.find((entry) => entry.id === id)!.name)
          .join(", ");
        additions.push({
          id: `report-${expedition.id}`,
          day,
          title: cancelled
            ? `${request.title} — closed`
            : good
              ? `${request.title} — completed`
              : `${request.title} — objective incomplete`,
          body: `${survivorNames ? `${survivorNames} returned to the guild.` : "No team members returned."} ${fallenNames ? `${fallenNames} fell during the assignment. ` : ""}${cancelled ? "Assignment closed. The team returned without assignment rewards." : good ? `Objective completed. Members gained experience and public trust improved. Rewards: ${formatMoney(settlement.guildIncome)} to guild funds, ${formatMoney(settlement.personalIncome)} shared among members.` : `${expedition.resolutionReason ?? "The objective was not fully completed."} The request has reopened.`}`,
          type: "expedition",
          gold: settlement.guildIncome,
          memberIds: expedition.memberIds,
          unread: true,
        });
        return { ...expedition, status: "completed" as const };
      });
      trust = clamp(
        trust +
          Math.min(
            DAILY_ASSIGNMENT_TRUST_CAP,
            assignmentTrustGain +
              Math.min(DAILY_ROUTINE_TRUST_CAP, routineTrust),
          ),
      );
      const story = advanceStory(state, day, completedRequests);
      const treatmentId =
        state.westernArc.outbreakDay === 19
          ? "west-outbreak"
          : "west-river-outbreak";
      const treatmentCompleted =
        completedRequests.has(treatmentId) ||
        state.requests.some(
          (request) =>
            request.id === treatmentId && request.status === "completed",
        );
      const arc = foundation
        ? {
            arc: state.westernArc,
            reports: [],
            requests: [],
            fieldsSecured: false,
          }
        : advanceWesternArc(
            state.westernArc,
            day,
            completedRequests,
            treatmentCompleted,
          );
      const community = foundation
        ? { community: state.community, reports: [], requests: [] }
        : advanceCommunity(
            state,
            day,
            completedRequests,
            arc.fieldsSecured,
            story.grainLoss,
          );
      additions.push(...story.reports, ...arc.reports, ...community.reports);
      const requests = state.requests.map((request) =>
        completedRequests.has(request.id)
          ? { ...request, status: "completed" as const }
          : request.status === "expired"
            ? request
            : request.status === "active" && returnedRequests.has(request.id)
              ? {
                  ...request,
                  status: (request.deadline !== undefined &&
                  request.deadline < day
                    ? "expired"
                    : "open") as "expired" | "open",
                }
              : request.deadline &&
                  request.deadline < day &&
                  request.status === "open"
                ? { ...request, status: "expired" as const }
                : request,
      );
      requests.push(...community.requests, ...arc.requests);
      const worldDay = state.eventSystem
        ? { world: state.world, reports: [], requests: [] }
        : handleWorldDay(
            {
              ...state,
              community: community.community,
              westernArc: arc.arc,
              requests,
            },
            day,
            completedRequests,
            requests,
          );
      additions.push(...worldDay.reports);
      requests.push(...worldDay.requests);
      if (
        completedRequests.has("story-1") &&
        !requests.some((request) => request.id === "story-2")
      )
        requests.push({
          ...state.requests.find((request) => request.id === "story-1")!,
          id: "story-2",
          title: "Traces Behind the Seal",
          description:
            "Evidence from Northwatch points to a network serving the Demon King. The council requests further investigation.",
          briefing:
            "A new royal letter confirms that Northwatch’s symbol belongs to an ancient seal. Send a team to investigate its origin in Eldergrove Archives. Any members may participate; the main story has no deadline.",
          location: "Eldergrove Archives",
          reward: 980,
          duration: 4,
          cost: 150,
          recommended: 70,
          postedDay: day,
          status: "open",
        });
      if (
        !foundation &&
        day % 2 === 1 &&
        requests.filter(
          (request) => request.status === "open" && request.kind !== "story",
        ).length < 5
      )
        requests.push({
          id: `patrol-${day}`,
          title: `Border Patrol · Day ${day}`,
          kind: "hunt",
          rank: "I",
          location: "Willowmere Border",
          issuer: "Border Guards",
          description:
            "Help the guards keep village routes safe during monster season.",
          briefing:
            "Guards need patrol assistance. Inspect routes and report monster tracks. This field assignment suits members building experience.",
          reward: 220,
          duration: 1,
          cost: 30,
          recommended: 40,
          partySize: 1,
          traits: ["Observation"],
          postedDay: day,
          status: "open",
          threatReduction: 5,
        });
      if (foundation)
        requests.push(
          ...refreshLocalRequests(requests, day).slice(requests.length),
        );
      if (threat >= 75 && state.regionalThreat < 75)
        additions.push({
          id: `world-${day}`,
          day,
          title: "Ore supplies disrupted",
          body: "Monster pressure near Emberfall increased. Ironroot reports delivery disruptions. Securing the route can restore shipments.",
          type: "world",
          unread: true,
        });
      if (
        members.some((member) => awaitingCare(member) && member.idleDays >= 4)
      )
        trust = clamp(trust - 1);
      const balance = state.gold + income - cost;
      if (balance < 0) {
        trust = clamp(trust - 4);
        members = members.map((member) => ({
          ...member,
          mood:
            member.status === "dead"
              ? member.mood
              : clamp(member.mood - UNMET_NEEDS_MOOD_LOSS),
          trust:
            member.status === "dead" ? member.trust : clamp(member.trust - 1),
        }));
      } else {
        members = members.map((member) =>
          moodRecovery.has(member.id)
            ? {
                ...member,
                mood: recoverMood(member.mood, moodRecovery.get(member.id)!),
              }
            : member,
        );
      }
      const beforeDate = calendarAt(state.day);
      const nextDate = calendarAt(day);
      if (beforeDate.season.id !== nextDate.season.id)
        additions.push({
          id: `season-${day}`,
          day,
          title: `${nextDate.season.name} arrived`,
          body: `Day 1 ${nextDate.season.name}, Year ${nextDate.year}. ${nextDate.season.description}`,
          type: "world",
          unread: true,
        });
      additions.push({
        id: `ledger-${day}`,
        day,
        title: `Daily ledger · Day ${day}`,
        body: `Upkeep for ${members.filter((entry) => entry.status !== "dead").length} members: ${formatMoney(cost)}. Assignment income: ${formatMoney(income)}. ${balance < 0 ? "Insufficient funds. The guild needs new income." : "All basic member needs are covered."}`,
        type: "guild",
        gold: income - cost,
        unread: true,
      });
      const next: GuildState = {
        ...state,
        day,
        gold: Math.max(0, balance),
        members,
        institutions,
        institutionRelations,
        equipment,
        loot,
        expeditions,
        requests,
        publicTrust: trust,
        regionalThreat: threat,
        community: community.community,
        world: worldDay.world,
        westernArc: arc.arc,
        reports: [...additions, ...state.reports],
        lastSummaryDay: day,
      };
      const advanced = state.eventSystem
        ? advanceMonsterWorld(
            advanceForestWorld(advanceEpidemicWorld(next, completedRequests)),
            completedRequests,
          )
        : next;
      if (state.eventSystem) {
        advanceRegionalDistress(advanced);
        const troubled = Object.values(regionalScores(advanced)).filter(
          (n) => n <= 25,
        ).length;
        if (troubled)
          advanced.publicTrust = clamp(
            advanced.publicTrust - Math.min(4, Math.ceil(troubled / 2)),
          );
        assessGovernmentCollapse(advanced);
      }
      set({ ...advanced, notice: null });
    },
    reset: () =>
      set({
        ...createGuildStart(get().starterSeed ?? get().eventSystem?.seed ?? 0),
        eventSystem: undefined,
        epidemics: undefined,
        institutionRelations: undefined,
        academyGraduation: undefined,
        dungeon: undefined,
        forests: undefined,
        government: undefined,
        notice: {
          text: "Guild progress reset to Spring 1, Year 1.",
          tone: "success",
        },
      }),
  };
  return Object.fromEntries(
    Object.entries(rules).map(([name, action]) => [
      name,
      (...args: never[]) => {
        if (
          !["nextDay", "reset", "readReports"].includes(name) &&
          !(
            (name === "playStory" || name === "nextStory") &&
            args[0] === "cael"
          ) &&
          governmentLocked(get().government)
        )
          return fail(
            "Guild operations are suspended during government takeover.",
          );
        return (action as (...values: never[]) => unknown)(...args);
      },
    ]),
  ) as typeof rules;
}
