"use client";

import { AlertTriangle, CalendarClock, CheckCircle2, ClipboardList, Clock, FileClock, ShieldAlert, UserCheck, UserX } from "lucide-react";
import GameShell from "@/Components/GameShell";
import GameStatCard from "@/Components/GameStatCard";
import GameBadge from "@/Components/GameBadge";
import GameButton from "@/Components/GameButton";
import ProgressBar from "@/Components/ProgressBar";
import { texts } from "@/Configs/Text";
import { mockAttendanceSummary } from "@/Data/mockGameState";
import { mockAttendanceAuditLogs, mockAttendanceRecords, mockCorrectionRequests } from "@/Data/mockAttendance";
import { useGameStore } from "@/Stores/useGameStore";
import { useSettingStore } from "@/Stores/useSettingStore";
import { buildGameCalendarDisplay } from "@/Utils/gameCalendar";
import type { AttendanceRecordStatus } from "@/Types/attendance";

const statusVariant: Record<AttendanceRecordStatus, "success" | "warning" | "risk" | "energy" | "default"> = {
  present: "success",
  late: "warning",
  absent: "risk",
  "early-out": "energy",
  leave: "default",
};

const getStatusLabel = (status: AttendanceRecordStatus, language: "id" | "en") => {
  const labels: Record<AttendanceRecordStatus, Record<"id" | "en", string>> = {
    present: { id: "Hadir", en: "Present" },
    late: { id: "Terlambat", en: "Late" },
    absent: { id: "Absen", en: "Absent" },
    "early-out": { id: "Pulang Cepat", en: "Early Out" },
    leave: { id: "Izin", en: "Leave" },
  };

  return labels[status][language];
};

