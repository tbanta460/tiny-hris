import type { PayrollIssue, PayrollOverview, PayrollPolicyPreset, PayrollRecord } from "@/Types/payroll";

export const mockPayrollOverview: PayrollOverview = {
  monthlyPayroll: 48500000,
  pendingPayout: 8,
  payrollTrust: 72,
  riskAlerts: 2,
};

export const mockPayrollPolicyPresets: PayrollPolicyPreset[] = [
  {
    id: "policy-balanced",
    name: { id: "Balanced Payroll", en: "Balanced Payroll" },
    description: {
      id: "Potongan, bonus, dan overtime dibuat aman untuk cash flow sekaligus masih menjaga trust tim.",
      en: "Deductions, bonuses, and overtime are balanced between cash flow safety and team trust.",
    },
    tone: "balanced",
    effects: [
      { id: "Cash stabil", en: "Stable cash" },
      { id: "Trust tim naik kecil", en: "Small team trust gain" },
      { id: "Risiko komplain rendah", en: "Low complaint risk" },
    ],
    cashStability: 78,
    employeeTrust: 72,
    payrollRisk: 26,
  },
  {
    id: "policy-strict",
    name: { id: "Strict Deduction", en: "Strict Deduction" },
    description: {
      id: "Potongan telat dan absen lebih tegas. Cocok untuk kontrol budget, tapi bisa menurunkan mood.",
      en: "Late and absence deductions are stricter. Good for budget control, but may reduce mood.",
    },
    tone: "strict",
    effects: [
      { id: "Office Cash lebih aman", en: "Safer office cash" },
      { id: "Disiplin naik", en: "Discipline increases" },
      { id: "Trust bisa turun", en: "Trust may drop" },
    ],
    cashStability: 88,
    employeeTrust: 51,
    payrollRisk: 48,
  },
  {
    id: "policy-friendly",
    name: { id: "Employee Friendly", en: "Employee Friendly" },
    description: {
      id: "Bonus dan toleransi koreksi dibuat lebih ramah untuk menjaga loyalitas karyawan.",
      en: "Bonuses and correction tolerance are more generous to protect employee loyalty.",
    },
    tone: "friendly",
    effects: [
      { id: "Trust naik besar", en: "High trust gain" },
      { id: "Risiko resign turun", en: "Resignation risk drops" },
      { id: "Cash lebih boros", en: "Higher cash spending" },
    ],
    cashStability: 55,
    employeeTrust: 87,
    payrollRisk: 22,
  },
];

export const mockPayrollRecords: PayrollRecord[] = [
  {
    id: "pay-001",
    employeeId: "emp-001",
    employeeName: "Raka Pratama",
    department: "Operations",
    baseSalary: 5200000,
    overtime: 420000,
    bonus: 150000,
    deduction: 75000,
    finalPayout: 5695000,
    status: "needs-review",
    note: { id: "Klaim overtime tambahan perlu dicek dari audit log kemarin.", en: "Additional overtime claim needs to be checked from yesterday's audit log." },
  },
  {
    id: "pay-002",
    employeeId: "emp-002",
    employeeName: "Maya Lestari",
    department: "Finance",
    baseSalary: 6800000,
    overtime: 250000,
    bonus: 500000,
    deduction: 0,
    finalPayout: 7550000,
    status: "ready",
    note: { id: "Payroll akurat dan siap diproses.", en: "Payroll is accurate and ready to process." },
  },
  {
    id: "pay-003",
    employeeId: "emp-003",
    employeeName: "Dimas Arga",
    department: "Sales",
    baseSalary: 4900000,
    overtime: 0,
    bonus: 0,
    deduction: 220000,
    finalPayout: 4680000,
    status: "blocked",
    note: { id: "Absen tanpa update membuat payout butuh approval HR.", en: "Unreported absence makes this payout require HR approval." },
  },
  {
    id: "pay-004",
    employeeId: "emp-004",
    employeeName: "Nadia Putri",
    department: "Creative",
    baseSalary: 6100000,
    overtime: 180000,
    bonus: 350000,
    deduction: 0,
    finalPayout: 6630000,
    status: "ready",
    note: { id: "Bonus performa direkomendasikan karena delivery task cepat.", en: "Performance bonus is recommended due to fast task delivery." },
  },
  {
    id: "pay-005",
    employeeId: "emp-006",
    employeeName: "Bimo Santoso",
    department: "Sales",
    baseSalary: 4300000,
    overtime: 110000,
    bonus: 0,
    deduction: 50000,
    finalPayout: 4360000,
    status: "needs-review",
    note: { id: "Ada request ubah shift yang bisa memengaruhi potongan.", en: "There is a shift-change request that may affect deduction." },
  },
];

export const mockPayrollIssues: PayrollIssue[] = [
  {
    id: "issue-001",
    employeeId: "emp-001",
    employeeName: "Raka Pratama",
    title: { id: "Komplain overtime belum dihitung", en: "Overtime complaint not counted" },
    description: {
      id: "Raka mengklaim 2 jam overtime operasional belum masuk ke payout preview.",
      en: "Raka claims 2 hours of operations overtime were not included in the payout preview.",
    },
    severity: "high",
    impactPreview: { id: "Approve: Cash -120K, Trust +5, Risiko komplain turun", en: "Approve: Cash -120K, Trust +5, complaint risk drops" },
  },
  {
    id: "issue-002",
    employeeId: "emp-003",
    employeeName: "Dimas Arga",
    title: { id: "Potongan absen dipertanyakan", en: "Absence deduction dispute" },
    description: {
      id: "Dimas meminta review karena merasa sudah mengirim update izin ke supervisor.",
      en: "Dimas requested a review because he says he already sent a leave update to the supervisor.",
    },
    severity: "medium",
    impactPreview: { id: "Review: Trust +2, butuh validasi audit", en: "Review: Trust +2, needs audit validation" },
  },
];
