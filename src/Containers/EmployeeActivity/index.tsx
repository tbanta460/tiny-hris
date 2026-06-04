"use client";

import { Activity, AlertTriangle, Brain, BriefcaseBusiness, HeartPulse, MessageSquareText, SmilePlus, TrendingUp, UsersRound } from "lucide-react";
import GameShell from "@/Components/GameShell";
import GameStatCard from "@/Components/GameStatCard";
import GameBadge from "@/Components/GameBadge";
import GameButton from "@/Components/GameButton";
import ProgressBar from "@/Components/ProgressBar";
import { texts } from "@/Configs/Text";
import { mockEmployeeActivities, mockEmployeeRequests, mockEmployees } from "@/Data/mockEmployees";
import { useGameStore } from "@/Stores/useGameStore";
import { useSettingStore } from "@/Stores/useSettingStore";
import { buildGameCalendarDisplay } from "@/Utils/gameCalendar";
import type { EmployeeStatus } from "@/Types/employee";

const getAverage = (values: number[]) => Math.round(values.reduce((total, value) => total + value, 0) / values.length);

const getStatusLabel = (status: EmployeeStatus, language: "id" | "en") => {
  const labels: Record<EmployeeStatus, Record<"id" | "en", string>> = {
    "on-time": { id: "Tepat Waktu", en: "On Time" },
    late: { id: "Terlambat", en: "Late" },
    absent: { id: "Absen", en: "Absent" },
    working: { id: "Bekerja", en: "Working" },
    leave: { id: "Izin", en: "Leave" },
    break: { id: "Istirahat", en: "Break" },
    focus: { id: "Fokus", en: "Focus" },
  };

  return labels[status][language];
};

const getStatusVariant = (status: EmployeeStatus): "success" | "warning" | "risk" | "energy" | "default" => {
  if (status === "working" || status === "on-time" || status === "focus") return "success";
  if (status === "late" || status === "break") return "warning";
  if (status === "absent") return "risk";
  return "default";
};

