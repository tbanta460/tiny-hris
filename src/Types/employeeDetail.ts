export type EmployeeDetailTab =
  | "overview"
  | "activity"
  | "attendance"
  | "payroll"
  | "requests"
  | "history";

export type EmployeeStat = {
  mood: number;
  skill: number;
  performance: number;
  discipline: number;
  trust: number;
  resignationRisk: number;
};

export type EmployeeActivityItem = {
  id: string;
  date: string;
  time: string;
  title: {
    id: string;
    en: string;
  };
  description: {
    id: string;
    en: string;
  };
  type: "positive" | "negative" | "neutral" | "warning";
};

export type EmployeeAttendanceHistory = {
  id: string;
  date: string;
  clockIn: string | null;
  clockOut: string | null;
  status: "present" | "late" | "absent" | "leave";
  lateMinutes?: number;
};

export type EmployeePayrollHistory = {
  id: string;
  period: string;
  baseSalary: number;
  overtime: number;
  bonus: number;
  deduction: number;
  finalPayout: number;
  status: "paid" | "pending" | "review";
};

export type EmployeeRequest = {
  id: string;
  type: "leave" | "overtime" | "attendance-correction" | "salary-review";
  title: {
    id: string;
    en: string;
  };
  submittedAt: string;
  status: "pending" | "approved" | "rejected";
};

export type EmployeeHistoryItem = {
  id: string;
  date: string;
  title: {
    id: string;
    en: string;
  };
  description: {
    id: string;
    en: string;
  };
};

export type EmployeeDetail = {
  id: string;
  fullName: string;
  nickname: string;
  initials: string;
  role: string;
  department: string;
  employmentType: string;
  employeeStatus: "working" | "leave" | "inactive";
  joinedAt: string;
  salary: number;
  currentStatus: string;
  personality: string[];
  stats: EmployeeStat;
  activities: EmployeeActivityItem[];
  attendanceHistory: EmployeeAttendanceHistory[];
  payrollHistory: EmployeePayrollHistory[];
  requests: EmployeeRequest[];
  history: EmployeeHistoryItem[];
};