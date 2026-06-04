"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  BriefcaseBusiness,
  CheckCircle2,
  Gauge,
  Handshake,
  Search,
  TrendingUp,
  UserPlus,
  UsersRound,
  XCircle,
} from "lucide-react";
import GameBadge from "@/Components/GameBadge";
import GameButton from "@/Components/GameButton";
import GameShell from "@/Components/GameShell";
import GameStatCard from "@/Components/GameStatCard";
import ProgressBar from "@/Components/ProgressBar";
import { texts } from "@/Configs/Text";
import {
  mockApplicants,
  mockJobOpenings,
  mockRecruitmentOverview,
  recruitmentQualityForecast,
} from "@/Data/mockRecruitment";
import { useGameStore } from "@/Stores/useGameStore";
import { useSettingStore } from "@/Stores/useSettingStore";
import type { Applicant, ApplicantRisk, ApplicantStage, ApplicantTier, CustomEmployeePreview } from "@/Types/recruitment";
import { buildGameCalendarDisplay } from "@/Utils/gameCalendar";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
};

const inputClassName =
  "w-full rounded-2xl border border-border bg-game-panel-soft px-4 py-3 text-sm font-semibold text-foreground outline-none placeholder:text-muted-foreground/60 focus:border-primary/50 focus:ring-2 focus:ring-primary/20";


const tierVariant: Record<ApplicantTier, "default" | "success" | "warning" | "risk" | "energy" | "cash"> = {
  common: "default",
  standard: "energy",
  strong: "success",
  rare: "cash",
  elite: "risk",
};

const riskVariant: Record<ApplicantRisk, "success" | "warning" | "risk"> = {
  low: "success",
  medium: "warning",
  high: "risk",
};

const stageVariant: Record<ApplicantStage, "success" | "warning" | "risk" | "energy" | "trust" | "default"> = {
  applied: "default",
  screening: "energy",
  interview: "warning",
  offer: "success",
  "talent-pool": "trust",
};

const clampPercent = (value: number) => Math.max(8, Math.min(96, value));

const generateNumber = (seed: string, min: number, max: number) => {
  const base = seed.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const wave = Math.abs(Math.sin(base * 14.77));
  return Math.round(min + wave * (max - min));
};

const buildCustomEmployeePreview = (form: {
  fullName: string;
  nickname: string;
  department: CustomEmployeePreview["department"];
  role: string;
  startingSalary: string;
  personality: string;
}): CustomEmployeePreview => {
  const seed = `${form.fullName}-${form.nickname}-${form.department}-${form.role}-${form.startingSalary}-${form.personality}`;
  const salary = Number(form.startingSalary) || 4500000;
  const salaryBoost = salary >= 7000000 ? 10 : salary >= 5500000 ? 6 : salary >= 4000000 ? 2 : -4;
  const personalityBoost = form.personality === "ambitious" ? 7 : form.personality === "calm" ? 4 : form.personality === "strict" ? 2 : 0;

  return {
    fullName: form.fullName || "New Employee",
    nickname: form.nickname || "Newbie",
    department: form.department,
    role: form.role || "Staff",
    startingSalary: salary,
    personality: form.personality,
    skill: clampPercent(generateNumber(seed + "skill", 48, 86) + personalityBoost),
    mood: clampPercent(generateNumber(seed + "mood", 45, 82) + salaryBoost),
    discipline: clampPercent(generateNumber(seed + "discipline", 42, 88) + (form.personality === "strict" ? 8 : 0)),
    performance: clampPercent(generateNumber(seed + "performance", 46, 84) + Math.round(personalityBoost / 2)),
    trust: clampPercent(generateNumber(seed + "trust", 40, 78) + salaryBoost),
    resignationRisk: clampPercent(generateNumber(seed + "risk", 12, 54) - salaryBoost + (form.personality === "ambitious" ? 8 : 0)),
  };
};

const getTierLabel = (tier: ApplicantTier, language: "id" | "en") => {
  const labels: Record<ApplicantTier, Record<"id" | "en", string>> = {
    common: { id: "Common", en: "Common" },
    standard: { id: "Standard", en: "Standard" },
    strong: { id: "Strong", en: "Strong" },
    rare: { id: "Rare Talent", en: "Rare Talent" },
    elite: { id: "Elite Talent", en: "Elite Talent" },
  };

  return labels[tier][language];
};