const EmployeeActivityContainer = () => {
  const language = useSettingStore((state) => state.language);
  const stats = useGameStore((state) => state.stats);
  const text = texts[language];
  const calendar = buildGameCalendarDisplay(stats, language);

  const teamMood = getAverage(mockEmployees.map((employee) => employee.mood));
  const productivity = getAverage(mockEmployees.map((employee) => employee.performance));
  const discipline = getAverage(mockEmployees.map((employee) => employee.discipline));
  const officeTension = getAverage(mockEmployees.map((employee) => employee.resentment));
  const highRiskCount = mockEmployees.filter((employee) => employee.resignationRisk >= 50).length;

  return (
    <GameShell>
      <div className="space-y-6">
        <section className="overflow-hidden rounded-3xl border border-border bg-game-panel/80 p-6 shadow-sm backdrop-blur-xl lg:p-8">
          <div className="flex flex-col justify-between gap-6 xl:flex-row xl:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">People Simulation · {calendar.weekday}</p>
              <h1 className="mt-3 text-3xl font-black tracking-tight text-foreground sm:text-4xl lg:text-5xl">{text.employeeActivity.header}</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">{text.employeeActivity.subheader}</p>
            </div>

            <div className="rounded-2xl border border-game-risk/25 bg-game-risk/10 px-4 py-3 text-game-risk">
              <p className="text-xs font-bold uppercase tracking-[0.2em]">{text.employeeActivity.watchlist}</p>
              <p className="mt-1 text-2xl font-black text-foreground">{highRiskCount} {language === "id" ? "Karyawan" : "Employees"}</p>
            </div>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <GameStatCard helper={text.employeeActivity.stable} icon={<SmilePlus size={22} />} label={text.stats.teamMood} tone="trust" value={`${teamMood}%`} />
          <GameStatCard helper="Task output index" icon={<TrendingUp size={22} />} label={text.stats.productivity} tone="energy" value={`${productivity}%`} />
          <GameStatCard helper="Attendance behavior" icon={<Brain size={22} />} label={text.stats.discipline} tone="default" value={`${discipline}%`} />
          <GameStatCard helper={text.employeeActivity.highWorkload} icon={<HeartPulse size={22} />} label={text.stats.officeTension} tone={officeTension >= 45 ? "risk" : "exp"} value={`${officeTension}%`} />
        </section>

        <section className="grid gap-6 2xl:grid-cols-[1.25fr_0.75fr]">
          <div className="space-y-6">
            <section className="rounded-3xl border border-border bg-game-panel/85 p-5 shadow-sm backdrop-blur-xl">
              <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Team Board</p>
                  <h2 className="mt-1 text-2xl font-black text-foreground">{text.employeeActivity.employeeCards}</h2>
                </div>
                <GameBadge variant="energy"><UsersRound size={14} /> {mockEmployees.length} Employees</GameBadge>
              </div>

              <div className="grid gap-4 xl:grid-cols-2">
                {mockEmployees.map((employee) => {
                  const riskVariant = employee.resignationRisk >= 60 ? "risk" : employee.resignationRisk >= 35 ? "warning" : "success";

                  return (
                    <article key={employee.id} className="rounded-3xl border border-border bg-game-panel-soft p-5">
                      <div className="flex items-start gap-4">
                        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-primary/25 bg-primary/10 text-base font-black text-primary">
                          {employee.avatar}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <h3 className="text-lg font-black text-foreground">{employee.name}</h3>
                              <p className="mt-1 text-xs text-muted-foreground">{employee.role[language]} · {employee.department} · {text.common.level} {employee.level}</p>
                            </div>
                            <GameBadge variant={getStatusVariant(employee.status)}>{getStatusLabel(employee.status, language)}</GameBadge>
                          </div>

                          <div className="mt-5 grid gap-3 sm:grid-cols-2">
                            <div>
                              <div className="mb-1 flex justify-between text-xs font-bold text-muted-foreground">
                                <span>{text.employeeActivity.mood}</span><span>{employee.mood}%</span>
                              </div>
                              <ProgressBar value={employee.mood} variant="trust" />
                            </div>
                            <div>
                              <div className="mb-1 flex justify-between text-xs font-bold text-muted-foreground">
                                <span>{text.employeeActivity.performance}</span><span>{employee.performance}%</span>
                              </div>
                              <ProgressBar value={employee.performance} variant="energy" />
                            </div>
                            <div>
                              <div className="mb-1 flex justify-between text-xs font-bold text-muted-foreground">
                                <span>{text.employeeActivity.discipline}</span><span>{employee.discipline}%</span>
                              </div>
                              <ProgressBar value={employee.discipline} variant="success" />
                            </div>
                            <div>
                              <div className="mb-1 flex justify-between text-xs font-bold text-muted-foreground">
                                <span>{text.employeeActivity.resignationRisk}</span><span>{employee.resignationRisk}%</span>
                              </div>
                              <ProgressBar value={employee.resignationRisk} variant={riskVariant} />
                            </div>
                          </div>

                          <div className="mt-5 flex flex-wrap gap-2">
                            <GameButton variant="secondary"><MessageSquareText size={15} /> {text.employeeActivity.talk}</GameButton>
                            <GameButton variant="ghost"><Activity size={15} /> {text.employeeActivity.monitor}</GameButton>
                            {employee.resignationRisk >= 50 ? <GameBadge variant="risk"><AlertTriangle size={13} /> {text.employeeActivity.mediumRisk}</GameBadge> : null}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>

          <aside className="space-y-6">
            <section className="rounded-3xl border border-border bg-game-panel/85 p-5 shadow-sm backdrop-blur-xl">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Live Office Feed</p>
                  <h2 className="mt-1 text-xl font-black text-foreground">{text.employeeActivity.activityFeed}</h2>
                </div>
                <div className="grid h-11 w-11 place-items-center rounded-2xl border border-game-energy/25 bg-game-energy/10 text-game-energy">
                  <Activity size={20} />
                </div>
              </div>

              <div className="space-y-3">
                {mockEmployeeActivities.map((activity) => (
                  <article key={activity.id} className="rounded-2xl border border-border bg-game-panel-soft p-4">
                    <div className="flex gap-3">
                      <GameBadge variant={activity.tone}>{activity.time}</GameBadge>
                      <div>
                        <h3 className="font-black text-foreground">{activity.title[language]}</h3>
                        <p className="mt-1 text-xs font-bold text-muted-foreground">{activity.employeeName}</p>
                        <p className="mt-2 text-xs leading-5 text-muted-foreground">{activity.description[language]}</p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className="rounded-3xl border border-border bg-game-panel/85 p-5 shadow-sm backdrop-blur-xl">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Decision Queue</p>
                  <h2 className="mt-1 text-xl font-black text-foreground">{text.employeeActivity.priorityRequests}</h2>
                </div>
                <div className="grid h-11 w-11 place-items-center rounded-2xl border border-game-warning/25 bg-game-warning/10 text-game-warning">
                  <BriefcaseBusiness size={20} />
                </div>
              </div>

              <div className="space-y-3">
                {mockEmployeeRequests.map((request) => (
                  <article key={request.id} className="rounded-2xl border border-border bg-game-panel-soft p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-black text-foreground">{request.title[language]}</h3>
                        <p className="mt-1 text-xs font-bold text-muted-foreground">{request.employeeName}</p>
                      </div>
                      <GameBadge variant={request.urgency === "high" ? "risk" : request.urgency === "medium" ? "warning" : "success"}>{request.urgency.toUpperCase()}</GameBadge>
                    </div>
                    <p className="mt-3 text-xs leading-5 text-muted-foreground">{request.description[language]}</p>
                    <div className="mt-4 rounded-xl border border-border bg-game-panel p-3 text-xs font-bold text-muted-foreground">
                      {request.impactPreview[language]}
                    </div>
                    <GameButton className="mt-4 w-full" variant="secondary"><MessageSquareText size={15} /> {text.employeeActivity.reviewRequest}</GameButton>
                  </article>
                ))}
              </div>
            </section>
          </aside>
        </section>
      </div>
    </GameShell>
  );
};

export default EmployeeActivityContainer;
