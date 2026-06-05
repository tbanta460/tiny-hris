"use client";

import { useState, type ReactNode } from "react";
import {
  Activity,
  BadgeCheck,
  BellRing,
  CircleAlert,
  CircleMinus,
  Clock3,
} from "lucide-react";

import { texts } from "@/Configs/Text";
import { useSettingStore } from "@/Stores/useSettingStore";
import type {
  EmployeeActivityItem,
  EmployeeDetail,
} from "@/Types/employeeDetail";

import {
  formatDate,
  getStatusTone,
} from "./employeeDetailHelpers";

type EmployeeActivityTabProps = {
  employee: EmployeeDetail;
};

type ActivityFilter = "all" | EmployeeActivityItem["type"];

const EmployeeActivityTab = ({
  employee,
}: EmployeeActivityTabProps) => {
  const language = useSettingStore((state) => state.language);
  const text = texts[language];

  const [activeFilter, setActiveFilter] =
    useState<ActivityFilter>("all");

  const sortedActivities = [...employee.activities].sort(
    (firstActivity, secondActivity) => {
      const firstDate = new Date(
        `${firstActivity.date}T${firstActivity.time}`,
      ).getTime();

      const secondDate = new Date(
        `${secondActivity.date}T${secondActivity.time}`,
      ).getTime();

      return secondDate - firstDate;
    },
  );

  const positiveActivities = sortedActivities.filter(
    (activity) => activity.type === "positive",
  );

  const negativeActivities = sortedActivities.filter(
    (activity) => activity.type === "negative",
  );

  const warningActivities = sortedActivities.filter(
    (activity) => activity.type === "warning",
  );

  const neutralActivities = sortedActivities.filter(
    (activity) => activity.type === "neutral",
  );

  const filteredActivities =
    activeFilter === "all"
      ? sortedActivities
      : sortedActivities.filter(
          (activity) => activity.type === activeFilter,
        );

  const filters: {
    id: ActivityFilter;
    label: string;
    count: number;
  }[] = [
    {
      id: "all",
      label: text.employeeDetail.activity.filters.all,
      count: sortedActivities.length,
    },
    {
      id: "positive",
      label: text.employeeDetail.activity.types.positive,
      count: positiveActivities.length,
    },
    {
      id: "warning",
      label: text.employeeDetail.activity.types.warning,
      count: warningActivities.length,
    },
    {
      id: "negative",
      label: text.employeeDetail.activity.types.negative,
      count: negativeActivities.length,
    },
    {
      id: "neutral",
      label: text.employeeDetail.activity.types.neutral,
      count: neutralActivities.length,
    },
  ];

  return (
    <div className="min-w-0 space-y-5">
      {/* ACTIVITY SUMMARY */}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <SummaryCard
          icon={<Activity className="size-5 text-primary" />}
          label={text.employeeDetail.activity.summary.total}
          value={sortedActivities.length}
        />

        <SummaryCard
          icon={<BadgeCheck className="size-5 text-game-trust" />}
          label={text.employeeDetail.activity.types.positive}
          value={positiveActivities.length}
          valueClass="text-game-trust"
        />

        <SummaryCard
          icon={<BellRing className="size-5 text-game-warning" />}
          label={text.employeeDetail.activity.types.warning}
          value={warningActivities.length}
          valueClass="text-game-warning"
        />

        <SummaryCard
          icon={<CircleAlert className="size-5 text-game-risk" />}
          label={text.employeeDetail.activity.types.negative}
          value={negativeActivities.length}
          valueClass="text-game-risk"
        />

        <SummaryCard
          icon={<CircleMinus className="size-5 text-muted-foreground" />}
          label={text.employeeDetail.activity.types.neutral}
          value={neutralActivities.length}
        />
      </section>

      {/* ACTIVITY TIMELINE */}
      <section className="min-w-0 rounded-2xl border border-border bg-game-panel p-5">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            {text.employeeDetail.activity.title}
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            {text.employeeDetail.activity.description}
          </p>
        </div>

        {/* FILTERS */}
        <div className="mt-5 overflow-x-auto">
          <div className="flex min-w-max gap-2">
            {filters.map((filter) => {
              const isActive = activeFilter === filter.id;

              return (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setActiveFilter(filter.id)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                    isActive
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-game-panel-soft text-muted-foreground hover:border-primary/50 hover:text-foreground"
                  }`}
                >
                  <span>{filter.label}</span>

                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      isActive
                        ? "bg-primary-foreground/15 text-primary-foreground"
                        : "bg-game-panel text-muted-foreground"
                    }`}
                  >
                    {filter.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {filteredActivities.length > 0 ? (
          <div className="mt-6 max-h-[720px] overflow-y-auto pr-1">
            <div className="relative">
              <div className="absolute bottom-5 left-[19px] top-5 w-px bg-border" />

              <div className="space-y-0">
                {filteredActivities.map((activity) => (
                  <ActivityTimelineItem
                    key={activity.id}
                    activity={activity}
                    language={language}
                    typeLabel={
                      text.employeeDetail.activity.types[
                        activity.type
                      ]
                    }
                    detailLabel={
                      text.employeeDetail.activity.actions.viewDetail
                    }
                  />
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-5 rounded-xl border border-dashed border-border bg-game-panel-soft p-8 text-center">
            <Activity className="mx-auto size-8 text-muted-foreground" />

            <p className="mt-3 text-sm text-muted-foreground">
              {text.employeeDetail.activity.empty}
            </p>
          </div>
        )}
      </section>
    </div>
  );
};

type ActivityTimelineItemProps = {
  activity: EmployeeActivityItem;
  language: "id" | "en";
  typeLabel: string;
  detailLabel: string;
};

const ActivityTimelineItem = ({
  activity,
  language,
  typeLabel,
  detailLabel,
}: ActivityTimelineItemProps) => {
  const icon = getActivityIcon(activity.type);

  return (
    <article className="relative flex gap-4 pb-6 last:pb-0">
      <div
        className={`relative z-10 mt-1 flex size-10 shrink-0 items-center justify-center rounded-full border ${getStatusTone(
          activity.type,
        )}`}
      >
        {icon}
      </div>

      <div className="min-w-0 flex-1 rounded-xl border border-border bg-game-panel-soft p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold text-foreground">
                {activity.title[language]}
              </h3>

              <span
                className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusTone(
                  activity.type,
                )}`}
              >
                {typeLabel}
              </span>
            </div>

            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {activity.description[language]}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
            <Clock3 className="size-4" />
            <span>{activity.time}</span>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            {formatDate(activity.date, language)}
          </p>

          <button
            type="button"
            className="w-full rounded-lg border border-border bg-game-panel px-3 py-2 text-xs font-semibold text-foreground transition hover:border-primary/50 hover:bg-primary/10 hover:text-primary sm:w-auto"
          >
            {detailLabel}
          </button>
        </div>
      </div>
    </article>
  );
};

const getActivityIcon = (
  type: EmployeeActivityItem["type"],
): ReactNode => {
  switch (type) {
    case "positive":
      return <BadgeCheck className="size-4" />;

    case "warning":
      return <BellRing className="size-4" />;

    case "negative":
      return <CircleAlert className="size-4" />;

    case "neutral":
    default:
      return <CircleMinus className="size-4" />;
  }
};

type SummaryCardProps = {
  icon: ReactNode;
  label: string;
  value: number;
  valueClass?: string;
};

const SummaryCard = ({
  icon,
  label,
  value,
  valueClass = "text-foreground",
}: SummaryCardProps) => {
  return (
    <div className="rounded-2xl border border-border bg-game-panel p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-game-panel-soft">
          {icon}
        </div>

        <span className={`text-2xl font-bold ${valueClass}`}>
          {value}
        </span>
      </div>

      <p className="mt-3 text-sm text-muted-foreground">{label}</p>
    </div>
  );
};

export default EmployeeActivityTab;