const getRiskLabel = (risk: ApplicantRisk, language: "id" | "en") => {
  const labels: Record<ApplicantRisk, Record<"id" | "en", string>> = {
    low: { id: "Rendah", en: "Low" },
    medium: { id: "Sedang", en: "Medium" },
    high: { id: "Tinggi", en: "High" },
  };

  return labels[risk][language];
};

const getStageLabel = (stage: ApplicantStage, language: "id" | "en") => {
  const labels: Record<ApplicantStage, Record<"id" | "en", string>> = {
    applied: { id: "Applied", en: "Applied" },
    screening: { id: "Screening", en: "Screening" },
    interview: { id: "Interview", en: "Interview" },
    offer: { id: "Offer", en: "Offer" },
    "talent-pool": { id: "Talent Pool", en: "Talent Pool" },
  };

  return labels[stage][language];
};

const ApplicantCard = ({ applicant, language }: { applicant: Applicant; language: "id" | "en" }) => {
  const text = texts[language];

  return (
    <article className="rounded-3xl border border-border bg-game-panel-soft p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-primary/25 bg-primary/10 text-primary">
              <UsersRound size={19} />
            </div>
            <div className="min-w-0">
              <h3 className="truncate font-black text-foreground">{applicant.fullName}</h3>
              <p className="truncate text-xs font-semibold text-muted-foreground">{applicant.role[language]} · {applicant.department}</p>
            </div>
          </div>
        </div>
        <GameBadge variant={tierVariant[applicant.tier]}>{getTierLabel(applicant.tier, language)}</GameBadge>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <GameBadge variant={stageVariant[applicant.stage]}>{getStageLabel(applicant.stage, language)}</GameBadge>
        <GameBadge variant={riskVariant[applicant.risk]}>{text.recruitment.risk}: {getRiskLabel(applicant.risk, language)}</GameBadge>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <div className="mb-1 flex justify-between text-xs font-bold text-muted-foreground"><span>{text.recruitment.skill}</span><span>{applicant.skill}%</span></div>
          <ProgressBar value={applicant.skill} variant="energy" />
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs font-bold text-muted-foreground"><span>{text.recruitment.motivation}</span><span>{applicant.motivation}%</span></div>
          <ProgressBar value={applicant.motivation} variant="trust" />
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs font-bold text-muted-foreground"><span>{text.recruitment.discipline}</span><span>{applicant.discipline}%</span></div>
          <ProgressBar value={applicant.discipline} variant="success" />
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs font-bold text-muted-foreground"><span>{text.recruitment.cultureFit}</span><span>{applicant.cultureFit}%</span></div>
          <ProgressBar value={applicant.cultureFit} variant="cash" />
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-game-cash/25 bg-game-cash/10 p-3">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-game-cash">{text.recruitment.salaryExpectation}</p>
        <p className="mt-1 text-xl font-black text-foreground">{formatCurrency(applicant.salaryExpectation)}</p>
      </div>

      <p className="mt-3 text-xs leading-5 text-muted-foreground">{applicant.notes[language]}</p>

      <div className="mt-4 flex flex-wrap gap-2">
        {applicant.tags.map((tag) => (
          <GameBadge key={tag.en} variant="default">{tag[language]}</GameBadge>
        ))}
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        <GameButton className="w-full" variant="secondary"><Search size={15} /> {text.recruitment.interview}</GameButton>
        <GameButton className="w-full" variant="success"><CheckCircle2 size={15} /> {text.recruitment.hire}</GameButton>
        <GameButton className="w-full" variant="ghost"><XCircle size={15} /> {text.recruitment.reject}</GameButton>
      </div>
    </article>
  );
};

