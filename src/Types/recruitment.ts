import type { EmployeeDepartment } from "./employee";
import type { LocalizedText } from "./language";

export type HiringStyle = "balanced" | "quality-first" | "fast-hire" | "cost-saving";

export type ApplicantTier = "common" | "standard" | "strong" | "rare" | "elite";

export type ApplicantRisk = "low" | "medium" | "high";

export type ApplicantStage = "applied" | "screening" | "interview" | "offer" | "talent-pool";

export type JobOpeningUrgency = "low" | "medium" | "high";

export type JobOpening = {
  id: string;
  position: LocalizedText;
  department: EmployeeDepartment;
  salaryMin: number;
  salaryMax: number;
  urgency: JobOpeningUrgency;
  hiringStyle: HiringStyle;
  applicants: number;
  daysOpen: number;
};

export type Applicant = {
  id: string;
  fullName: string;
  nickname: string;
  role: LocalizedText;
  department: EmployeeDepartment;
  tier: ApplicantTier;
  stage: ApplicantStage;
  salaryExpectation: number;
  skill: number;
  discipline: number;
  cultureFit: number;
  motivation: number;
  growthPotential: number;
  risk: ApplicantRisk;
  notes: LocalizedText;
  tags: LocalizedText[];
};

export type RecruitmentOverview = {
  openPositions: number;
  applicantQuality: number;
  companyPopularity: number;
  pendingInterviews: number;
  salaryCompetitiveness: number;
};

export type CustomEmployeePreview = {
  fullName: string;
  nickname: string;
  department: EmployeeDepartment;
  role: string;
  startingSalary: number;
  personality: string;
  skill: number;
  mood: number;
  discipline: number;
  performance: number;
  trust: number;
  resignationRisk: number;
};
