"use client";

import { Banknote, HeartHandshake, ShieldCheck, Sparkles } from "lucide-react";
import GameShell from "@/Components/GameShell";
import GameStatCard from "@/Components/GameStatCard";
import { texts } from "@/Configs/Text";
import { useGameStore } from "@/Stores/useGameStore";
import { useSettingStore } from "@/Stores/useSettingStore";
import ActiveEventPanel from "./components/ActiveEventPanel";
import AttendanceSnapshot from "./components/AttendanceSnapshot";
import DailyObjectivePanel from "./components/DailyObjectivePanel";
import EmployeeRiskPanel from "./components/EmployeeRiskPanel";

const DashboardContainer = () => {
  const language = useSettingStore((state) => state.language);
  const stats = useGameStore((state) => state.stats);
  const text = texts[language];

  return (
    <GameShell>
      <div className="space-y-6">
        <section className="overflow-hidden rounded-3xl border border-border bg-game-panel/80 p-6 shadow-sm backdrop-blur-xl lg:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">TinyHRIS · Command Mode</p>
              <h1 className="mt-3 text-3xl font-black tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                {text.dashboard.header}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
                {text.dashboard.subheader}
              </p>
            </div>

            <div className="rounded-2xl border border-primary/20 bg-primary/10 px-4 py-3 text-primary">
              <p className="text-xs font-bold uppercase tracking-[0.2em]">Simulation Day</p>
              <p className="mt-1 text-2xl font-black">{text.common.day} {stats.currentDay}</p>
            </div>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <GameStatCard
            change={350}
            helper="Operational budget"
            icon={<Banknote size={22} />}
            label={text.stats.officeCash}
            tone="cash"
            value={`$${stats.officeCash.toLocaleString("en-US")}`}
          />
          <GameStatCard
            change={2}
            helper="Public hiring image"
            icon={<ShieldCheck size={22} />}
            label={text.stats.reputation}
            tone="trust"
            value={`${stats.reputation}%`}
          />
          <GameStatCard
            change={-1}
            helper="Internal morale"
            icon={<HeartHandshake size={22} />}
            label={text.stats.employeeTrust}
            tone="energy"
            value={`${stats.employeeTrust}%`}
          />
          <GameStatCard
            change={1}
            helper="Hiring resources"
            icon={<Sparkles size={22} />}
            label={text.stats.recruitmentCredits}
            tone="exp"
            value={stats.recruitmentCredits}
          />
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-6">
            <ActiveEventPanel />
          </div>

          <div className="space-y-6">
            <DailyObjectivePanel />
            <AttendanceSnapshot />
            <EmployeeRiskPanel />
          </div>
        </section>
      </div>
    </GameShell>
  );
};

export default DashboardContainer;