const RecruitmentContainer = () => {
  const language = useSettingStore((state) => state.language);
  const stats = useGameStore((state) => state.stats);
  const text = texts[language];
  const calendar = buildGameCalendarDisplay(stats, language);
  const [isJobOpen, setIsJobOpen] = useState(true);
  const [form, setForm] = useState({
    fullName: "Raka Pratama",
    nickname: "Raka",
    department: "Finance" as CustomEmployeePreview["department"],
    role: "Payroll Staff",
    startingSalary: "5200000",
    personality: "calm",
  });

  const generatedEmployee = useMemo(() => buildCustomEmployeePreview(form), [form]);

  const applicantsToShow = isJobOpen ? mockApplicants : mockApplicants.slice(0, 1);

  const handleFormChange = (key: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }) as typeof current);
  };

  return (
    <GameShell>
      <div className="space-y-6">
        <section className="overflow-hidden rounded-3xl border border-border bg-game-panel/80 p-6 shadow-sm backdrop-blur-xl lg:p-8">
          <div className="flex flex-col justify-between gap-6 xl:flex-row xl:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">Recruitment Center · {calendar.weekday}</p>
              <h1 className="mt-3 text-3xl font-black tracking-tight text-foreground sm:text-4xl lg:text-5xl">{text.recruitment.header}</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">{text.recruitment.subheader}</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-game-energy/25 bg-game-energy/10 px-4 py-3 text-game-energy">
                <p className="text-xs font-bold uppercase tracking-[0.2em]">{text.recruitment.recruitmentCredits}</p>
                <p className="mt-1 text-2xl font-black text-foreground">{stats.recruitmentCredits}</p>
              </div>
              <div className="rounded-2xl border border-game-trust/25 bg-game-trust/10 px-4 py-3 text-game-trust">
                <p className="text-xs font-bold uppercase tracking-[0.2em]">{text.recruitment.hiringAttractiveness}</p>
                <p className="mt-1 text-2xl font-black text-foreground">{mockRecruitmentOverview.companyPopularity}%</p>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <GameStatCard helper={text.recruitment.openPositionsHelper} icon={<BriefcaseBusiness size={22} />} label={text.recruitment.openPositions} tone="energy" value={mockRecruitmentOverview.openPositions} />
          <GameStatCard helper={text.recruitment.applicantQualityHelper} icon={<BadgeCheck size={22} />} label={text.recruitment.applicantQuality} tone="trust" value={`${mockRecruitmentOverview.applicantQuality}%`} />
          <GameStatCard helper={text.recruitment.companyPopularityHelper} icon={<TrendingUp size={22} />} label={text.recruitment.companyPopularity} tone="trust" value={`${mockRecruitmentOverview.companyPopularity}%`} />
          <GameStatCard helper={text.recruitment.pendingInterviewsHelper} icon={<Search size={22} />} label={text.recruitment.pendingInterviews} tone="risk" value={mockRecruitmentOverview.pendingInterviews} />
          <GameStatCard helper={text.recruitment.salaryCompetitivenessHelper} icon={<Handshake size={22} />} label={text.recruitment.salaryCompetitiveness} tone="cash" value={`${mockRecruitmentOverview.salaryCompetitiveness}%`} />
        </section>

        <section className="grid min-w-0 gap-6 2xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div className="min-w-0 space-y-6">
            <section className="rounded-3xl border border-border bg-game-panel/85 p-4 shadow-sm backdrop-blur-xl sm:p-5">
              <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Manual Employee</p>
                  <h2 className="mt-1 text-2xl font-black text-foreground">{text.recruitment.addCustomEmployee}</h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{text.recruitment.addCustomEmployeeDescription}</p>
                </div>
                <GameBadge variant="energy"><UserPlus size={14} /> {text.recruitment.aiEmployeePreview}</GameBadge>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-2 text-sm font-bold text-muted-foreground">
                  {text.recruitment.fullName}
                  <input className={inputClassName} value={form.fullName} onChange={(event) => handleFormChange("fullName", event.target.value)} />
                </label>
                <label className="space-y-2 text-sm font-bold text-muted-foreground">
                  {text.recruitment.nickname}
                  <input className={inputClassName} value={form.nickname} onChange={(event) => handleFormChange("nickname", event.target.value)} />
                </label>
                <label className="space-y-2 text-sm font-bold text-muted-foreground">
                  {text.recruitment.department}
                  <select className={inputClassName} value={form.department} onChange={(event) => handleFormChange("department", event.target.value)}>
                    <option value="Finance">Finance</option>
                    <option value="Operations">Operations</option>
                    <option value="Sales">Sales</option>
                    <option value="Creative">Creative</option>
                    <option value="HR">HR</option>
                  </select>
                </label>
                <label className="space-y-2 text-sm font-bold text-muted-foreground">
                  {text.recruitment.role}
                  <input className={inputClassName} value={form.role} onChange={(event) => handleFormChange("role", event.target.value)} />
                </label>
                <label className="space-y-2 text-sm font-bold text-muted-foreground">
                  {text.recruitment.startingSalary}
                  <input className={inputClassName} inputMode="numeric" value={form.startingSalary} onChange={(event) => handleFormChange("startingSalary", event.target.value.replace(/[^0-9]/g, ""))} />
                </label>
                <label className="space-y-2 text-sm font-bold text-muted-foreground">
                  {text.recruitment.personalityHint}
                  <select className={inputClassName} value={form.personality} onChange={(event) => handleFormChange("personality", event.target.value)}>
                    <option value="calm">{text.recruitment.personalityCalm}</option>
                    <option value="ambitious">{text.recruitment.personalityAmbitious}</option>
                    <option value="strict">{text.recruitment.personalityStrict}</option>
                    <option value="social">{text.recruitment.personalitySocial}</option>
                  </select>
                </label>
              </div>

              <div className="mt-5 rounded-3xl border border-primary/25 bg-primary/10 p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">{text.recruitment.generatedStats}</p>
                    <h3 className="mt-1 text-2xl font-black text-foreground">{generatedEmployee.fullName}</h3>
                    <p className="text-sm font-semibold text-muted-foreground">{generatedEmployee.role} · {generatedEmployee.department}</p>
                  </div>
                  <GameBadge variant={generatedEmployee.resignationRisk >= 45 ? "warning" : "success"}>{text.recruitment.resignationRisk}: {generatedEmployee.resignationRisk}%</GameBadge>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div><div className="mb-1 flex justify-between text-xs font-bold text-muted-foreground"><span>{text.recruitment.skill}</span><span>{generatedEmployee.skill}%</span></div><ProgressBar value={generatedEmployee.skill} variant="energy" /></div>
                  <div><div className="mb-1 flex justify-between text-xs font-bold text-muted-foreground"><span>{text.recruitment.mood}</span><span>{generatedEmployee.mood}%</span></div><ProgressBar value={generatedEmployee.mood} variant="trust" /></div>
                  <div><div className="mb-1 flex justify-between text-xs font-bold text-muted-foreground"><span>{text.recruitment.discipline}</span><span>{generatedEmployee.discipline}%</span></div><ProgressBar value={generatedEmployee.discipline} variant="success" /></div>
                  <div><div className="mb-1 flex justify-between text-xs font-bold text-muted-foreground"><span>{text.recruitment.performance}</span><span>{generatedEmployee.performance}%</span></div><ProgressBar value={generatedEmployee.performance} variant="cash" /></div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <GameBadge variant="cash">{text.recruitment.startingSalary}: {formatCurrency(generatedEmployee.startingSalary)}</GameBadge>
                  <GameBadge variant="trust">{text.stats.employeeTrust}: {generatedEmployee.trust}%</GameBadge>
                  <GameBadge variant="default">{text.recruitment.dummyGenerated}</GameBadge>
                </div>

                <GameButton className="mt-4 w-full" variant="primary"><UserPlus size={16} /> {text.recruitment.createEmployee}</GameButton>
              </div>
            </section>

            <section className="rounded-3xl border border-border bg-game-panel/85 p-4 shadow-sm backdrop-blur-xl sm:p-5">
              <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Hiring Campaign</p>
                  <h2 className="mt-1 text-2xl font-black text-foreground">{text.recruitment.openJobPosition}</h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{text.recruitment.openJobPositionDescription}</p>
                </div>
                <GameButton variant={isJobOpen ? "success" : "secondary"} onClick={() => setIsJobOpen((value) => !value)}>
                  {isJobOpen ? <CheckCircle2 size={16} /> : <BriefcaseBusiness size={16} />}
                  {isJobOpen ? text.recruitment.openActive : text.recruitment.activateOpening}
                </GameButton>
              </div>

              <div className="space-y-3">
                {mockJobOpenings.map((job) => (
                  <article key={job.id} className="rounded-2xl border border-border bg-game-panel-soft p-4">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div>
                        <h3 className="font-black text-foreground">{job.position[language]}</h3>
                        <p className="mt-1 text-xs font-semibold text-muted-foreground">{job.department} · {formatCurrency(job.salaryMin)} - {formatCurrency(job.salaryMax)}</p>
                      </div>
                      <GameBadge variant={job.urgency === "high" ? "risk" : job.urgency === "medium" ? "warning" : "success"}>{text.recruitment.urgency}: {job.urgency}</GameBadge>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                      <div className="rounded-xl border border-border bg-game-panel p-3"><p className="font-bold text-muted-foreground">{text.recruitment.applicants}</p><p className="mt-1 text-lg font-black text-foreground">{job.applicants}</p></div>
                      <div className="rounded-xl border border-border bg-game-panel p-3"><p className="font-bold text-muted-foreground">{text.recruitment.daysOpen}</p><p className="mt-1 text-lg font-black text-foreground">{job.daysOpen}</p></div>
                      <div className="rounded-xl border border-border bg-game-panel p-3"><p className="font-bold text-muted-foreground">{text.recruitment.hiringStyle}</p><p className="mt-1 text-sm font-black capitalize text-foreground">{job.hiringStyle.replace("-", " ")}</p></div>
                      <div className="rounded-xl border border-border bg-game-panel p-3"><p className="font-bold text-muted-foreground">{text.recruitment.status}</p><p className="mt-1 text-sm font-black text-game-success">{isJobOpen ? text.recruitment.openActive : text.recruitment.paused}</p></div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>

          <div className="min-w-0 space-y-6">
            <section className="rounded-3xl border border-border bg-game-panel/85 p-4 shadow-sm backdrop-blur-xl sm:p-5">
              <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Applicant Generator</p>
                  <h2 className="mt-1 text-2xl font-black text-foreground">{text.recruitment.companyAttractiveness}</h2>
                </div>
                <GameBadge variant="trust"><Gauge size={14} /> {text.recruitment.forecast}: Strong</GameBadge>
              </div>

              <div className="grid gap-3 md:grid-cols-3 2xl:grid-cols-1">
                {recruitmentQualityForecast.map((item) => (
                  <article key={item.id} className="rounded-2xl border border-border bg-game-panel-soft p-4">
                    <div className="mb-2 flex justify-between text-xs font-bold text-muted-foreground">
                      <span>{item.label[language]}</span>
                      <span>{item.value}%</span>
                    </div>
                    <ProgressBar value={item.value} variant={item.value >= 70 ? "success" : "warning"} />
                    <p className="mt-3 text-xs leading-5 text-muted-foreground">{item.description[language]}</p>
                  </article>
                ))}
              </div>
            </section>

            <section className="rounded-3xl border border-border bg-game-panel/85 p-4 shadow-sm backdrop-blur-xl sm:p-5">
              <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Applicant Pool</p>
                  <h2 className="mt-1 text-2xl font-black text-foreground">{text.recruitment.applicantPool}</h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{isJobOpen ? text.recruitment.applicantPoolDescription : text.recruitment.applicantPoolPaused}</p>
                </div>
                <GameBadge variant={isJobOpen ? "success" : "warning"}>{isJobOpen ? text.recruitment.openActive : text.recruitment.paused}</GameBadge>
              </div>

              <div className="space-y-4">
                {applicantsToShow.map((applicant) => (
                  <ApplicantCard key={applicant.id} applicant={applicant} language={language} />
                ))}
              </div>
            </section>

            <section className="rounded-3xl border border-game-warning/25 bg-game-warning/10 p-4 text-game-warning shadow-sm backdrop-blur-xl sm:p-5">
              <div className="flex items-start gap-3">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-game-warning/30 bg-game-warning/10">
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h2 className="font-black text-foreground">{text.recruitment.dummyOnly}</h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{text.recruitment.dummyOnlyDescription}</p>
                </div>
              </div>
            </section>
          </div>
        </section>
      </div>
    </GameShell>
  );
};

export default RecruitmentContainer;
