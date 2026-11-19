import { recommendationAvailable } from "./academyGraduation";
import { enterDungeon, advanceDungeonDay } from "./dungeon";
import { advanceForestWorld } from "./forests";
import { institutionQuote } from "@/Data/institutions";
import {
  purchaseIronrootStock,
  settleInstitutionRequest,
} from "./institutions";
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
import { assessMission, missionPlan } from "@/Data/mission";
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
import { locationById } from "@/Data/world";
import type { StoryId } from "@/Types/guild";

type RulesState = GuildState & { notice: GuildNotice | null };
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
    if (id !== "main" && id !== "rowan") return fail("Cerita tidak ditemukan.");
    if (get().eventSystem)
      return fail(
        "Cerita demo dinonaktifkan selama pengujian satu event serangan monster.",
      );
    const next = advanceNarrative(get(), id as StoryId, play);
    if (!next) return fail("Chapter ini sudah dibaca atau belum tersedia.");
    set(next);
    success(
      play
        ? "Cerita dimulai. Chapter pertama telah dibuka."
        : "Chapter berikutnya dibuka. Kondisi dunia diperbarui.",
    );
    return true;
  };
  return {
    enterDungeon: (
      floor: number,
      ids: string[],
      stance: MissionStance = "safe",
    ) => {
      const state = structuredClone(get());
      const error = enterDungeon(state, floor, ids, stance);
      if (error) return fail(error);
      set(state);
      success(`Tim berangkat menuju Silverdeep lantai ${floor}.`);
      return true;
    },
    dispatch: (
      requestId: string,
      ids: string[],
      stance: MissionStance = "safe",
    ) => {
      if (!["safe", "balanced", "determined"].includes(stance))
        return fail("Sikap penugasan tidak valid.");
      const state = get();
      const request = state.requests.find((entry) => entry.id === requestId);
      const memberIds = [...new Set(ids)];
      const members = state.members.filter((member) =>
        memberIds.includes(member.id),
      );
      if (request?.kind === "story")
        return fail("Buka cerita melalui Play dan Lanjut Chapter.");
      if (
        request?.locationId &&
        state.world.discovered[request.locationId] === undefined
      )
        return fail("Jalur menuju lokasi ini belum terbuka.");
      if (
        !request ||
        request.status !== "open" ||
        (request.deadline !== undefined && request.deadline < state.day)
      )
        return fail("Permintaan ini sudah tidak tersedia.");
      if (
        members.length !== memberIds.length ||
        members.length < request.partySize ||
        members.length > 4
      )
        return fail(
          `Pilih ${request.partySize}–4 anggota untuk ekspedisi ini.`,
        );
      if (members.some((member) => !canDeploy(member)))
        return fail("Sebagian anggota sedang tidak tersedia.");
      if (
        state.simulationMode === "foundation" &&
        !requestTravel(request, Object.keys(state.world.discovered))
      )
        return fail("Rute menuju lokasi penugasan belum tersedia.");
      if (!teamCertified(members, request))
        return fail(
          `Permintaan ini membutuhkan pemimpin tim minimal rank ${["", "I", "II", "III", "IV", "V"][requiredLeaderRank(request)]}. Anggota rank lebih rendah boleh mendampingi.`,
        );
      if (state.gold < request.cost)
        return fail("Dana guild belum mencukupi biaya persiapan.");
      const travel = state.eventSystem
        ? requestTravel(request, Object.keys(state.world.discovered))
        : null;
      set({
        gold: state.gold - request.cost,
        requests: state.requests.map((entry) =>
          entry.id === requestId ? { ...entry, status: "active" } : entry,
        ),
        expeditions: [
          ...state.expeditions,
          {
            id: `exp-${requestId}-${state.day}`,
            requestId,
            memberIds,
            departedDay: state.day,
            returnDay: state.day + request.duration,
            readiness: teamReadiness(members, request, state.equipment),
            ...(state.simulationMode === "foundation"
              ? {
                  mission: missionPlan(
                    assessMission(members, request, state.equipment, stance),
                  ),
                }
              : {}),
            ...((request.eventAction ||
              request.epidemicAction ||
              state.simulationMode === "foundation") &&
            travel
              ? {
                  objectiveDay: state.day + travel.oneWayDays + travel.workDays,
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
                availableDay: state.day + request.duration,
                idleDays: 0,
              }
            : member,
        ),
      });
      success(
        `Tim berangkat ke ${request.location}. Perkiraan kembali: hari ${state.day + request.duration}.`,
      );
      return true;
    },
    recruit: (applicantId: string) => {
      const state = get();
      const applicant = state.applicants.find(
        (entry) => entry.id === applicantId,
      );
      if (!applicant || !recommendationAvailable(state, applicant))
        return fail("Pelamar sudah tidak tersedia.");
      if (state.members.some((member) => member.id === applicant.member.id))
        return fail("Anggota ini sudah direkrut.");
      if (
        state.members.filter((entry) => entry.status !== "dead").length >=
        state.capacity
      )
        return fail(
          "Kapasitas guild penuh. Perluas fasilitas terlebih dahulu.",
        );
      if (state.gold < applicant.fee)
        return fail("Dana guild belum mencukupi biaya penerimaan.");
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
        `${applicant.member.name} resmi bergabung. Biaya kebutuhan harian bertambah 18 G.`,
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
        return fail("Layanan tidak ditemukan.");
      if (!["ready", "rest"].includes(member.status))
        return fail("Anggota masih menjalankan kegiatan lain.");
      if (
        institution.type === "academy" &&
        (member.health < 70 || !!member.injury)
      )
        return fail("Pulihkan kesehatan anggota sebelum mengikuti pendidikan.");
      if (institution.type === "healing" && selection)
        return fail("Program latihan hanya tersedia di akademi.");
      const training =
        institution.type === "academy" && selection
          ? trainingPreview(member, selection, institution, state.day)
          : null;
      if (institution.type === "academy" && !training)
        return fail(
          "Pilih program dan 1–3 atribut yang belum mencapai batas latihan.",
        );
      const quote = institutionQuote(institution);
      const price = training?.cost ?? quote.cost;
      const endDay = training?.endDay ?? state.day + quote.days;
      const status = institution.type === "academy" ? "academy" : "treatment";
      if (
        state.members.filter((entry) => entry.status === status).length >=
        institution.capacity
      )
        return fail("Kapasitas layanan sedang penuh.");
      if (state.gold < price)
        return fail("Dana belum mencukupi biaya layanan.");
      set({
        gold: state.gold - price,
        members: state.members.map((entry) =>
          entry.id === memberId
            ? {
                ...entry,
                status,
                activity: `${training ? training.attributes.join(" & ") : "Pemulihan"} · ${institution.name}`,
                availableDay: endDay,
                training: training ?? undefined,
                idleDays: 0,
              }
            : entry,
        ),
      });
      success(
        `${member.name} dijadwalkan di ${institution.name} sampai hari ${endDay}.`,
      );
      return true;
    },
    rest: (memberId: string) => {
      const state = get();
      const member = state.members.find((entry) => entry.id === memberId);
      if (!member || !["ready", "rest"].includes(member.status)) {
        fail("Anggota masih menjalankan kegiatan lain.");
        return;
      }
      set({
        members: state.members.map((entry) =>
          entry.id === memberId
            ? {
                ...entry,
                status: "rest",
                activity: "Istirahat terjadwal di guild",
                availableDay: state.day + 1,
                idleDays: 0,
              }
            : entry,
        ),
      });
      success(`${member.name} mendapat jadwal istirahat satu hari.`);
    },
    examine: (memberId: string) => {
      const state = get();
      const member = state.members.find((entry) => entry.id === memberId);
      if (!member || !examReadiness(member).eligible)
        return fail(
          "Ujian memerlukan progres sertifikasi 100, pengalaman lapangan minimal 70, kemampuan sesuai bidang, serta kondisi siap bertugas.",
        );
      if (state.gold < 180) return fail("Biaya ujian kompetensi adalah 180 G.");
      set({
        gold: state.gold - 180,
        members: state.members.map((entry) =>
          entry.id === memberId
            ? {
                ...entry,
                rank: entry.rank + 1,
                xp: 0,
                rankXp: 0,
                trainingRankXp: 0,
              }
            : entry,
        ),
      });
      success(`${member.name} lulus ujian kompetensi. Rank meningkat!`);
      return true;
    },
    buyEquipment: (equipmentId: string, memberId: string) => {
      const state = structuredClone(get());
      const error = buyMemberEquipment(state, equipmentId, memberId);
      if (error) return fail(error);
      set(state);
      success("Pembelian selesai. Perlengkapan menjadi milik anggota.");
      return true;
    },
    claimLoot: (lootId: string, equipmentId: string, memberId: string) => {
      const state = structuredClone(get());
      const error = allocateLoot(state, lootId, equipmentId, memberId);
      if (error) return fail(error);
      set(state);
      success("Hadiah masuk ke inventori pribadi anggota.");
      return true;
    },
    equip: (equipmentId: string, memberId?: string) => {
      const state = structuredClone(get());
      const error = equipMemberItem(state, equipmentId, memberId);
      if (error) return fail(error);
      set(state);
      success(
        memberId
          ? "Perlengkapan dipakai."
          : "Perlengkapan disimpan di inventori pribadi.",
      );
      return true;
    },
    partner: (_institutionId: string) => {
      void _institutionId;
      return fail("Hubungan dibangun melalui penyelesaian pekerjaan lembaga.");
    },
    purchaseStock: (templateId: string, quantity: number) => {
      const state = structuredClone(get());
      const error = purchaseIronrootStock(state, templateId, quantity);
      if (error) return fail(error);
      set(state);
      success("Stok Ironroot dibeli dan masuk ke gudang guild.");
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
        return fail("Perlengkapan di gudang sudah dalam kondisi baik.");
      const forge = state.institutions.find(
        (entry) => entry.id === "ironroot" && entry.type === "forge",
      );
      if (!forge) return fail("Bengkel Ironroot belum tersedia.");
      const quote = institutionQuote(forge);
      if (state.gold < quote.cost)
        return fail(`Dana belum mencukupi biaya pemeliharaan ${quote.cost} G.`);
      set({
        gold: state.gold - quote.cost,
        equipment: state.equipment.map((entry) =>
          !equipmentOwner(entry) && !entry.lootId && !entry.lost
            ? { ...entry, condition: 100 }
            : entry,
        ),
      });
      success("Ironroot merawat perlengkapan yang tersedia di gudang.");
      return true;
    },
    rename: (name: string) => {
      const clean = name.trim().slice(0, 30);
      if (clean) {
        set({ guildName: clean });
        success("Nama guild diperbarui.");
      }
    },
    expand: () => {
      const state = get();
      if (state.capacity >= 12)
        return fail("Fasilitas prototype sudah mencapai kapasitas maksimal.");
      if (state.gold < 600)
        return fail("Perluasan fasilitas membutuhkan 600 G.");
      set({ gold: state.gold - 600, capacity: state.capacity + 2 });
      success("Kapasitas penginapan bertambah dua tempat.");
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
        return fail("Wilayah ini belum bisa ditambahkan ke cakupan guild.");
      set({
        world: {
          ...state.world,
          serviceAreas: [...state.world.serviceAreas, id],
        },
        reports: [
          {
            id: `coverage-${id}`,
            day: state.day,
            title: `Layanan guild meluas ke ${place.name}`,
            body: "Permukiman ini kini masuk ringkasan kebutuhan masyarakat dan cakupan bantuan guild.",
            type: "guild",
            unread: true,
            locationIds: [id],
          },
          ...state.reports,
        ],
      });
      success(`${place.name} masuk cakupan layanan guild.`);
      return true;
    },
    nextDay: () => {
      let state = get();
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
      let threat = foundation
        ? state.regionalThreat
        : Math.min(100, state.regionalThreat + (day % 2 === 0 ? 3 : 0));
      let members: Adventurer[] = state.members.map((member) => {
        if (member.status === "dead") return member;
        if (dungeonReturned.has(member.id)) return member;
        if (
          member.status === "academy" &&
          (member.availableDay ?? Infinity) <= day
        ) {
          const training = member.training;
          const gains = training?.gains ?? {};
          const attributes = { ...member.attributes };
          for (const [key, gain] of Object.entries(gains))
            attributes[key as keyof typeof attributes] = clamp(
              attributes[key as keyof typeof attributes] + gain,
            );
          const trained = addCertification(member, training?.rankXp ?? 0, true);
          additions.push({
            id: `academy-${member.id}-${day}`,
            day,
            title: `${member.name} menyelesaikan pendidikan`,
            body: `${
              Object.entries(gains)
                .map(([key, gain]) => `${key} +${gain}`)
                .join(", ") || "Program lama selesai"
            }. Progres sertifikasi +${rankProgress(trained) - rankProgress(member)}.`,
            type: "academy",
            memberIds: [member.id],
            unread: true,
          });
          return {
            ...trained,
            attributes,
            training: undefined,
            status: "ready",
            activity: "Kembali dari akademi",
            availableDay: undefined,
            mood: clamp(member.mood + 5),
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
            title: `${member.name} pulih dan kembali ke guild`,
            body: "Tim Whitehaven menyelesaikan perawatan. Kondisi kesehatan telah pulih dan anggota dapat kembali mengikuti kegiatan.",
            type: "health",
            memberIds: [member.id],
            unread: true,
          });
          return {
            ...member,
            status: "ready",
            activity: "Selesai menjalani perawatan",
            availableDay: undefined,
            health: 100,
            fatigue: Math.max(0, member.fatigue - 40),
            mood: clamp(member.mood + 10),
            injury: undefined,
            idleDays: 0,
          };
        }
        if (member.status === "rest" && !member.injury)
          return {
            ...member,
            status: "ready",
            activity: "Selesai beristirahat",
            availableDay: undefined,
            fatigue: Math.max(0, member.fatigue - 30),
            mood: clamp(member.mood + 4),
            idleDays: 0,
          };
        if (member.injury && member.status !== "treatment")
          return {
            ...member,
            mood: clamp(member.mood - 3),
            idleDays: member.idleDays + 1,
          };
        if (member.status === "ready")
          return {
            ...member,
            fatigue: Math.max(0, member.fatigue - 8),
            idleDays: member.idleDays + 1,
            mood: clamp(member.mood - (member.idleDays >= 3 ? 3 : 0)),
          };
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
        trust = clamp(trust + (cancelled ? 0 : good ? 2 : -3));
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
                      good ? certificationReward(member, request) : 0,
                    ),
                    cancelled
                      ? 0
                      : good
                        ? 35 + Math.min(3, requiredLeaderRank(request)) * 5
                        : 10,
                  ),
                  status: member.injury ? "rest" : "ready",
                  activity: member.injury
                    ? "Kembali · membutuhkan perawatan"
                    : "Kembali dari ekspedisi",
                  availableDay: undefined,
                  fatigue: clamp(member.fatigue + 24),
                  mood: clamp(member.mood + (cancelled ? 0 : good ? 5 : -7)),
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
            ? `${request.title} — ditutup`
            : good
              ? `${request.title} — selesai`
              : `${request.title} — hasil belum tuntas`,
          body: `${survivorNames ? `${survivorNames} kembali ke guild.` : "Tidak ada anggota tim yang kembali."} ${fallenNames ? `${fallenNames} gugur dalam penugasan. ` : ""}${cancelled ? "Penugasan ditutup. Tim kembali tanpa hadiah penugasan." : good ? `Tujuan penugasan tercapai. Pengalaman anggota dan kepercayaan masyarakat meningkat. Imbalan: ${settlement.guildIncome} G ke kas guild, ${settlement.personalIncome} G dibagikan kepada anggota.` : `${expedition.resolutionReason ?? "Tujuan belum tercapai sepenuhnya."} Permintaan dibuka kembali.`}`,
          type: "expedition",
          gold: settlement.guildIncome,
          memberIds: expedition.memberIds,
          unread: true,
        });
        return { ...expedition, status: "completed" as const };
      });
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
          title: "Jejak di Balik Segel",
          description:
            "Bukti dari Northwatch mengarah pada jaringan pengikut Raja Iblis. Dewan meminta penyelidikan lanjutan.",
          briefing:
            "Surat baru dari kerajaan mengonfirmasi bahwa simbol di Northwatch adalah bagian dari segel kuno. Kirim tim untuk menelusuri asal simbol itu di Arsip Eldergrove. Anggota tim bebas dipilih; cerita utama tetap tersedia tanpa tenggat.",
          location: "Arsip Eldergrove",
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
          title: `Patroli Perbatasan · Hari ${day}`,
          kind: "hunt",
          rank: "I",
          location: "Perbatasan Willowmere",
          issuer: "Penjaga Perbatasan",
          description:
            "Bantu penjaga memastikan jalur desa tetap aman selama musim monster.",
          briefing:
            "Penjaga membutuhkan bantuan patroli. Periksa jalur dan laporkan jejak monster. Tugas lapangan ini cocok untuk anggota yang sedang mengumpulkan pengalaman.",
          reward: 220,
          duration: 1,
          cost: 30,
          recommended: 40,
          partySize: 1,
          traits: ["Pengamatan"],
          postedDay: day,
          status: "open",
          threatReduction: 5,
        });
      if (threat >= 75 && state.regionalThreat < 75)
        additions.push({
          id: `world-${day}`,
          day,
          title: "Pasokan bijih mulai terganggu",
          body: "Ancaman monster di sekitar Emberfall meningkat. Bengkel Ironroot melaporkan hambatan pengiriman. Menuntaskan permintaan pengamanan dapat membantu memulihkan jalur.",
          type: "world",
          unread: true,
        });
      if (
        members.some(
          (member) =>
            member.status !== "dead" && member.idleDays >= 4 && member.injury,
        )
      )
        trust = clamp(trust - 1);
      const balance = state.gold + income - cost;
      if (balance < 0) {
        trust = clamp(trust - 4);
        members = members.map((member) => ({
          ...member,
          mood: member.status === "dead" ? member.mood : clamp(member.mood - 5),
        }));
      }
      const beforeDate = calendarAt(state.day);
      const nextDate = calendarAt(day);
      if (beforeDate.season.id !== nextDate.season.id)
        additions.push({
          id: `season-${day}`,
          day,
          title: `${nextDate.season.name} tiba`,
          body: `Hari 1 ${nextDate.season.name}, Tahun ${nextDate.year}. ${nextDate.season.description}`,
          type: "world",
          unread: true,
        });
      additions.push({
        id: `ledger-${day}`,
        day,
        title: `Catatan harian · Hari ${day}`,
        body: `Kebutuhan ${members.filter((entry) => entry.status !== "dead").length} anggota: ${cost} G. Pemasukan penugasan: ${income} G. ${balance < 0 ? "Dana tidak mencukupi. Guild membutuhkan pemasukan baru." : "Semua kebutuhan dasar anggota terpenuhi."}`,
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
      set({
        ...(state.eventSystem
          ? advanceMonsterWorld(
              advanceForestWorld(advanceEpidemicWorld(next, completedRequests)),
              completedRequests,
            )
          : next),
        notice: null,
      });
    },
    reset: () =>
      set({
        ...createGuildStart(),
        eventSystem: undefined,
        epidemics: undefined,
        institutionRelations: undefined,
        academyGraduation: undefined,
        dungeon: undefined,
        forests: undefined,
        notice: {
          text: "Progres guild direset ke Hari 1 Musim Semi, Tahun 1.",
          tone: "success",
        },
      }),
  };
}