const TimeManagementContainer = () => {
  const language = useSettingStore((state) => state.language);
  const stats = useGameStore((state) => state.stats);
  const text = texts[language];
  const calendar = buildGameCalendarDisplay(stats, language);
  const totalEmployees = mockAttendanceSummary.present + mockAttendanceSummary.late + mockAttendanceSummary.absent + mockAttendanceSummary.earlyOut;
  const attendanceRate = Math.round((mockAttendanceSummary.present / totalEmployees) * 100);

  return (
    <GameShell>
      <div className="space-y-6">
        <section className="overflow-hidden rounded-3xl border border-border bg-game-panel/80 p-6 shadow-sm backdrop-blur-xl lg:p-8">
          <div className="flex flex-col justify-between gap-6 xl:flex-row xl:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">Attendance Control · {calendar.weekday}</p>
              <h1 className="mt-3 text-3xl font-black tracking-tight text-foreground sm:text-4xl lg:text-5xl">{text.timeManagement.header}</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">{text.timeManagement.subheader}</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-game-energy/25 bg-game-energy/10 px-4 py-3 text-game-energy">
                <p className="text-xs font-bold uppercase tracking-[0.2em]">{text.calendar.yearPrefix}{calendar.gameYear}</p>
                <p className="mt-1 text-2xl font-black text-foreground">{calendar.date}</p>
              </div>
              <div className="rounded-2xl border border-primary/25 bg-primary/10 px-4 py-3 text-primary">
                <p className="text-xs font-bold uppercase tracking-[0.2em]">{text.timeManagement.overview}</p>
                <p className="mt-1 text-2xl font-black text-foreground">{attendanceRate}% OK</p>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <GameStatCard helper="Ready for payroll preview" icon={<UserCheck size={22} />} label={text.dashboard.present} tone="trust" value={mockAttendanceSummary.present} />
          <GameStatCard helper="Needs HR attention" icon={<Clock size={22} />} label={text.dashboard.late} tone="energy" value={mockAttendanceSummary.late} />
          <GameStatCard helper="High impact to workload" icon={<UserX size={22} />} label={text.dashboard.absent} tone="risk" value={mockAttendanceSummary.absent} />
          <GameStatCard helper="Review reason before payout" icon={<FileClock size={22} />} label={text.dashboard.earlyOut} tone="exp" value={mockAttendanceSummary.earlyOut} />
        </section>

        <section className="grid min-w-0 gap-6 2xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.65fr)]">
          <div className="min-w-0 rounded-3xl border border-border bg-game-panel/85 p-4 shadow-sm backdrop-blur-xl sm:p-5">
            <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Daily Attendance</p>
                <h2 className="mt-1 text-2xl font-black text-foreground">{text.timeManagement.attendanceBoard}</h2>
              </div>
              <GameBadge variant="energy"><CalendarClock size={14} /> {text.common.day} {stats.currentDay}</GameBadge>
            </div>

            <div className="space-y-3 md:hidden">
              {mockAttendanceRecords.map((record) => (
                <article key={record.id} className="rounded-2xl border border-border bg-game-panel-soft p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-black text-foreground">{record.employeeName}</h3>
                      <p className="mt-1 truncate text-xs text-muted-foreground">{record.department}</p>
                    </div>
                    <GameBadge variant={statusVariant[record.status]}>{getStatusLabel(record.status, language)}</GameBadge>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl border border-border bg-game-panel px-3 py-2">
                      <p className="font-bold text-muted-foreground">{text.timeManagement.clockIn}</p>
                      <p className="mt-1 font-black text-foreground">{record.clockIn}</p>
                    </div>
                    <div className="rounded-xl border border-border bg-game-panel px-3 py-2">
                      <p className="font-bold text-muted-foreground">{text.timeManagement.clockOut}</p>
                      <p className="mt-1 font-black text-foreground">{record.clockOut}</p>
                    </div>
                    <div className="rounded-xl border border-border bg-game-panel px-3 py-2">
                      <p className="font-bold text-muted-foreground">{text.timeManagement.workHours}</p>
                      <p className="mt-1 font-black text-foreground">{record.workHours}h</p>
                    </div>
                    <div className="rounded-xl border border-border bg-game-panel px-3 py-2">
                      <p className="font-bold text-muted-foreground">{text.timeManagement.risk}</p>
                      <div className="mt-2">
                        <ProgressBar value={record.riskScore} variant={record.riskScore >= 55 ? "risk" : record.riskScore >= 35 ? "warning" : "success"} />
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 rounded-xl border border-border bg-game-panel px-3 py-2 text-xs leading-5 text-muted-foreground">{record.note[language]}</p>
                </article>
              ))}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[920px] border-separate border-spacing-y-3 text-left text-sm">
                <thead>
                  <tr className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                    <th className="px-3 py-2">{text.timeManagement.employee}</th>
                    <th className="px-3 py-2">{text.timeManagement.department}</th>
                    <th className="px-3 py-2">{text.timeManagement.status}</th>
                    <th className="px-3 py-2">{text.timeManagement.clockIn}</th>
                    <th className="px-3 py-2">{text.timeManagement.clockOut}</th>
                    <th className="px-3 py-2">{text.timeManagement.workHours}</th>
                    <th className="px-3 py-2">{text.timeManagement.risk}</th>
                    <th className="px-3 py-2">{text.timeManagement.note}</th>
                  </tr>
                </thead>
                <tbody>
                  {mockAttendanceRecords.map((record) => (
                    <tr key={record.id} className="rounded-2xl bg-game-panel-soft">
                      <td className="rounded-l-2xl border-y border-l border-border px-3 py-4 font-black text-foreground">{record.employeeName}</td>
                      <td className="border-y border-border px-3 py-4 text-muted-foreground">{record.department}</td>
                      <td className="border-y border-border px-3 py-4">
                        <GameBadge variant={statusVariant[record.status]}>{getStatusLabel(record.status, language)}</GameBadge>
                      </td>
                      <td className="border-y border-border px-3 py-4 text-foreground">{record.clockIn}</td>
                      <td className="border-y border-border px-3 py-4 text-foreground">{record.clockOut}</td>
                      <td className="border-y border-border px-3 py-4 text-foreground">{record.workHours}h</td>
                      <td className="border-y border-border px-3 py-4">
                        <div className="w-28">
                          <div className="mb-1 flex justify-between text-xs font-bold text-muted-foreground">
                            <span>{record.riskScore}%</span>
                          </div>
                          <ProgressBar value={record.riskScore} variant={record.riskScore >= 55 ? "risk" : record.riskScore >= 35 ? "warning" : "success"} />
                        </div>
                      </td>
                      <td className="rounded-r-2xl border-y border-r border-border px-3 py-4 text-xs leading-5 text-muted-foreground">{record.note[language]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <aside className="min-w-0 space-y-6">
            <section className="min-w-0 rounded-3xl border border-border bg-game-panel/85 p-4 shadow-sm backdrop-blur-xl sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">HR Queue</p>
                  <h2 className="mt-1 text-xl font-black text-foreground">{text.timeManagement.correctionRequests}</h2>
                </div>
                <div className="grid h-11 w-11 place-items-center rounded-2xl border border-game-warning/25 bg-game-warning/10 text-game-warning">
                  <ShieldAlert size={20} />
                </div>
              </div>

              <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
                {mockCorrectionRequests.map((request) => (
                  <article key={request.id} className="rounded-2xl border border-border bg-game-panel-soft p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-black text-foreground">{request.employeeName}</h3>
                        <p className="mt-1 text-xs text-muted-foreground">{request.requestType[language]} · {request.submittedAt}</p>
                      </div>
                      <GameBadge variant={request.risk === "high" ? "risk" : request.risk === "medium" ? "warning" : "success"}>{request.risk.toUpperCase()}</GameBadge>
                    </div>
                    <p className="mt-3 text-xs leading-5 text-muted-foreground">{request.reason[language]}</p>
                    <div className="mt-4 grid gap-2 sm:grid-cols-2">
                      <GameButton variant="secondary"><CheckCircle2 size={15} /> {text.timeManagement.approve}</GameButton>
                      <GameButton variant="ghost"><AlertTriangle size={15} /> {text.timeManagement.review}</GameButton>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className="min-w-0 rounded-3xl border border-border bg-game-panel/85 p-4 shadow-sm backdrop-blur-xl sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">System Trace</p>
                  <h2 className="mt-1 text-xl font-black text-foreground">{text.timeManagement.auditLog}</h2>
                </div>
                <div className="grid h-11 w-11 place-items-center rounded-2xl border border-game-energy/25 bg-game-energy/10 text-game-energy">
                  <ClipboardList size={20} />
                </div>
              </div>

              <div className="max-h-[360px] space-y-3 overflow-y-auto pr-1">
                {mockAttendanceAuditLogs.map((log) => (
                  <article key={log.id} className="rounded-2xl border border-border bg-game-panel-soft p-4">
                    <div className="flex gap-3">
                      <GameBadge variant="default">{log.time}</GameBadge>
                      <div className="min-w-0">
                        <h3 className="font-black text-foreground">{log.title[language]}</h3>
                        <p className="mt-1 text-xs leading-5 text-muted-foreground">{log.description[language]}</p>
                      </div>
                    </div>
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

export default TimeManagementContainer;
