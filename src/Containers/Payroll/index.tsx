"use client";

import {
  AlertTriangle,
  Banknote,
  Calculator,
  CheckCircle2,
  Clock3,
  Coins,
  HandCoins,
  ReceiptText,
  ShieldAlert,
  SlidersHorizontal,
  Wallet,
} from "lucide-react";
import GameBadge from "@/Components/GameBadge";
import GameButton from "@/Components/GameButton";
import GameShell from "@/Components/GameShell";
import GameStatCard from "@/Components/GameStatCard";
import ProgressBar from "@/Components/ProgressBar";
import { texts } from "@/Configs/Text";
import { mockPayrollIssues, mockPayrollOverview, mockPayrollPolicyPresets, mockPayrollRecords } from "@/Data/mockPayroll";
import { useGameStore } from "@/Stores/useGameStore";
import { useSettingStore } from "@/Stores/useSettingStore";
import type { PayrollIssueSeverity, PayrollRecord, PayrollStatus } from "@/Types/payroll";
import { buildGameCalendarDisplay } from "@/Utils/gameCalendar";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
};

const statusVariant: Record<PayrollStatus, "success" | "warning" | "risk" | "energy" | "default"> = {
  ready: "success",
  "needs-review": "warning",
  blocked: "risk",
  paid: "energy",
};

const severityVariant: Record<PayrollIssueSeverity, "success" | "warning" | "risk"> = {
  low: "success",
  medium: "warning",
  high: "risk",
};

const getStatusLabel = (status: PayrollStatus, language: "id" | "en") => {
  const labels: Record<PayrollStatus, Record<"id" | "en", string>> = {
    ready: { id: "Siap", en: "Ready" },
    "needs-review": { id: "Perlu Review", en: "Needs Review" },
    blocked: { id: "Tertahan", en: "Blocked" },
    paid: { id: "Terbayar", en: "Paid" },
  };

  return labels[status][language];
};

const PayrollMobileCard = ({ record, language }: { record: PayrollRecord; language: "id" | "en" }) => {
  const text = texts[language];

  return (
    <article className="rounded-2xl border border-border bg-game-panel-soft p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-black text-foreground">{record.employeeName}</h3>
          <p className="mt-1 truncate text-xs text-muted-foreground">{record.department}</p>
        </div>
        <GameBadge variant={statusVariant[record.status]}>{getStatusLabel(record.status, language)}</GameBadge>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl border border-border bg-game-panel px-3 py-2">
          <p className="font-bold text-muted-foreground">{text.payroll.baseSalary}</p>
          <p className="mt-1 font-black text-foreground">{formatCurrency(record.baseSalary)}</p>
        </div>
        <div className="rounded-xl border border-border bg-game-panel px-3 py-2">
          <p className="font-bold text-muted-foreground">{text.payroll.overtime}</p>
          <p className="mt-1 font-black text-game-energy">+{formatCurrency(record.overtime)}</p>
        </div>
        <div className="rounded-xl border border-border bg-game-panel px-3 py-2">
          <p className="font-bold text-muted-foreground">{text.payroll.bonus}</p>
          <p className="mt-1 font-black text-game-success">+{formatCurrency(record.bonus)}</p>
        </div>
        <div className="rounded-xl border border-border bg-game-panel px-3 py-2">
          <p className="font-bold text-muted-foreground">{text.payroll.deduction}</p>
          <p className="mt-1 font-black text-game-risk">-{formatCurrency(record.deduction)}</p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-game-cash/25 bg-game-cash/10 p-3">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-game-cash">{text.payroll.finalPayout}</p>
        <p className="mt-1 text-xl font-black text-foreground">{formatCurrency(record.finalPayout)}</p>
      </div>

      <p className="mt-3 rounded-xl border border-border bg-game-panel px-3 py-2 text-xs leading-5 text-muted-foreground">{record.note[language]}</p>
    </article>
  );
};

