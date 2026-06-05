"use client";

import {
  AlertTriangle,
  CalendarClock,
  ClipboardList,
  Gauge,
  UserRoundCheck,
} from "lucide-react";

import { texts } from "@/Configs/Text";
import { useSettingStore } from "@/Stores/useSettingStore";
import type { EmployeeDetail } from "@/Types/employeeDetail";

import EmployeeStatOverview from "./EmployeeStatOverview";
import {
  formatDate,
  getStatusTone,
} from "./employeeDetailHelpers";

type EmployeeOverviewTabProps = {
  employee: EmployeeDetail;
};

const EmployeeOverviewTab = ({
  employee,
}: EmployeeOverviewTabProps) => {
  const language = useSettingStore((state) => state.language);
  const text = texts[language];

  const latestActivities = employee.activities.slice(0, 3);

  const pendingRequests = employee.requests.filter(
    (request) => request.status === "pending",
  );

  return (
    <div className="grid min-w-0 gap-5 xl:grid-cols-[1.4fr_1fr]">
      {/* LEFT CONTENT */}
      <div className="min-w-0 space-y-5">
        <EmployeeStatOverview employee={employee} />

        {/* LATEST ACTIVITY */}
        <section className="rounded-2xl border border-border bg-game-panel p-5">
          <div className="flex items-center gap-3">
            <CalendarClock className="size-5 text-primary" />

            <div>
              <h2 className="text-lg font-semibold text-foreground">
                {text.employeeDetail.sections.latestActivity}
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                {text.employeeDetail.descriptions.latestActivity}
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {latestActivities.length > 0 ? (
              latestActivities.map((activity) => (
                <article
                  key={activity.id}
                  className="rounded-xl border border-border bg-game-panel-soft p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-foreground">
                        {activity.title[language]}
                      </h3>

                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {activity.description[language]}
                      </p>
                    </div>

                    <span
                      className={`w-fit shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusTone(
                        activity.type,
                      )}`}
                    >
                      {activity.time}
                    </span>
                  </div>

                  <p className="mt-3 text-xs text-muted-foreground">
                    {formatDate(activity.date, language)}
                  </p>
                </article>
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-border bg-game-panel-soft p-6 text-center">
                <p className="text-sm text-muted-foreground">
                  {text.employeeDetail.empty.activities}
                </p>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* RIGHT CONTENT */}
      <div className="min-w-0 space-y-5">
        {/* CURRENT CONDITION */}
        <section className="rounded-2xl border border-border bg-game-panel p-5">
          <div className="flex items-center gap-3">
            <Gauge className="size-5 text-primary" />

            <div>
              <h2 className="text-lg font-semibold text-foreground">
                {text.employeeDetail.sections.currentCondition}
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                {text.employeeDetail.descriptions.currentCondition}
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            <ConditionCard
              icon={
                <UserRoundCheck className="size-5 text-game-trust" />
              }
              label={text.employeeDetail.stats.trust}
              value={employee.stats.trust}
            />

            <ConditionCard
              icon={<Gauge className="size-5 text-primary" />}
              label={text.employeeDetail.stats.performance}
              value={employee.stats.performance}
            />

            <ConditionCard
              icon={
                <AlertTriangle className="size-5 text-game-risk" />
              }
              label={text.employeeDetail.stats.resignationRisk}
              value={employee.stats.resignationRisk}
              danger
            />
          </div>
        </section>

        {/* PENDING REQUESTS */}
        <section className="rounded-2xl border border-border bg-game-panel p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <ClipboardList className="size-5 shrink-0 text-primary" />

              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-foreground">
                  {text.employeeDetail.sections.pendingRequests}
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                  {text.employeeDetail.descriptions.pendingRequests}
                </p>
              </div>
            </div>

            <span className="shrink-0 rounded-full border border-border bg-game-panel-soft px-2.5 py-1 text-xs font-semibold text-muted-foreground">
              {pendingRequests.length}
            </span>
          </div>

          <div className="mt-5 max-h-[360px] space-y-3 overflow-y-auto pr-1">
            {pendingRequests.length > 0 ? (
              pendingRequests.map((request) => (
                <article
                  key={request.id}
                  className="rounded-xl border border-border bg-game-panel-soft p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-foreground">
                        {request.title[language]}
                      </h3>

                      <p className="mt-2 text-xs text-muted-foreground">
                        {formatDate(request.submittedAt, language)}
                      </p>
                    </div>

                    <span
                      className={`w-fit shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusTone(
                        request.status,
                      )}`}
                    >
                      {text.employeeDetail.requestStatuses[request.status]}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="mt-4 w-full rounded-xl border border-border bg-game-panel px-3 py-2 text-sm font-semibold text-foreground transition hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
                  >
                    {text.employeeDetail.actions.reviewRequest}
                  </button>
                </article>
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-border bg-game-panel-soft p-6 text-center">
                <p className="text-sm text-muted-foreground">
                  {text.employeeDetail.empty.requests}
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

type ConditionCardProps = {
  icon: React.ReactNode;
  label: string;
  value: number;
  danger?: boolean;
};

const ConditionCard = ({
  icon,
  label,
  value,
  danger = false,
}: ConditionCardProps) => {
  return (
    <div className="rounded-xl border border-border bg-game-panel-soft p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="shrink-0">{icon}</div>

          <p className="truncate text-sm font-semibold text-foreground">
            {label}
          </p>
        </div>

        <span
          className={
            danger
              ? "shrink-0 text-sm font-bold text-game-risk"
              : "shrink-0 text-sm font-bold text-foreground"
          }
        >
          {value}%
        </span>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-game-panel">
        <div
          className={`h-full rounded-full ${
            danger ? "bg-game-risk" : "bg-primary"
          }`}
          style={{
            width: `${Math.min(100, Math.max(0, value))}%`,
          }}
        />
      </div>
    </div>
  );
};

export default EmployeeOverviewTab;