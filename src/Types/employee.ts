import type { LocalizedText } from "./language";

export type EmployeeDepartment = "Operations" | "Sales" | "Finance" | "Creative" | "HR";

export type EmployeeStatus = "on-time" | "late" | "absent" | "working" | "leave" | "break" | "focus";

export type Employee = {
  id: string;
  name: string;
  role: LocalizedText;
  department: EmployeeDepartment;
  level: number;
  avatar: string;
  status: EmployeeStatus;
  mood: number;
  discipline: number;
  performance: number;
  resentment: number;
  resignationRisk: number;
};

export type EmployeeActivityType = "attendance" | "task" | "request" | "mood" | "risk" | "achievement";

export type EmployeeActivity = {
  id: string;
  time: string;
  employeeId: string;
  employeeName: string;
  type: EmployeeActivityType;
  tone: "success" | "warning" | "risk" | "energy" | "trust";
  title: LocalizedText;
  description: LocalizedText;
};

export type EmployeeRequest = {
  id: string;
  employeeId: string;
  employeeName: string;
  title: LocalizedText;
  description: LocalizedText;
  urgency: "low" | "medium" | "high";
  impactPreview: LocalizedText;
};
