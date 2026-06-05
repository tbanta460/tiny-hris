"use client";

import { texts } from "@/Configs/Text";
import { useSettingStore } from "@/Stores/useSettingStore";
import type { EmployeeDetail } from "@/Types/employeeDetail";

type EmployeeStatOverviewProps = {
  employee: EmployeeDetail;
};

const EmployeeStatOverview = ({
  employee,
}: EmployeeStatOverviewProps) => {
  const language = useSettingStore((state) => state.language);
  const text = texts[language];

  const stats = [
    {
      id: "mood",
      label: text.employeeDetail.stats.mood,
      value: employee.stats.mood,
      barClass: "bg-game-energy",
    },
    {
      id: "skill",
      label: text.employeeDetail.stats.skill,
      value: employee.stats.skill,
      barClass: "bg-game-exp",
    },
    {
      id: "performance",
      label: text.employeeDetail.stats.performance,
      value: employee.stats.performance,
      barClass: "bg-primary",
    },
    {
      id: "discipline",
      label: text.employeeDetail.stats.discipline,
      value: employee.stats.discipline,
      barClass: "bg-game-warning",
    },
    {
      id: "trust",
      label: text.employeeDetail.stats.trust,
      value: employee.stats.trust,
      barClass: "bg-game-trust",
    },
    {
      id: "resignation-risk",
      label: text.employeeDetail.stats.resignationRisk,
      value: employee.stats.resignationRisk,
      barClass: "bg-game-risk",
    },
  ];

  return (
    <section className="rounded-2xl border border-border bg-game-panel p-5">
      <h2 className="text-lg font-semibold text-foreground">
        {text.employeeDetail.sections.stats}
      </h2>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        {stats.map((stat) => (
          <div key={stat.id}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className="text-sm text-muted-foreground">
                {stat.label}
              </span>

              <span className="text-sm font-semibold text-foreground">
                {stat.value}%
              </span>
            </div>

            <div className="h-2.5 overflow-hidden rounded-full bg-game-panel-soft">
              <div
                className={`h-full rounded-full transition-all ${stat.barClass}`}
                style={{
                  width: `${Math.min(100, Math.max(0, stat.value))}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default EmployeeStatOverview;