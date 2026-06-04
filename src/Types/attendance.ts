import type { LocalizedText } from "./language";

export type PlayerAttendanceStatus = "not-started" | "working" | "clocked-out";

export type AttendanceSummary = {
  present: number;
  late: number;
  absent: number;
  earlyOut: number;
};

export type AttendanceRecordStatus = "present" | "late" | "absent" | "early-out" | "leave";

export type AttendanceRecord = {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  status: AttendanceRecordStatus;
  clockIn: string;
  clockOut: string;
  workHours: number;
  riskScore: number;
  note: LocalizedText;
};

export type AttendanceCorrectionRequest = {
  id: string;
  employeeName: string;
  requestType: LocalizedText;
  reason: LocalizedText;
  submittedAt: string;
  risk: "low" | "medium" | "high";
};

export type AttendanceAuditLog = {
  id: string;
  time: string;
  title: LocalizedText;
  description: LocalizedText;
};
