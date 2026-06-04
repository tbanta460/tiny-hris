"use client";

import { UsersRound } from "lucide-react";
import { texts } from "@/Configs/Text";
import { mockEmployees } from "@/Data/mockEmployees";
import { useSettingStore } from "@/Stores/useSettingStore";
import EmployeeRiskCard from "@/Components/EmployeeRiskCard";

const EmployeeRiskPanel = () => {
  const language = useSettingStore((state) => state.language);
  const text = texts[language];

  return (
    <section className="rounded-3xl border border-border bg-game-panel/85 p-5 shadow-sm backdrop-blur-xl">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Team Watchlist</p>
          <h2 className="mt-1 text-xl font-black text-foreground">{text.dashboard.employeeRisk}</h2>
        </div>
        <div className="grid h-11 w-11 place-items-center rounded-2xl border border-game-risk/25 bg-game-risk/10 text-game-risk">
          <UsersRound size={20} />
        </div>
      </div>

      <div className="space-y-3">
        {mockEmployees
          .slice()
          .sort((a, b) => b.resignationRisk - a.resignationRisk)
          .slice(0, 3)
          .map((employee) => (
            <EmployeeRiskCard key={employee.id} employee={employee} />
          ))}
      </div>
    </section>
  );
};

export default EmployeeRiskPanel;