const PayrollContainer = () => {
  const language = useSettingStore((state) => state.language);
  const stats = useGameStore((state) => state.stats);
  const text = texts[language];
  const calendar = buildGameCalendarDisplay(stats, language);

  return (
    <GameShell>
      <div className="space-y-6">
        <section className="overflow-hidden rounded-3xl border border-border bg-game-panel/80 p-6 shadow-sm backdrop-blur-xl lg:p-8">
          <div className="flex flex-col justify-between gap-6 xl:flex-row xl:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">Payroll Control · {calendar.weekday}</p>
              <h1 className="mt-3 text-3xl font-black tracking-tight text-foreground sm:text-4xl lg:text-5xl">{text.payroll.header}</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">{text.payroll.subheader}</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-game-cash/25 bg-game-cash/10 px-4 py-3 text-game-cash">
                <p className="text-xs font-bold uppercase tracking-[0.2em]">{text.payroll.nextPayout}</p>
                <p className="mt-1 text-2xl font-black text-foreground">{calendar.date}</p>
              </div>
              <div className="rounded-2xl border border-primary/25 bg-primary/10 px-4 py-3 text-primary">
                <p className="text-xs font-bold uppercase tracking-[0.2em]">{text.payroll.payrollCycle}</p>
                <p className="mt-1 text-2xl font-black text-foreground">{text.calendar.yearPrefix}{calendar.gameYear}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <GameStatCard
            helper={text.payroll.monthlyPayrollHelper}
            icon={<Wallet size={22} />}
            label={text.payroll.monthlyPayroll}
            tone="cash"
            value={formatCurrency(mockPayrollOverview.monthlyPayroll)}
          />
          <GameStatCard
            helper={text.payroll.pendingPayoutHelper}
            icon={<ReceiptText size={22} />}
            label={text.payroll.pendingPayout}
            tone="energy"
            value={mockPayrollOverview.pendingPayout}
          />
          <GameStatCard
            helper={text.payroll.payrollTrustHelper}
            icon={<CheckCircle2 size={22} />}
            label={text.payroll.payrollTrust}
            tone="trust"
            value={`${mockPayrollOverview.payrollTrust}%`}
          />
          <GameStatCard
            helper={text.payroll.riskAlertHelper}
            icon={<ShieldAlert size={22} />}
            label={text.payroll.riskAlert}
            tone="risk"
            value={mockPayrollOverview.riskAlerts}
          />
        </section>

        <section className="grid min-w-0 gap-6 2xl:grid-cols-[minmax(0,1.25fr)_minmax(330px,0.75fr)]">
          <div className="min-w-0 space-y-6">
            <section className="rounded-3xl border border-border bg-game-panel/85 p-4 shadow-sm backdrop-blur-xl sm:p-5">
              <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Policy Preset</p>
                  <h2 className="mt-1 text-2xl font-black text-foreground">{text.payroll.policyPreset}</h2>
                </div>
                <GameBadge variant="cash"><SlidersHorizontal size={14} /> {text.payroll.compensationPolicy}</GameBadge>
              </div>

              <div className="grid gap-4 lg:grid-cols-3">
                {mockPayrollPolicyPresets.map((policy) => (
                  <article key={policy.id} className="rounded-2xl border border-border bg-game-panel-soft p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-black text-foreground">{policy.name[language]}</h3>
                        <p className="mt-2 text-xs leading-5 text-muted-foreground">{policy.description[language]}</p>
                      </div>
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-primary/25 bg-primary/10 text-primary">
                        <Calculator size={19} />
                      </div>
                    </div>

                    <div className="mt-4 space-y-3">
                      <div>
                        <div className="mb-1 flex justify-between text-xs font-bold text-muted-foreground">
                          <span>{text.payroll.cashStability}</span>
                          <span>{policy.cashStability}%</span>
                        </div>
                        <ProgressBar value={policy.cashStability} variant="cash" />
                      </div>
                      <div>
                        <div className="mb-1 flex justify-between text-xs font-bold text-muted-foreground">
                          <span>{text.stats.employeeTrust}</span>
                          <span>{policy.employeeTrust}%</span>
                        </div>
                        <ProgressBar value={policy.employeeTrust} variant="trust" />
                      </div>
                      <div>
                        <div className="mb-1 flex justify-between text-xs font-bold text-muted-foreground">
                          <span>{text.payroll.payrollRisk}</span>
                          <span>{policy.payrollRisk}%</span>
                        </div>
                        <ProgressBar value={policy.payrollRisk} variant={policy.payrollRisk >= 45 ? "risk" : "warning"} />
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {policy.effects.map((effect) => (
                        <GameBadge key={effect.en} variant="default">{effect[language]}</GameBadge>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className="min-w-0 rounded-3xl border border-border bg-game-panel/85 p-4 shadow-sm backdrop-blur-xl sm:p-5">
              <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Payout Control</p>
                  <h2 className="mt-1 text-2xl font-black text-foreground">{text.payroll.payoutReview}</h2>
                </div>
                <GameButton className="w-full sm:w-auto" variant="primary">
                  <HandCoins size={16} /> {text.payroll.processPayout}
                </GameButton>
              </div>

              <div className="space-y-3 md:hidden">
                {mockPayrollRecords.map((record) => (
                  <PayrollMobileCard key={record.id} record={record} language={language} />
                ))}
              </div>

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[1060px] border-separate border-spacing-y-3 text-left text-sm">
                  <thead>
                    <tr className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                      <th className="px-3 py-2">{text.payroll.employee}</th>
                      <th className="px-3 py-2">{text.payroll.department}</th>
                      <th className="px-3 py-2">{text.payroll.baseSalary}</th>
                      <th className="px-3 py-2">{text.payroll.overtime}</th>
                      <th className="px-3 py-2">{text.payroll.bonus}</th>
                      <th className="px-3 py-2">{text.payroll.deduction}</th>
                      <th className="px-3 py-2">{text.payroll.finalPayout}</th>
                      <th className="px-3 py-2">{text.payroll.status}</th>
                      <th className="px-3 py-2">{text.payroll.note}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mockPayrollRecords.map((record) => (
                      <tr key={record.id} className="rounded-2xl bg-game-panel-soft">
                        <td className="rounded-l-2xl border-y border-l border-border px-3 py-4 font-black text-foreground">{record.employeeName}</td>
                        <td className="border-y border-border px-3 py-4 text-muted-foreground">{record.department}</td>
                        <td className="border-y border-border px-3 py-4 text-foreground">{formatCurrency(record.baseSalary)}</td>
                        <td className="border-y border-border px-3 py-4 text-game-energy">+{formatCurrency(record.overtime)}</td>
                        <td className="border-y border-border px-3 py-4 text-game-success">+{formatCurrency(record.bonus)}</td>
                        <td className="border-y border-border px-3 py-4 text-game-risk">-{formatCurrency(record.deduction)}</td>
                        <td className="border-y border-border px-3 py-4 font-black text-game-cash">{formatCurrency(record.finalPayout)}</td>
                        <td className="border-y border-border px-3 py-4">
                          <GameBadge variant={statusVariant[record.status]}>{getStatusLabel(record.status, language)}</GameBadge>
                        </td>
                        <td className="rounded-r-2xl border-y border-r border-border px-3 py-4 text-xs leading-5 text-muted-foreground">{record.note[language]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <aside className="min-w-0 space-y-6">
            <section className="rounded-3xl border border-border bg-game-panel/85 p-4 shadow-sm backdrop-blur-xl sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Payroll Queue</p>
                  <h2 className="mt-1 text-xl font-black text-foreground">{text.payroll.payrollIssues}</h2>
                </div>
                <div className="grid h-11 w-11 place-items-center rounded-2xl border border-game-risk/25 bg-game-risk/10 text-game-risk">
                  <AlertTriangle size={20} />
                </div>
              </div>

              <div className="max-h-[430px] space-y-3 overflow-y-auto pr-1">
                {mockPayrollIssues.map((issue) => (
                  <article key={issue.id} className="rounded-2xl border border-border bg-game-panel-soft p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-black text-foreground">{issue.title[language]}</h3>
                        <p className="mt-1 text-xs font-semibold text-muted-foreground">{issue.employeeName}</p>
                      </div>
                      <GameBadge variant={severityVariant[issue.severity]}>{issue.severity.toUpperCase()}</GameBadge>
                    </div>
                    <p className="mt-3 text-xs leading-5 text-muted-foreground">{issue.description[language]}</p>
                    <div className="mt-3 rounded-xl border border-border bg-game-panel px-3 py-2 text-xs font-bold text-muted-foreground">
                      {issue.impactPreview[language]}
                    </div>
                    <div className="mt-4 grid gap-2 sm:grid-cols-2">
                      <GameButton variant="secondary"><CheckCircle2 size={15} /> {text.payroll.review}</GameButton>
                      <GameButton variant="ghost"><Clock3 size={15} /> {text.payroll.hold}</GameButton>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className="rounded-3xl border border-border bg-game-panel/85 p-4 shadow-sm backdrop-blur-xl sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Monthly Preview</p>
                  <h2 className="mt-1 text-xl font-black text-foreground">{text.payroll.payoutPreview}</h2>
                </div>
                <div className="grid h-11 w-11 place-items-center rounded-2xl border border-game-cash/25 bg-game-cash/10 text-game-cash">
                  <Coins size={20} />
                </div>
              </div>

              <div className="space-y-3">
                <div className="rounded-2xl border border-border bg-game-panel-soft p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">{text.payroll.totalPayout}</p>
                  <p className="mt-1 text-2xl font-black text-game-cash">{formatCurrency(mockPayrollOverview.monthlyPayroll)}</p>
                </div>
                <div className="rounded-2xl border border-border bg-game-panel-soft p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">{text.payroll.cashAfterPayout}</p>
                  <p className="mt-1 text-2xl font-black text-foreground">{formatCurrency(stats.officeCash * 10000 - mockPayrollOverview.monthlyPayroll)}</p>
                  <p className="mt-2 text-xs leading-5 text-muted-foreground">{text.payroll.cashAfterPayoutNote}</p>
                </div>
                <div className="rounded-2xl border border-game-warning/25 bg-game-warning/10 p-4 text-game-warning">
                  <div className="flex items-center gap-2 text-sm font-black">
                    <Banknote size={18} />
                    {text.payroll.dummyOnly}
                  </div>
                  <p className="mt-2 text-xs leading-5 text-muted-foreground">{text.payroll.dummyOnlyDescription}</p>
                </div>
              </div>
            </section>
          </aside>
        </section>
      </div>
    </GameShell>
  );
};

export default PayrollContainer;
