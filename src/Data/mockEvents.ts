import type { GameEvent } from "@/Types/game";

export const mockEvents: GameEvent[] = [
  {
    id: "event-late-001",
    employeeId: "emp-001",
    type: "late",
    severity: "medium",
    title: {
      id: "Raka terlambat 18 menit",
      en: "Raka arrived 18 minutes late",
    },
    description: {
      id: "Raka terlihat lelah sejak kemarin. Kalau terlalu keras, trust tim bisa turun. Kalau terlalu lunak, discipline ikut turun.",
      en: "Raka has looked tired since yesterday. Being too strict may reduce team trust, but being too lenient may lower discipline.",
    },
    choices: [
      {
        id: "warn",
        label: { id: "Beri peringatan resmi", en: "Give formal warning" },
        description: {
          id: "Disiplin naik, tapi trust dan mood Raka turun.",
          en: "Discipline improves, but Raka's trust and mood drop.",
        },
        effects: { reputation: 2, employeeTrust: -3, discipline: 4, mood: -8, resentment: 6 },
      },
      {
        id: "ask-reason",
        label: { id: "Tanya alasannya dulu", en: "Ask for the reason first" },
        description: {
          id: "Trust naik, reputasi tetap aman, tapi butuh follow up nanti.",
          en: "Trust improves, reputation stays safe, but it needs follow-up later.",
        },
        effects: { reputation: 1, employeeTrust: 4, discipline: 1, mood: 5, resentment: -4 },
      },
      {
        id: "ignore",
        label: { id: "Abaikan untuk hari ini", en: "Ignore it for today" },
        description: {
          id: "Mood naik sebentar, tapi discipline dan reputasi turun.",
          en: "Mood improves briefly, but discipline and reputation drop.",
        },
        effects: { reputation: -3, employeeTrust: 1, discipline: -5, mood: 4, resentment: -2 },
      },
    ],
  },
  {
    id: "event-payroll-001",
    employeeId: "emp-003",
    type: "payroll",
    severity: "high",
    title: {
      id: "Dimas komplain payout lembur",
      en: "Dimas complains about overtime payout",
    },
    description: {
      id: "Data attendance menunjukkan lemburnya valid, tapi Office Cash sedang ketat menjelang akhir bulan.",
      en: "Attendance data confirms the overtime, but Office Cash is tight near the end of the month.",
    },
    choices: [
      {
        id: "pay-full",
        label: { id: "Bayar penuh", en: "Pay full amount" },
        description: {
          id: "Cash turun, trust naik besar, risiko resign turun.",
          en: "Cash drops, trust increases strongly, resignation risk decreases.",
        },
        effects: { officeCash: -420, employeeTrust: 8, reputation: 2, resentment: -10 },
      },
      {
        id: "pay-partial",
        label: { id: "Bayar sebagian dulu", en: "Pay partially first" },
        description: {
          id: "Cash lebih aman, tapi trust hanya naik sedikit.",
          en: "Cash stays safer, but trust only increases slightly.",
        },
        effects: { officeCash: -180, employeeTrust: 2, reputation: 0, resentment: -2 },
      },
      {
        id: "delay-payment",
        label: { id: "Tunda sampai payout cycle", en: "Delay until payout cycle" },
        description: {
          id: "Cash aman, tapi trust dan reputasi turun.",
          en: "Cash stays safe, but trust and reputation decrease.",
        },
        effects: { officeCash: 0, employeeTrust: -7, reputation: -4, resentment: 9 },
      },
    ],
  },
];
