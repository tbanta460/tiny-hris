"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  canDeploy,
  createGuildPrototype,
  dailyUpkeep,
  teamReadiness,
} from "@/Data/guildPrototype";
import type { Adventurer, GuildReport, GuildState } from "@/Types/guild";

type GuildActions = {
  notice: { text: string; tone: "success" | "error" } | null;
  dismissNotice: () => void;
  dispatch: (requestId: string, memberIds: string[]) => boolean;
  recruit: (applicantId: string) => boolean;
  schedule: (memberId: string, institutionId: string) => boolean;
  rest: (memberId: string) => void;
  examine: (memberId: string) => boolean;
  equip: (equipmentId: string, memberId?: string) => boolean;
  partner: (institutionId: string) => boolean;
  repair: () => boolean;
  rename: (name: string) => void;
  expand: () => boolean;
  readReports: () => void;
  nextDay: () => void;
  reset: () => void;
};
const clamp = (value: number) => Math.max(0, Math.min(100, value));
export const useGuildPrototypeStore = create<GuildState & GuildActions>()(
  persist(
    (set, get) => {
      const fail = (text: string) => {
        set({ notice: { text, tone: "error" } });
        return false;
      };
      const success = (text: string) =>
        set({ notice: { text, tone: "success" } });
      return {
        ...createGuildPrototype(),
        notice: null,
        dismissNotice: () => set({ notice: null }),
        dispatch: (requestId, ids) => {
          const state = get();
          const request = state.requests.find(
            (entry) => entry.id === requestId,
          );
          const memberIds = [...new Set(ids)];
          const members = state.members.filter((member) =>
            memberIds.includes(member.id),
          );
          if (!request || request.status !== "open")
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
          if (state.gold < request.cost)
            return fail("Dana guild belum mencukupi biaya persiapan.");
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
                readiness: teamReadiness(members, request),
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
        recruit: (applicantId) => {
          const state = get();
          const applicant = state.applicants.find(
            (entry) => entry.id === applicantId,
          );
          if (!applicant) return fail("Pelamar sudah tidak tersedia.");
          if (state.members.length >= state.capacity)
            return fail(
              "Kapasitas guild penuh. Perluas fasilitas terlebih dahulu.",
            );
          if (state.gold < applicant.fee)
            return fail("Dana guild belum mencukupi biaya penerimaan.");
          set({
            gold: state.gold - applicant.fee,
            members: [...state.members, { ...applicant.member }],
            applicants: state.applicants.filter(
              (entry) => entry.id !== applicantId,
            ),
          });
          success(
            `${applicant.member.name} resmi bergabung. Biaya kebutuhan harian bertambah 18 G.`,
          );
          return true;
        },
        schedule: (memberId, institutionId) => {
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
            return fail(
              "Pulihkan kesehatan anggota sebelum mengikuti pendidikan.",
            );
          const status =
            institution.type === "academy" ? "academy" : "treatment";
          if (
            state.members.filter((entry) => entry.status === status).length >=
            institution.capacity
          )
            return fail("Kapasitas layanan sedang penuh.");
          if (state.gold < institution.price)
            return fail("Dana belum mencukupi biaya layanan.");
          set({
            gold: state.gold - institution.price,
            institutions: state.institutions.map((entry) =>
              entry.id === institutionId
                ? { ...entry, relationship: clamp(entry.relationship + 1) }
                : entry,
            ),
            members: state.members.map((entry) =>
              entry.id === memberId
                ? {
                    ...entry,
                    status,
                    activity: `${institution.type === "academy" ? "Pendidikan" : "Pemulihan"} · ${institution.name}`,
                    availableDay: state.day + institution.duration,
                    idleDays: 0,
                  }
                : entry,
            ),
          });
          success(
            `${member.name} dijadwalkan di ${institution.name} sampai hari ${state.day + institution.duration}.`,
          );
          return true;
        },
        rest: (memberId) => {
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
        examine: (memberId) => {
          const state = get();
          const member = state.members.find((entry) => entry.id === memberId);
          if (
            !member ||
            member.status !== "ready" ||
            member.xp < 100 ||
            member.rank >= 5
          )
            return fail(
              "Ujian membutuhkan anggota siap bertugas dengan penguasaan 100%.",
            );
          if (state.gold < 180)
            return fail("Biaya ujian kompetensi adalah 180 G.");
          set({
            gold: state.gold - 180,
            members: state.members.map((entry) =>
              entry.id === memberId
                ? {
                    ...entry,
                    rank: entry.rank + 1,
                    xp: 0,
                    mood: clamp(entry.mood + 10),
                  }
                : entry,
            ),
          });
          success(`${member.name} lulus ujian kompetensi. Rank meningkat!`);
          return true;
        },
        equip: (equipmentId, memberId) => {
          const state = get();
          const equipment = state.equipment.find(
            (entry) => entry.id === equipmentId,
          );
          const current = state.members.find(
            (entry) => entry.id === equipment?.holderId,
          );
          const next = state.members.find((entry) => entry.id === memberId);
          if (!equipment || current?.status === "expedition")
            return fail("Perlengkapan masih dibawa dalam ekspedisi.");
          if (memberId && (!next || !["ready", "rest"].includes(next.status)))
            return fail(
              "Anggota harus berada di guild untuk mengganti perlengkapan.",
            );
          if (next && equipment.job && next.job !== equipment.job)
            return fail(`Perlengkapan ini membutuhkan job ${equipment.job}.`);
          set({
            equipment: state.equipment.map((entry) =>
              entry.id === equipmentId
                ? { ...entry, holderId: memberId }
                : entry,
            ),
          });
          success(
            memberId
              ? `Perlengkapan dipinjamkan kepada ${next?.name}.`
              : "Perlengkapan dikembalikan ke gudang.",
          );
          return true;
        },
        partner: (institutionId) => {
          const state = get();
          const institution = state.institutions.find(
            (entry) => entry.id === institutionId,
          );
          if (!institution || institution.partnership)
            return fail("Kerja sama sudah aktif.");
          if (state.gold < 150)
            return fail("Dana belum mencukupi iuran kerja sama 150 G.");
          set({
            gold: state.gold - 150,
            institutions: state.institutions.map((entry) =>
              entry.id === institutionId
                ? {
                    ...entry,
                    partnership: true,
                    relationship: clamp(entry.relationship + 15),
                  }
                : entry,
            ),
          });
          success(`Kerja sama dengan ${institution.name} terjalin.`);
          return true;
        },
        repair: () => {
          const state = get();
          if (
            !state.equipment.some(
              (entry) => !entry.holderId && entry.condition < 100,
            )
          )
            return fail("Perlengkapan di gudang sudah dalam kondisi baik.");
          if (state.gold < 70)
            return fail("Dana belum mencukupi biaya pemeliharaan 70 G.");
          set({
            gold: state.gold - 70,
            equipment: state.equipment.map((entry) =>
              !entry.holderId ? { ...entry, condition: 100 } : entry,
            ),
          });
          success("Ironroot merawat perlengkapan yang tersedia di gudang.");
          return true;
        },
        rename: (name) => {
          const clean = name.trim().slice(0, 30);
          if (clean) {
            set({ guildName: clean });
            success("Nama guild diperbarui.");
          }
        },
        expand: () => {
          const state = get();
          if (state.capacity >= 12)
            return fail(
              "Fasilitas prototype sudah mencapai kapasitas maksimal.",
            );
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
        nextDay: () => {
          const state = get();
          const day = state.day + 1;
          const cost = dailyUpkeep(state);
          const additions: GuildReport[] = [];
          let income = 0;
          let trust = state.publicTrust;
          let threat = Math.min(
            100,
            state.regionalThreat + (day % 2 === 0 ? 3 : 0),
          );
          let members: Adventurer[] = state.members.map((member) => {
            if (
              member.status === "academy" &&
              (member.availableDay ?? Infinity) <= day
            ) {
              additions.push({
                id: `academy-${member.id}-${day}`,
                day,
                title: `${member.name} menyelesaikan pendidikan`,
                body: "Mentor memberikan penilaian baik. Penguasaan job meningkat 28 poin; anggota kembali tersedia untuk penugasan atau persiapan ujian.",
                type: "academy",
                memberIds: [member.id],
                unread: true,
              });
              return {
                ...member,
                status: "ready",
                activity: "Kembali dari akademi",
                availableDay: undefined,
                xp: Math.min(100, member.xp + 28),
                mood: clamp(member.mood + 5),
                idleDays: 0,
                attributes: {
                  ...member.attributes,
                  intelligence: clamp(member.attributes.intelligence + 3),
                },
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
          const completedRequests = new Set<string>();
          const returnedRequests = new Set<string>();
          const expeditions = state.expeditions.map((expedition) => {
            if (expedition.status !== "active" || expedition.returnDay > day)
              return expedition;
            const request = state.requests.find(
              (entry) => entry.id === expedition.requestId,
            )!;
            returnedRequests.add(request.id);
            const good = expedition.readiness >= request.recommended;
            const reward = good
              ? request.reward
              : Math.floor(request.reward * 0.4);
            income += reward;
            trust = clamp(trust + (good ? 2 : -3));
            if (good) {
              threat = Math.max(0, threat - request.threatReduction);
              completedRequests.add(request.id);
            }
            members = members.map((member) =>
              expedition.memberIds.includes(member.id)
                ? {
                    ...member,
                    status: "ready",
                    activity: "Kembali dari ekspedisi",
                    availableDay: undefined,
                    fatigue: clamp(member.fatigue + 24),
                    mood: clamp(member.mood + (good ? 5 : -7)),
                    xp: Math.min(100, member.xp + (good ? 18 : 8)),
                    level: member.level + (good ? 1 : 0),
                    idleDays: 0,
                    health: good
                      ? member.health
                      : Math.max(40, member.health - 20),
                  }
                : member,
            );
            additions.push({
              id: `report-${expedition.id}`,
              day,
              title: good
                ? `${request.title} — selesai`
                : `${request.title} — hasil belum tuntas`,
              body: `${expedition.memberIds.map((id) => state.members.find((member) => member.id === id)?.name.split(" ")[0]).join(", ")} kembali ke guild. ${good ? "Tujuan penugasan tercapai. Pengalaman anggota dan kepercayaan masyarakat meningkat." : "Tim berhasil kembali, tetapi tujuan belum tercapai sepenuhnya. Permintaan dibuka kembali."}`,
              type: "expedition",
              gold: reward,
              memberIds: expedition.memberIds,
              unread: true,
            });
            return { ...expedition, status: "completed" as const };
          });
          const requests = state.requests.map((request) =>
            completedRequests.has(request.id)
              ? { ...request, status: "completed" as const }
              : request.status === "active" && returnedRequests.has(request.id)
                ? { ...request, status: "open" as const }
                : request.deadline &&
                    request.deadline < day &&
                    request.status === "open"
                  ? { ...request, status: "expired" as const }
                  : request,
          );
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
            day % 2 === 1 &&
            requests.filter(
              (request) =>
                request.status === "open" && request.kind !== "story",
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
          if (members.some((member) => member.idleDays >= 4 && member.injury))
            trust = clamp(trust - 1);
          const balance = state.gold + income - cost;
          if (balance < 0) {
            trust = clamp(trust - 4);
            members = members.map((member) => ({
              ...member,
              mood: clamp(member.mood - 5),
            }));
          }
          additions.push({
            id: `ledger-${day}`,
            day,
            title: `Catatan harian · Hari ${day}`,
            body: `Kebutuhan ${members.length} anggota: ${cost} G. Pemasukan penugasan: ${income} G. ${balance < 0 ? "Dana tidak mencukupi. Guild membutuhkan pemasukan baru." : "Semua kebutuhan dasar anggota terpenuhi."}`,
            type: "guild",
            gold: income - cost,
            unread: true,
          });
          set({
            day,
            gold: Math.max(0, balance),
            members,
            expeditions,
            requests,
            publicTrust: trust,
            regionalThreat: threat,
            reports: [...additions, ...state.reports],
            lastSummaryDay: day,
            notice: null,
          });
        },
        reset: () =>
          set({
            ...createGuildPrototype(),
            notice: {
              text: "Skenario demo dikembalikan ke hari ke-18.",
              tone: "success",
            },
          }),
      };
    },
    {
      name: "silverbranch-ui-prototype-v1",
      version: 1,
      skipHydration: true,
      partialize: (state) => ({ ...state, notice: null }),
    },
  ),
);
