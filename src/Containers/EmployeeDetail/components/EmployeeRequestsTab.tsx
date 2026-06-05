"use client";

import { useState } from "react";
import {
  BadgeCheck,
  CalendarClock,
  CircleX,
  ClipboardList,
  FileClock,
} from "lucide-react";

import { texts } from "@/Configs/Text";
import { useSettingStore } from "@/Stores/useSettingStore";
import type {
  EmployeeDetail,
  EmployeeRequest,
} from "@/Types/employeeDetail";

import {
  formatDate,
  getStatusTone,
} from "./employeeDetailHelpers";

type EmployeeRequestsTabProps = {
  employee: EmployeeDetail;
};

type RequestFilter = "all" | EmployeeRequest["status"];

const EmployeeRequestsTab = ({
  employee,
}: EmployeeRequestsTabProps) => {
  const language = useSettingStore((state) => state.language);
  const text = texts[language];

  const [activeFilter, setActiveFilter] =
    useState<RequestFilter>("all");

  const requests = employee.requests;

  const pendingRequests = requests.filter(
    (request) => request.status === "pending",
  );

  const approvedRequests = requests.filter(
    (request) => request.status === "approved",
  );

  const rejectedRequests = requests.filter(
    (request) => request.status === "rejected",
  );

  const filteredRequests =
    activeFilter === "all"
      ? requests
      : requests.filter(
          (request) => request.status === activeFilter,
        );

  const filters: {
    id: RequestFilter;
    label: string;
    count: number;
  }[] = [
    {
      id: "all",
      label: text.employeeDetail.requests.filters.all,
      count: requests.length,
    },
    {
      id: "pending",
      label: text.employeeDetail.requests.statuses.pending,
      count: pendingRequests.length,
    },
    {
      id: "approved",
      label: text.employeeDetail.requests.statuses.approved,
      count: approvedRequests.length,
    },
    {
      id: "rejected",
      label: text.employeeDetail.requests.statuses.rejected,
      count: rejectedRequests.length,
    },
  ];

  return (
    <div className="min-w-0 space-y-5">
      {/* REQUEST SUMMARY */}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          icon={<ClipboardList className="size-5 text-primary" />}
          label={text.employeeDetail.requests.summary.total}
          value={requests.length}
        />

        <SummaryCard
          icon={<FileClock className="size-5 text-game-warning" />}
          label={text.employeeDetail.requests.statuses.pending}
          value={pendingRequests.length}
          valueClass="text-game-warning"
        />

        <SummaryCard
          icon={<BadgeCheck className="size-5 text-game-trust" />}
          label={text.employeeDetail.requests.statuses.approved}
          value={approvedRequests.length}
          valueClass="text-game-trust"
        />

        <SummaryCard
          icon={<CircleX className="size-5 text-game-risk" />}
          label={text.employeeDetail.requests.statuses.rejected}
          value={rejectedRequests.length}
          valueClass="text-game-risk"
        />
      </section>

      {/* REQUEST HISTORY */}
      <section className="min-w-0 rounded-2xl border border-border bg-game-panel p-5">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            {text.employeeDetail.requests.title}
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            {text.employeeDetail.requests.description}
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

        {filteredRequests.length > 0 ? (
          <>
            {/* MOBILE CARDS */}
            <div className="mt-5 max-h-[680px] space-y-3 overflow-y-auto pr-1 md:hidden">
              {filteredRequests.map((request) => (
                <article
                  key={request.id}
                  className="rounded-xl border border-border bg-game-panel-soft p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                        {
                          text.employeeDetail.requests.types[
                            request.type
                          ]
                        }
                      </p>

                      <h3 className="mt-1 font-semibold text-foreground">
                        {request.title[language]}
                      </h3>
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusTone(
                        request.status,
                      )}`}
                    >
                      {
                        text.employeeDetail.requests.statuses[
                          request.status
                        ]
                      }
                    </span>
                  </div>

                  <div className="mt-4 flex items-center gap-2 rounded-xl border border-border bg-game-panel p-3 text-sm text-muted-foreground">
                    <CalendarClock className="size-4 shrink-0" />

                    <span>
                      {formatDate(request.submittedAt, language)}
                    </span>
                  </div>

                  {request.status === "pending" ? (
                    <div className="mt-4 grid gap-2 sm:grid-cols-3">
                      <button
                        type="button"
                        className="rounded-xl border border-game-trust/30 bg-game-trust/10 px-3 py-2 text-sm font-semibold text-game-trust transition hover:bg-game-trust/20"
                      >
                        {text.employeeDetail.requests.actions.approve}
                      </button>

                      <button
                        type="button"
                        className="rounded-xl border border-game-risk/30 bg-game-risk/10 px-3 py-2 text-sm font-semibold text-game-risk transition hover:bg-game-risk/20"
                      >
                        {text.employeeDetail.requests.actions.reject}
                      </button>

                      <button
                        type="button"
                        className="rounded-xl border border-border bg-game-panel px-3 py-2 text-sm font-semibold text-foreground transition hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
                      >
                        {text.employeeDetail.requests.actions.review}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="mt-4 w-full rounded-xl border border-border bg-game-panel px-3 py-2 text-sm font-semibold text-foreground transition hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
                    >
                      {text.employeeDetail.requests.actions.viewDetail}
                    </button>
                  )}
                </article>
              ))}
            </div>

            {/* DESKTOP TABLE */}
            <div className="mt-5 hidden max-h-[680px] overflow-auto md:block">
              <table className="w-full min-w-[900px] border-separate border-spacing-0">
                <thead className="sticky top-0 z-10 bg-game-panel">
                  <tr>
                    <TableHeader>
                      {text.employeeDetail.requests.labels.request}
                    </TableHeader>

                    <TableHeader>
                      {text.employeeDetail.requests.labels.type}
                    </TableHeader>

                    <TableHeader>
                      {text.employeeDetail.requests.labels.submittedAt}
                    </TableHeader>

                    <TableHeader>
                      {text.employeeDetail.requests.labels.status}
                    </TableHeader>

                    <TableHeader align="right">
                      {text.employeeDetail.requests.labels.action}
                    </TableHeader>
                  </tr>
                </thead>

                <tbody>
                  {filteredRequests.map((request) => (
                    <tr key={request.id}>
                      <TableCell>
                        <span className="font-semibold text-foreground">
                          {request.title[language]}
                        </span>
                      </TableCell>

                      <TableCell>
                        {
                          text.employeeDetail.requests.types[
                            request.type
                          ]
                        }
                      </TableCell>

                      <TableCell>
                        {formatDate(
                          request.submittedAt,
                          language,
                        )}
                      </TableCell>

                      <TableCell>
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusTone(
                            request.status,
                          )}`}
                        >
                          {
                            text.employeeDetail.requests.statuses[
                              request.status
                            ]
                          }
                        </span>
                      </TableCell>

                      <TableCell align="right">
                        {request.status === "pending" ? (
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              className="rounded-lg border border-game-trust/30 bg-game-trust/10 px-3 py-2 text-xs font-semibold text-game-trust transition hover:bg-game-trust/20"
                            >
                              {
                                text.employeeDetail.requests.actions
                                  .approve
                              }
                            </button>

                            <button
                              type="button"
                              className="rounded-lg border border-game-risk/30 bg-game-risk/10 px-3 py-2 text-xs font-semibold text-game-risk transition hover:bg-game-risk/20"
                            >
                              {
                                text.employeeDetail.requests.actions
                                  .reject
                              }
                            </button>

                            <button
                              type="button"
                              className="rounded-lg border border-border bg-game-panel-soft px-3 py-2 text-xs font-semibold text-foreground transition hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
                            >
                              {
                                text.employeeDetail.requests.actions
                                  .review
                              }
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="rounded-lg border border-border bg-game-panel-soft px-3 py-2 text-xs font-semibold text-foreground transition hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
                          >
                            {
                              text.employeeDetail.requests.actions
                                .viewDetail
                            }
                          </button>
                        )}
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
              {text.employeeDetail.requests.empty}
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

export default EmployeeRequestsTab;