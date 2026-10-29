// Numeric values match TinyHrisApi.Models.Enums and ASP.NET's default JSON output.
export enum AttendanceStatus { NotGenerated, Present, Late, Absent, TimeOff, Sick, EarlyLeave, MissingClockOut }
export enum AttendanceReviewStatus { NotReviewed, Approved, Rejected, NeedsCorrection }
export enum ContractStatus { Available, Active, Completed, Failed, Cancelled }
export enum EmployeeRole { Programmer, Administration, Editor, Sales, CustomerService, FinanceAndAccounting, Support }
export enum EmployeeStatus { Active, Resigned, Terminated }
export enum GenderType { Male, Female }
export enum MaritalStatus { Single, Married }
export enum PayrollComponentType { Additional, Deduction, Seasonal }
export enum QuestCategory { Attendance, Payroll, Mood, EmployeeHelp, EmployeeData }
export enum QuestType { Main, Side, EmployeeRequest }
export enum QuestStatus { NotStarted, InProgress, Completed, Failed, Skipped }
export enum QuestEvaluationTrigger { Manual, DailyCheck, EmployeeDataChanged, PayrollComponentChanged, AttendanceGenerated, EmployeeStatusChanged, ContractEnded, EmployeeSupportRequestResolved }
export enum QuestRuleCode { CorrectEmployeeData = 0, CreatePayrollComponent = 10, CreatePayrollComponentIfAttendanceStatusExists = 11, AllEmployeeMoodAbove = 20, NoEmployeeResign = 30, ResolveDuplicateEmployeeRecord = 31, ResolveEmployeeSupportRequests = 35, ReviewAtRiskEmployees = 40, AverageEmployeeMoodAbove = 45, ValidateEmployeeData = 50 }

export interface Player {
  id: number; email: string; firstName: string; lastName: string; username: string;
  phoneNumber: string; agencyName: string; worldSeed: number; officeCash: number;
  energy: number; maxEnergy: number; mood: number; reputation: number;
  currentDay: number; currentMonth: number; currentYear: number; createdAt: string;
}
export interface CompanyOffering {
  id: number; playerId: number; companyId: string; offeringId: string;
  contractTitle: string; contractDescription: string; estimatedEmployeeCount: number;
  estimatedReward: number; durationDays: number; difficulty: number; generationSeed: number;
  companyName: string; industry: string; tier: number; offerDay: number; offerMonth: number;
  offerYear: number; isAccepted: boolean; isExpired: boolean; createdAt: string;
}
export interface ClientContract {
  id: number; contractId: string; playerId: number; companyOfferingId: number;
  durationDays: number; contractCashReward: number; heldCash: number;
  contractStatus: ContractStatus; clientSatisfaction: number;
  endedAt: string | null; endAt: string; startAt: string;
}
export interface ClientCompany {
  id: number; companyId: string; companyName: string; industry: string; tier: number; clientContractId: number;
}
export interface ContractEmployee {
  id: number; employeeId: string; fullName: string; phoneNumber: string; email: string;
  dateOfBirth: string | null; address: string; city: string; country: string; idCardNumber: string;
  maritalStatus: MaritalStatus; gender: GenderType; basePay: number; clientContractId: number;
  mood: number; skill: EmployeeRole; skillScore: number; discipline: number; energy: number;
  loyalty: number; trust: number; resentment: number; workLoad: number; attendanceRisk: number;
  employeeStatus: EmployeeStatus; joinDate: string; createdAt: string;
}
export interface ContractQuest {
  id: number; questId: string; clientContractId: number; questCategory: QuestCategory;
  questType: QuestType; questStatus: QuestStatus; ruleCode: QuestRuleCode;
  evaluationTrigger: QuestEvaluationTrigger; title: string; description: string;
  targetValue: number; currentValue: number; rulePayloadJson: string; progressPayloadJson: string;
  cashReward: number; isRequired: boolean; completedAt: string | null;
  failedAt: string | null; skippedAt: string | null;
}
export interface AttendanceRecord {
  id: number; clientContractId: number; contractEmployeeId: number; contractDay: number;
  attendanceDate: string; scheduledStartTime: string; scheduledEndTime: string;
  clockInTime: string | null; clockOutTime: string | null; status: AttendanceStatus;
  lateMinutes: number; earlyLeaveMinutes: number; reviewStatus: AttendanceReviewStatus;
  notes: string; createdAt: string;
}
export interface PayrollComponent {
  id: number; clientContractId: number; componentId: string; payrollType: PayrollComponentType;
  payrollName: string; amount: number; isRequired: boolean; isActive: boolean;
}
export interface EmployeePayroll {
  id: number; clientContractId: number; contractEmployeeId: number; contractDay: number;
  basePay: number; grossPay: number; totalDeduction: number; netPay: number;
}
export interface EmployeePayrollComponent {
  id: number; employeePayrollId: number; payrollComponentId: number; amount: number; notes: string;
}
export type NewEntity<T> = Omit<T, 'id'>;
export type AttendanceView = AttendanceRecord & { employee: Pick<ContractEmployee, 'id' | 'employeeId' | 'fullName'> };
export type PayrollPreview = Omit<EmployeePayroll, 'id'> & {
  employeeName: string;
  components: (Omit<EmployeePayrollComponent, 'id' | 'employeePayrollId'> & { payrollName: string })[];
};
export interface GameSnapshot {
  player: Player; offerings: CompanyOffering[]; contract: ClientContract | null;
  company: ClientCompany | null; employees: ContractEmployee[]; quests: ContractQuest[];
  payrollComponents: PayrollComponent[]; attendance: AttendanceView[]; payroll: PayrollPreview[];
}
