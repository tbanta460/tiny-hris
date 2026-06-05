"use client";

import {
  CalendarCheck,
  Clock3,
  LogIn,
  LogOut,
  TimerOff,
} from "lucide-react";

import { texts } from "@/Configs/Text";
import { useSettingStore } from "@/Stores/useSettingStore";
import type { EmployeeDetail } from "@/Types/employeeDetail";

import {
  formatDate,
  getStatusTone,
} from "./employeeDetailHelpers";

type EmployeeAttendanceTabProps = {
  employee: EmployeeDetail;
};

const EmployeeAttendanceTab = ({
  employee,
}: EmployeeAttendanceTabProps) => {
  const language = useSettingStore((state) => state.language);
  const text = texts[language];

  const totalAttendance = employee.attendanceHistory.length;

  const presentCount = employee.attendanceHistory.filter(
    (attendance) => attendance.status === "present",
  ).length;

  const lateCount = employee.attendanceHistory.filter(
    (attendance) => attendance.status === "late",
  ).length;

  const absentCount = employee.attendanceHistory.filter(
    (attendance) => attendance.status === "absent",
  ).length;

  const leaveCount = employee.attendanceHistory.filter(
    (attendance) => attendance.status === "leave",
  ).length;

  return (
    <div className="min-w-0 space-y-5">
      {/* ATTENDANCE SUMMARY */}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <SummaryCard
          icon={<CalendarCheck className="size-5 text-primary" />}
          label={text.employeeDetail.attendance.summary.total}
          value={totalAttendance}
        />

        <SummaryCard
          icon={<LogIn className="size-5 text-game-trust" />}
          label={text.employeeDetail.attendance.statuses.present}
          value={presentCount}
        />

        <SummaryCard
          icon={<Clock3 className="size-5 text-game-warning" />}
          label={text.employeeDetail.attendance.statuses.late}
          value={lateCount}
        />

        <SummaryCard
          icon={<TimerOff className="size-5 text-game-risk" />}
          label={text.employeeDetail.attendance.statuses.absent}
          value={absentCount}
        />

        <SummaryCard
          icon={<LogOut className="size-5 text-game-energy" />}
          label={text.employeeDetail.attendance.statuses.leave}
          value={leaveCount}
        />
      </section>

      {/* ATTENDANCE HISTORY */}
      <section className="min-w-0 rounded-2xl border border-border bg-game-panel p-5">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            {text.employeeDetail.attendance.title}
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            {text.employeeDetail.attendance.description}
          </p>
        </div>

        {employee.attendanceHistory.length > 0 ? (
          <>
            {/* MOBILE CARDS */}
            <div className="mt-5 max-h-[620px] space-y-3 overflow-y-auto pr-1 md:hidden">
              {employee.attendanceHistory.map((attendance) => (
                <article
                  key={attendance.id}
                  className="rounded-xl border border-border bg-game-panel-soft p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground">
                        {formatDate(attendance.date, language)}
                      </p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        {text.employeeDetail.attendance.labels.record}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusTone(
                        attendance.status,
                      )}`}
                    >
                      {
                        text.employeeDetail.attendance.statuses[
                          attendance.status
                        ]
                      }
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <AttendanceValue
                      label={text.employeeDetail.attendance.labels.clockIn}
                      value={
                        attendance.clockIn ??
                        text.employeeDetail.attendance.labels.notAvailable
                      }
                    />

                    <AttendanceValue
                      label={text.employeeDetail.attendance.labels.clockOut}
                      value={
                        attendance.clockOut ??
                        text.employeeDetail.attendance.labels.notAvailable
                      }
                    />

                    <AttendanceValue
                      label={text.employeeDetail.attendance.labels.lateMinutes}
                      value={
                        attendance.lateMinutes
                          ? `${attendance.lateMinutes} ${text.employeeDetail.attendance.labels.minutes}`
                          : "-"
                      }
                      danger={Boolean(attendance.lateMinutes)}
                    />

                    <AttendanceValue
                      label={text.employeeDetail.attendance.labels.status}
                      value={
                        text.employeeDetail.attendance.statuses[
                          attendance.status
                        ]
                      }
                    />
                  </div>
                </article>
              ))}
            </div>

            {/* DESKTOP TABLE */}
            <div className="mt-5 hidden max-h-[620px] overflow-auto md:block">
              <table className="w-full min-w-[760px] border-separate border-spacing-0">
                <thead className="sticky top-0 z-10 bg-game-panel">
                  <tr>
                    <TableHeader>
                      {text.employeeDetail.attendance.labels.date}
                    </TableHeader>

                    <TableHeader>
                      {text.employeeDetail.attendance.labels.clockIn}
                    </TableHeader>

                    <TableHeader>
                      {text.employeeDetail.attendance.labels.clockOut}
                    </TableHeader>

                    <TableHeader>
                      {text.employeeDetail.attendance.labels.status}
                    </TableHeader>

                    <TableHeader align="right">
                      {text.employeeDetail.attendance.labels.lateMinutes}
                    </TableHeader>
                  </tr>
                </thead>

                <tbody>
                  {employee.attendanceHistory.map((attendance) => (
                    <tr key={attendance.id}>
                      <TableCell>
                        <span className="font-medium text-foreground">
                          {formatDate(attendance.date, language)}
                        </span>
                      </TableCell>

                      <TableCell>
                        {attendance.clockIn ??
                          text.employeeDetail.attendance.labels.notAvailable}
                      </TableCell>

                      <TableCell>
                        {attendance.clockOut ??
                          text.employeeDetail.attendance.labels.notAvailable}
                      </TableCell>

                      <TableCell>
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusTone(
                            attendance.status,
                          )}`}
                        >
                          {
                            text.employeeDetail.attendance.statuses[
                              attendance.status
                            ]
                          }
                        </span>
                      </TableCell>

                      <TableCell align="right">
                        <span
                          className={
                            attendance.lateMinutes
                              ? "font-semibold text-game-risk"
                              : "text-muted-foreground"
                          }
                        >
                          {attendance.lateMinutes
                            ? `${attendance.lateMinutes} ${text.employeeDetail.attendance.labels.minutes}`
                            : "-"}
                        </span>
                      </TableCell>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="mt-5 rounded-xl border border-dashed border-border bg-game-panel-soft p-8 text-center">
            <p className="text-sm text-muted-foreground">
              {text.employeeDetail.attendance.empty}
            </p>
          </div>
        )}
      </section>
    </div>
  );
};

type SummaryCardProps = {
  icon: React.ReactNode;
  label: string;
  value: number;
};

const SummaryCard = ({
  icon,
  label,
  value,
}: SummaryCardProps) => {
  return (
    <div className="rounded-2xl border border-border bg-game-panel p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex size-10 items-center justify-center rounded-xl border border-border bg-game-panel-soft">
          {icon}
        </div>

        <span className="text-2xl font-bold text-foreground">
          {value}
        </span>
      </div>

      <p className="mt-3 text-sm text-muted-foreground">{label}</p>
    </div>
  );
};

type AttendanceValueProps = {
  label: string;
  value: string;
  danger?: boolean;
};

const AttendanceValue = ({
  label,
  value,
  danger = false,
}: AttendanceValueProps) => {
  return (
    <div className="rounded-xl border border-border bg-game-panel p-3">
      <p className="text-xs text-muted-foreground">{label}</p>

      <p
        className={`mt-1 text-sm font-semibold ${
          danger ? "text-game-risk" : "text-foreground"
        }`}
      >
        {value}
      </p>
    </div>
  );
};

type TableHeaderProps = {
  children: React.ReactNode;
  align?: "left" | "right";
};

const TableHeader = ({
  children,
  align = "left",
}: TableHeaderProps) => {
  return (
    <th
      className={`border-b border-border px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground ${
        align === "right" ? "text-right" : "text-left"
      }`}
    >
      {children}
    </th>
  );
};

type TableCellProps = {
  children: React.ReactNode;
  align?: "left" | "right";
};

const TableCell = ({
  children,
  align = "left",
}: TableCellProps) => {
  return (
    <td
      className={`border-b border-border px-4 py-4 text-sm text-muted-foreground ${
        align === "right" ? "text-right" : "text-left"
      }`}
    >
      {children}
    </td>
  );
};

export default EmployeeAttendanceTab;