import type { LocalizedText } from "./language";

export type PayrollStatus = "ready" | "needs-review" | "blocked" | "paid";
export type PayrollIssueSeverity = "low" | "medium" | "high";

export type PayrollOverview = {
  monthlyPayroll: number;
  pendingPayout: number;
  payrollTrust: number;
  riskAlerts: number;
};

export type PayrollPolicyPreset = {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  tone: "balanced" | "strict" | "friendly" | "saving";
  effects: LocalizedText[];
  cashStability: number;
  employeeTrust: number;
  payrollRisk: number;
};

export type PayrollRecord = {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  baseSalary: number;
  overtime: number;
  bonus: number;
  deduction: number;
  finalPayout: number;
  status: PayrollStatus;
  note: LocalizedText;
};

export type PayrollIssue = {
  id: string;
  employeeId: string;
  employeeName: string;
  title: LocalizedText;
  description: LocalizedText;
  severity: PayrollIssueSeverity;
  impactPreview: LocalizedText;
};
