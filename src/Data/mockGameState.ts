import type { AttendanceSummary } from "@/Types/attendance";
import type { DailyObjective, GameStats } from "@/Types/game";

export const initialGameStats: GameStats = {
  currentDay: 12,
  startDate: "2026-01-01",
  currentDate: "2026-01-12",
  gameYear: 1,
  phase: "morning",
  officeCash: 12400,
  reputation: 68,
  employeeTrust: 71,
  recruitmentCredits: 8,
};

export const mockAttendanceSummary: AttendanceSummary = {
  present: 18,
  late: 3,
  absent: 2,
  earlyOut: 1,
};

export const mockDailyObjectives: DailyObjective[] = [
  {
    id: "daily-001",
    title: { id: "Selesaikan 2 event HR", en: "Resolve 2 HR events" },
    description: {
      id: "Ambil keputusan yang menjaga trust dan reputasi perusahaan.",
      en: "Make decisions that protect trust and company reputation.",
    },
    reward: { officeCash: 250, employeeTrust: 2 },
    progress: 0,
    target: 2,
  },
  {
    id: "daily-002",
    title: { id: "Jaga keterlambatan di bawah 5", en: "Keep late arrivals below 5" },
    description: {
      id: "Pantau karyawan yang berpotensi telat hari ini.",
      en: "Monitor employees who may arrive late today.",
    },
    reward: { reputation: 2, recruitmentCredits: 1 },
    progress: 3,
    target: 5,
  },
];
