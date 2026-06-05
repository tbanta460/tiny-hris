"use client";

import {
  BadgeCheck,
  Banknote,
  CircleAlert,
  ReceiptText,
  WalletCards,
} from "lucide-react";

import { texts } from "@/Configs/Text";
import { useSettingStore } from "@/Stores/useSettingStore";
import type { EmployeeDetail } from "@/Types/employeeDetail";

import {
  formatCurrency,
  getStatusTone,
} from "./employeeDetailHelpers";

type EmployeePayrollTabProps = {
  employee: EmployeeDetail;
};

const EmployeePayrollTab = ({
  employee,
}: EmployeePayrollTabProps) => {
  const language = useSettingStore((state) => state.language);
  const text = texts[language];

  const payrollHistory = employee.payrollHistory;

  const paidPayrolls = payrollHistory.filter(
    (payroll) => payroll.status === "paid",
  );

  const pendingPayrolls = payrollHistory.filter(
    (payroll) => payroll.status === "pending",
  );

  const reviewPayrolls = payrollHistory.filter(
    (payroll) => payroll.status === "review",
  );

  const totalPayout = paidPayrolls.reduce(
    (total, payroll) => total + payroll.finalPayout,
    0,
  );

  const latestPayroll = payrollHistory[0] ?? null;

  return (
    <div className="min-w-0 space-y-5">
      {/* PAYROLL SUMMARY */}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          icon={<WalletCards className="size-5 text-primary" />}
          label={text.employeeDetail.payroll.summary.totalRecords}
          value={String(payrollHistory.length)}
        />

        <SummaryCard
          icon={<Banknote className="size-5 text-game-cash" />}
          label={text.employeeDetail.payroll.summary.totalPaid}
          value={formatCurrency(totalPayout, language)}
          highlight="cash"
        />

        <SummaryCard
          icon={<BadgeCheck className="size-5 text-game-trust" />}
          label={text.employeeDetail.payroll.summary.paidRecords}
          value={String(paidPayrolls.length)}
          highlight="trust"
        />

        <SummaryCard
          icon={<CircleAlert className="size-5 text-game-warning" />}
          label={text.employeeDetail.payroll.summary.needsAttention}
          value={String(pendingPayrolls.length + reviewPayrolls.length)}
          highlight="warning"
        />
      </section>

      {/* LATEST PAYROLL */}
      {latestPayroll && (
        <section className="rounded-2xl border border-border bg-game-panel p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-3">
                <ReceiptText className="size-5 shrink-0 text-primary" />

                <div className="min-w-0">
                  <h2 className="text-lg font-semibold text-foreground">
                    {text.employeeDetail.payroll.latest.title}
                  </h2>

                  <p className="mt-1 text-sm text-muted-foreground">
                    {latestPayroll.period}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-xl border border-border bg-game-panel-soft px-4 py-3">
                <p className="text-xs text-muted-foreground">
                  {text.employeeDetail.payroll.labels.finalPayout}
                </p>

                <p className="mt-1 font-bold text-game-cash">
                  {formatCurrency(latestPayroll.finalPayout, language)}
                </p>
              </div>

              <span
                className={`w-fit rounded-full border px-3 py-1.5 text-xs font-semibold ${getStatusTone(
                  latestPayroll.status,
                )}`}
              >
                {
                  text.employeeDetail.payroll.statuses[
                    latestPayroll.status
                  ]
                }
              </span>
            </div>
          </div>
        </section>
      )}

      {/* PAYROLL HISTORY */}
      <section className="min-w-0 rounded-2xl border border-border bg-game-panel p-5">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            {text.employeeDetail.payroll.title}
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            {text.employeeDetail.payroll.description}
          </p>
        </div>

        {payrollHistory.length > 0 ? (
          <>
            {/* MOBILE CARDS */}
            <div className="mt-5 max-h-[680px] space-y-3 overflow-y-auto pr-1 md:hidden">
              {payrollHistory.map((payroll) => (
                <article
                  key={payroll.id}
                  className="rounded-xl border border-border bg-game-panel-soft p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-foreground">
                        {payroll.period}
                      </h3>

                      <p className="mt-1 text-xs text-muted-foreground">
                        {text.employeeDetail.payroll.labels.payrollRecord}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusTone(
                        payroll.status,
                      )}`}
                    >
                      {
                        text.employeeDetail.payroll.statuses[
                          payroll.status
                        ]
                      }
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <PayrollValue
                      label={text.employeeDetail.payroll.labels.baseSalary}
                      value={formatCurrency(
                        payroll.baseSalary,
                        language,
                      )}
                    />

                    <PayrollValue
                      label={text.employeeDetail.payroll.labels.overtime}
                      value={formatCurrency(
                        payroll.overtime,
                        language,
                      )}
                      positive={payroll.overtime > 0}
                    />

                    <PayrollValue
                      label={text.employeeDetail.payroll.labels.bonus}
                      value={formatCurrency(payroll.bonus, language)}
                      positive={payroll.bonus > 0}
                    />

                    <PayrollValue
                      label={text.employeeDetail.payroll.labels.deduction}
                      value={
                        payroll.deduction > 0
                          ? `-${formatCurrency(
                              payroll.deduction,
                              language,
                            )}`
                          : formatCurrency(0, language)
                      }
                      danger={payroll.deduction > 0}
                    />
                  </div>

                  <div className="mt-3 rounded-xl border border-game-cash/30 bg-game-cash/10 p-4">
                    <p className="text-xs text-muted-foreground">
                      {text.employeeDetail.payroll.labels.finalPayout}
                    </p>

                    <p className="mt-1 text-lg font-bold text-game-cash">
                      {formatCurrency(
                        payroll.finalPayout,
                        language,
                      )}
                    </p>
                  </div>

                  {payroll.status !== "paid" && (
                    <button
                      type="button"
                      className="mt-4 w-full rounded-xl border border-border bg-game-panel px-4 py-2 text-sm font-semibold text-foreground transition hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
                    >
                      {text.employeeDetail.payroll.actions.review}
                    </button>
                  )}
                </article>
              ))}
            </div>

            {/* DESKTOP TABLE */}
            <div className="mt-5 hidden max-h-[680px] overflow-auto md:block">
              <table className="w-full min-w-[1050px] border-separate border-spacing-0">
                <thead className="sticky top-0 z-10 bg-game-panel">
                  <tr>
                    <TableHeader>
                      {text.employeeDetail.payroll.labels.period}
                    </TableHeader>

                    <TableHeader align="right">
                      {text.employeeDetail.payroll.labels.baseSalary}
                    </TableHeader>

                    <TableHeader align="right">
                      {text.employeeDetail.payroll.labels.overtime}
                    </TableHeader>

                    <TableHeader align="right">
                      {text.employeeDetail.payroll.labels.bonus}
                    </TableHeader>

                    <TableHeader align="right">
                      {text.employeeDetail.payroll.labels.deduction}
                    </TableHeader>

                    <TableHeader align="right">
                      {text.employeeDetail.payroll.labels.finalPayout}
                    </TableHeader>

                    <TableHeader>
                      {text.employeeDetail.payroll.labels.status}
                    </TableHeader>

                    <TableHeader align="right">
                      {text.employeeDetail.payroll.labels.action}
                    </TableHeader>
                  </tr>
                </thead>

                <tbody>
                  {payrollHistory.map((payroll) => (
                    <tr key={payroll.id}>
                      <TableCell>
                        <span className="font-medium text-foreground">
                          {payroll.period}
                        </span>
                      </TableCell>

                      <TableCell align="right">
                        {formatCurrency(
                          payroll.baseSalary,
                          language,
                        )}
                      </TableCell>

                      <TableCell align="right">
                        <span
                          className={
                            payroll.overtime > 0
                              ? "font-semibold text-game-trust"
                              : "text-muted-foreground"
                          }
                        >
                          {formatCurrency(
                            payroll.overtime,
                            language,
                          )}
                        </span>
                      </TableCell>

                      <TableCell align="right">
                        <span
                          className={
                            payroll.bonus > 0
                              ? "font-semibold text-game-trust"
                              : "text-muted-foreground"
                          }
                        >
                          {formatCurrency(payroll.bonus, language)}
                        </span>
                      </TableCell>

                      <TableCell align="right">
                        <span
                          className={
                            payroll.deduction > 0
                              ? "font-semibold text-game-risk"
                              : "text-muted-foreground"
                          }
                        >
                          {payroll.deduction > 0
                            ? `-${formatCurrency(
                                payroll.deduction,
                                language,
                              )}`
                            : formatCurrency(0, language)}
                        </span>
                      </TableCell>

                      <TableCell align="right">
                        <span className="font-bold text-game-cash">
                          {formatCurrency(
                            payroll.finalPayout,
                            language,
                          )}
                        </span>
                      </TableCell>

                      <TableCell>
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusTone(
                            payroll.status,
                          )}`}
                        >
                          {
                            text.employeeDetail.payroll.statuses[
                              payroll.status
                            ]
                          }
                        </span>
                      </TableCell>

                      <TableCell align="right">
                        {payroll.status !== "paid" ? (
                          <button
                            type="button"
                            className="rounded-lg border border-border bg-game-panel-soft px-3 py-2 text-xs font-semibold text-foreground transition hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
                          >
                            {text.employeeDetail.payroll.actions.review}
                          </button>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            {text.employeeDetail.payroll.actions.completed}
                          </span>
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
              {text.employeeDetail.payroll.empty}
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
  highlight?: "cash" | "trust" | "warning";
};

const SummaryCard = ({
  icon,
  label,
  value,
  highlight,
}: SummaryCardProps) => {
  const valueClass =
    highlight === "cash"
      ? "text-game-cash"
      : highlight === "trust"
        ? "text-game-trust"
        : highlight === "warning"
          ? "text-game-warning"
          : "text-foreground";

  return (
    <div className="min-w-0 rounded-2xl border border-border bg-game-panel p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-game-panel-soft">
          {icon}
        </div>

        <span
          className={`min-w-0 truncate text-lg font-bold ${valueClass}`}
        >
          {value}
        </span>
      </div>

      <p className="mt-3 text-sm text-muted-foreground">{label}</p>
    </div>
  );
};

type PayrollValueProps = {
  label: string;
  value: string;
  danger?: boolean;
  positive?: boolean;
};

const PayrollValue = ({
  label,
  value,
  danger = false,
  positive = false,
}: PayrollValueProps) => {
  const valueClass = danger
    ? "text-game-risk"
    : positive
      ? "text-game-trust"
      : "text-foreground";

  return (
    <div className="min-w-0 rounded-xl border border-border bg-game-panel p-3">
      <p className="text-xs text-muted-foreground">{label}</p>

      <p className={`mt-1 truncate text-sm font-semibold ${valueClass}`}>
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

export default EmployeePayrollTab;