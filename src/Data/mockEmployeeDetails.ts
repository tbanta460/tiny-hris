import type { EmployeeDetail } from "@/Types/employeeDetail";

export const mockEmployeeDetails: EmployeeDetail[] = [
  {
    id: "emp-001",
    fullName: "Raka Pratama",
    nickname: "Raka",
    initials: "RP",
    role: "Payroll Staff",
    department: "Finance",
    employmentType: "Full Time",
    employeeStatus: "working",
    joinedAt: "2026-01-05",
    salary: 5500000,
    currentStatus: "Working",
    personality: ["Calm", "Fast Learner", "Payroll Sensitive"],
    stats: {
      mood: 68,
      skill: 76,
      performance: 72,
      discipline: 61,
      trust: 70,
      resignationRisk: 32,
    },

    activities: [
      {
        id: "activity-001",
        date: "2026-01-12",
        time: "09:18",
        type: "warning",
        title: {
          id: "Datang terlambat",
          en: "Arrived late",
        },
        description: {
          id: "Raka datang terlambat selama 18 menit.",
          en: "Raka arrived 18 minutes late.",
        },
      },
      {
        id: "activity-002",
        date: "2026-01-11",
        time: "16:20",
        type: "positive",
        title: {
          id: "Menyelesaikan laporan payroll",
          en: "Completed payroll report",
        },
        description: {
          id: "Raka menyelesaikan laporan sebelum tenggat waktu.",
          en: "Raka completed the report before the deadline.",
        },
      },
    ],

    attendanceHistory: [
      {
        id: "attendance-001",
        date: "2026-01-12",
        clockIn: "09:18",
        clockOut: null,
        status: "late",
        lateMinutes: 18,
      },
      {
        id: "attendance-002",
        date: "2026-01-11",
        clockIn: "08:57",
        clockOut: "17:04",
        status: "present",
      },
      {
        id: "attendance-003",
        date: "2026-01-10",
        clockIn: null,
        clockOut: null,
        status: "leave",
      },
    ],

    payrollHistory: [
      {
        id: "payroll-001",
        period: "January 2026",
        baseSalary: 5500000,
        overtime: 350000,
        bonus: 200000,
        deduction: 75000,
        finalPayout: 5975000,
        status: "review",
      },
      {
        id: "payroll-002",
        period: "December 2025",
        baseSalary: 5500000,
        overtime: 200000,
        bonus: 0,
        deduction: 0,
        finalPayout: 5700000,
        status: "paid",
      },
    ],

    requests: [
      {
        id: "request-001",
        type: "overtime",
        title: {
          id: "Permintaan persetujuan lembur",
          en: "Overtime approval request",
        },
        submittedAt: "2026-01-12",
        status: "pending",
      },
      {
        id: "request-002",
        type: "attendance-correction",
        title: {
          id: "Koreksi waktu kehadiran",
          en: "Attendance time correction",
        },
        submittedAt: "2026-01-08",
        status: "approved",
      },
    ],

    history: [
      {
        id: "history-001",
        date: "2026-01-05",
        title: {
          id: "Bergabung dengan perusahaan",
          en: "Joined the company",
        },
        description: {
          id: "Raka bergabung sebagai Payroll Staff.",
          en: "Raka joined as Payroll Staff.",
        },
      },
    ],
  },
];

export const getMockEmployeeDetail = (employeeId: string) => mockEmployeeDetails.find((employee) => employee.id === employeeId);