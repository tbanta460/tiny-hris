"use client";

import { Flame, UserRound } from "lucide-react";
import { useSettingStore } from "@/Stores/useSettingStore";
import type { Employee } from "@/Types/employee";
import GameBadge from "@/Components/GameBadge";
import ProgressBar from "@/Components/ProgressBar";

type EmployeeRiskCardProps = {
  employee: Employee;
};

const EmployeeRiskCard = ({ employee }: EmployeeRiskCardProps) => {
  const language = useSettingStore((state) => state.language);
  const riskVariant = employee.resignationRisk >= 60 ? "risk" : employee.resignationRisk >= 35 ? "warning" : "success";

  return (
    <article className="rounded-2xl border border-border bg-game-panel/80 p-4 backdrop-blur-xl">
      <div className="flex items-start gap-3">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-primary/25 bg-primary/10 text-sm font-black text-primary">
          {employee.avatar || <UserRound size={18} />}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="truncate font-black text-foreground">{employee.name}</h3>
              <p className="text-xs text-muted-foreground">{employee.role[language]} · {employee.department}</p>
            </div>
            <GameBadge variant={riskVariant}>
              <Flame size={13} /> {employee.resignationRisk}%
            </GameBadge>
          </div>

          <div className="mt-4 space-y-3">
            <div>
              <div className="mb-1 flex justify-between text-xs font-semibold text-muted-foreground">
                <span>Mood</span>
                <span>{employee.mood}%</span>
              </div>
              <ProgressBar value={employee.mood} variant="trust" />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs font-semibold text-muted-foreground">
                <span>Performance</span>
                <span>{employee.performance}%</span>
              </div>
              <ProgressBar value={employee.performance} variant="energy" />
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};

export default EmployeeRiskCard;
