"use client";

import {
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  History,
  Milestone,
} from "lucide-react";

import { texts } from "@/Configs/Text";
import { useSettingStore } from "@/Stores/useSettingStore";
import type { EmployeeDetail } from "@/Types/employeeDetail";

import { formatDate } from "./employeeDetailHelpers";

type EmployeeHistoryTabProps = {
  employee: EmployeeDetail;
};

const EmployeeHistoryTab = ({
  employee,
}: EmployeeHistoryTabProps) => {
  const language = useSettingStore((state) => state.language);
  const text = texts[language];

  const sortedHistory = [...employee.history].sort(
    (firstHistory, secondHistory) =>
      new Date(secondHistory.date).getTime() -
      new Date(firstHistory.date).getTime(),
  );

  const latestHistory = sortedHistory[0] ?? null;

  return (
    <div className="min-w-0 space-y-5">
      {/* HISTORY SUMMARY */}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          icon={<History className="size-5 text-primary" />}
          label={text.employeeDetail.history.summary.totalRecords}
          value={String(employee.history.length)}
        />

        <SummaryCard
          icon={<CalendarDays className="size-5 text-game-energy" />}
          label={text.employeeDetail.history.summary.joinedDate}
          value={formatDate(employee.joinedAt, language)}
        />

        <SummaryCard
          icon={
            <BriefcaseBusiness className="size-5 text-game-exp" />
          }
          label={text.employeeDetail.history.summary.currentRole}
          value={employee.role}
        />

        <SummaryCard
          icon={<Building2 className="size-5 text-game-trust" />}
          label={text.employeeDetail.history.summary.department}
          value={employee.department}
        />
      </section>

      {/* LATEST MILESTONE */}
      {latestHistory && (
        <section className="rounded-2xl border border-primary/30 bg-primary/10 p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-game-panel">
              <Milestone className="size-5 text-primary" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                {text.employeeDetail.history.latest.title}
              </p>

              <h2 className="mt-2 text-lg font-semibold text-foreground">
                {latestHistory.title[language]}
              </h2>

              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {latestHistory.description[language]}
              </p>

              <p className="mt-3 text-xs text-muted-foreground">
                {formatDate(latestHistory.date, language)}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* EMPLOYMENT HISTORY */}
      <section className="min-w-0 rounded-2xl border border-border bg-game-panel p-5">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            {text.employeeDetail.history.title}
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            {text.employeeDetail.history.description}
          </p>
        </div>

        {sortedHistory.length > 0 ? (
          <div className="mt-6 max-h-[720px] overflow-y-auto pr-1">
            <div className="relative space-y-0">
              <div className="absolute bottom-5 left-[19px] top-5 w-px bg-border" />

              {sortedHistory.map((historyItem, index) => {
                const isLatest = index === 0;

                return (
                  <article
                    key={historyItem.id}
                    className="relative flex gap-4 pb-6 last:pb-0"
                  >
                    <div
                      className={`relative z-10 mt-1 flex size-10 shrink-0 items-center justify-center rounded-full border ${
                        isLatest
                          ? "border-primary/40 bg-primary/15"
                          : "border-border bg-game-panel-soft"
                      }`}
                    >
                      <Milestone
                        className={`size-4 ${
                          isLatest
                            ? "text-primary"
                            : "text-muted-foreground"
                        }`}
                      />
                    </div>

                    <div
                      className={`min-w-0 flex-1 rounded-xl border p-4 ${
                        isLatest
                          ? "border-primary/30 bg-primary/10"
                          : "border-border bg-game-panel-soft"
                      }`}
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <h3 className="font-semibold text-foreground">
                            {historyItem.title[language]}
                          </h3>

                          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                            {historyItem.description[language]}
                          </p>
                        </div>

                        <span className="w-fit shrink-0 rounded-full border border-border bg-game-panel px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                          {formatDate(historyItem.date, language)}
                        </span>
                      </div>

                      {isLatest && (
                        <div className="mt-4">
                          <span className="inline-flex rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                            {text.employeeDetail.history.latest.badge}
                          </span>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mt-5 rounded-xl border border-dashed border-border bg-game-panel-soft p-8 text-center">
            <History className="mx-auto size-8 text-muted-foreground" />

            <p className="mt-3 text-sm text-muted-foreground">
              {text.employeeDetail.history.empty}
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
  value: string;
};

const SummaryCard = ({
  icon,
  label,
  value,
}: SummaryCardProps) => {
  return (
    <div className="min-w-0 rounded-2xl border border-border bg-game-panel p-4">
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-game-panel-soft">
          {icon}
        </div>

        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{label}</p>

          <p className="mt-1 truncate text-sm font-semibold text-foreground">
            {value}
          </p>
        </div>
      </div>
    </div>
  );
};

export default EmployeeHistoryTab;