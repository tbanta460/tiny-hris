import type { Applicant, JobOpening, RecruitmentOverview } from "@/Types/recruitment";

export const mockRecruitmentOverview: RecruitmentOverview = {
  openPositions: 2,
  applicantQuality: 74,
  companyPopularity: 68,
  pendingInterviews: 3,
  salaryCompetitiveness: 71,
};

export const mockJobOpenings: JobOpening[] = [
  {
    id: "job-finance-001",
    position: { id: "Finance Staff", en: "Finance Staff" },
    department: "Finance",
    salaryMin: 4500000,
    salaryMax: 6200000,
    urgency: "high",
    hiringStyle: "balanced",
    applicants: 7,
    daysOpen: 4,
  },
  {
    id: "job-ops-001",
    position: { id: "Operations Assistant", en: "Operations Assistant" },
    department: "Operations",
    salaryMin: 3800000,
    salaryMax: 5200000,
    urgency: "medium",
    hiringStyle: "fast-hire",
    applicants: 5,
    daysOpen: 2,
  },
];

export const mockApplicants: Applicant[] = [
  {
    id: "app-001",
    fullName: "Nadia Putri",
    nickname: "Nadia",
    role: { id: "Finance Applicant", en: "Finance Applicant" },
    department: "Finance",
    tier: "strong",
    stage: "interview",
    salaryExpectation: 5800000,
    skill: 82,
    discipline: 74,
    cultureFit: 71,
    motivation: 78,
    growthPotential: 84,
    risk: "medium",
    notes: {
      id: "Skill finance kuat, cocok untuk payroll review, tapi ekspektasi salary cukup tinggi.",
      en: "Strong finance skill, suitable for payroll review, but salary expectation is fairly high.",
    },
    tags: [
      { id: "Payroll Ready", en: "Payroll Ready" },
      { id: "Growth Tinggi", en: "High Growth" },
    ],
  },
  {
    id: "app-002",
    fullName: "Ardi Saputra",
    nickname: "Ardi",
    role: { id: "Operations Applicant", en: "Operations Applicant" },
    department: "Operations",
    tier: "standard",
    stage: "screening",
    salaryExpectation: 4700000,
    skill: 68,
    discipline: 81,
    cultureFit: 65,
    motivation: 72,
    growthPotential: 69,
    risk: "low",
    notes: {
      id: "Disiplin tinggi dan salary aman, cocok untuk posisi operasional entry-mid.",
      en: "High discipline and safe salary expectation, suitable for entry-mid operations role.",
    },
    tags: [
      { id: "Disiplin", en: "Disciplined" },
      { id: "Budget Aman", en: "Budget Safe" },
    ],
  },
  {
    id: "app-003",
    fullName: "Clara Wijaya",
    nickname: "Clara",
    role: { id: "Creative Applicant", en: "Creative Applicant" },
    department: "Creative",
    tier: "rare",
    stage: "applied",
    salaryExpectation: 7600000,
    skill: 88,
    discipline: 62,
    cultureFit: 83,
    motivation: 86,
    growthPotential: 91,
    risk: "medium",
    notes: {
      id: "Rare talent dengan kreativitas tinggi. Bisa menaikkan kualitas output, tapi perlu manajemen workload.",
      en: "Rare talent with high creativity. Can raise output quality, but needs workload management.",
    },
    tags: [
      { id: "Rare Talent", en: "Rare Talent" },
      { id: "Salary Tinggi", en: "High Salary" },
    ],
  },
  {
    id: "app-004",
    fullName: "Bimo Prasetyo",
    nickname: "Bimo",
    role: { id: "Sales Applicant", en: "Sales Applicant" },
    department: "Sales",
    tier: "common",
    stage: "talent-pool",
    salaryExpectation: 4100000,
    skill: 57,
    discipline: 58,
    cultureFit: 74,
    motivation: 63,
    growthPotential: 61,
    risk: "high",
    notes: {
      id: "Budget ringan dan culture fit cukup baik, namun skill dan risk masih perlu dipertimbangkan.",
      en: "Low budget and decent culture fit, but skill and risk need more consideration.",
    },
    tags: [
      { id: "Budget Rendah", en: "Low Budget" },
      { id: "Perlu Training", en: "Needs Training" },
    ],
  },
];

export const recruitmentQualityForecast = [
  {
    id: "rep",
    label: { id: "Reputasi Perusahaan", en: "Company Reputation" },
    value: 68,
    description: {
      id: "Reputasi cukup stabil. Kandidat strong mulai tertarik, elite talent masih jarang.",
      en: "Reputation is stable. Strong applicants start showing interest, elite talents are still rare.",
    },
  },
  {
    id: "payroll",
    label: { id: "Payroll Trust", en: "Payroll Trust" },
    value: 72,
    description: {
      id: "Payroll yang dipercaya membantu kandidat lebih yakin untuk apply.",
      en: "Trusted payroll makes applicants more confident to apply.",
    },
  },
  {
    id: "salary",
    label: { id: "Salary Competitiveness", en: "Salary Competitiveness" },
    value: 71,
    description: {
      id: "Offer salary cukup kompetitif untuk menarik applicant standard hingga strong.",
      en: "Salary offer is competitive enough to attract standard to strong applicants.",
    },
  },
];
