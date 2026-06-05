"use client";

import {
  BadgeCheck,
  BriefcaseBusiness,
  CalendarDays,
  CircleDollarSign,
} from "lucide-react";

import { texts } from "@/Configs/Text";
import { useSettingStore } from "@/Stores/useSettingStore";
import type { EmployeeDetail } from "@/Types/employeeDetail";

import {
  formatCurrency,
  formatDate,
  getStatusTone,
} from "./employeeDetailHelpers";

type EmployeeProfileHeaderProps = {
  employee: EmployeeDetail;
};

const EmployeeProfileHeader = ({
  employee,
}: EmployeeProfileHeaderProps) => {
  const language = useSettingStore((state) => state.language);
  const text = texts[language];

  const employeeStatusLabel = text.employeeDetail.statuses[employee.employeeStatus];

  return (
    <section className="grid min-w-0 gap-5 rounded-2xl border border-border bg-game-panel p-5 lg:grid-cols-[1fr_auto]">
      <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex size-20 shrink-0 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-2xl font-bold text-primary">
          {employee.initials}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-2xl font-bold text-foreground">
              {employee.fullName}
            </h1>

            <span
              className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusTone(
                employee.employeeStatus,
              )}`}
            >
              {employeeStatusLabel}
            </span>
          </div>

          <p className="mt-1 text-sm text-muted-foreground">
            {employee.role} · {employee.department}
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {employee.personality.map((trait) => (
              <span
                key={trait}
                className="rounded-full border border-border bg-game-panel-soft px-3 py-1 text-xs text-muted-foreground"
              >
                {trait}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:w-[380px]">
        <div className="rounded-xl border border-border bg-game-panel-soft p-3">
          <div className="flex items-center gap-2 text-muted-foreground">
            <BriefcaseBusiness className="size-4" />
            <span className="text-xs">
              {text.employeeDetail.labels.employmentType}
            </span>
          </div>

          <p className="mt-2 font-semibold text-foreground">
            {employee.employmentType}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-game-panel-soft p-3">
          <div className="flex items-center gap-2 text-muted-foreground">
            <CalendarDays className="size-4" />
            <span className="text-xs">
              {text.employeeDetail.labels.joinedAt}
            </span>
          </div>

          <p className="mt-2 font-semibold text-foreground">
            {formatDate(employee.joinedAt, language)}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-game-panel-soft p-3 sm:col-span-2">
          <div className="flex items-center gap-2 text-muted-foreground">
            <CircleDollarSign className="size-4" />
            <span className="text-xs">
              {text.employeeDetail.labels.salary}
            </span>
          </div>

          <div className="mt-2 flex items-center justify-between gap-3">
            <p className="font-semibold text-game-cash">
              {formatCurrency(employee.salary, language)}
            </p>

            <BadgeCheck className="size-5 text-game-trust" />
          </div>
        </div>
      </div>
    </section>
  );
};

export default EmployeeProfileHeader;