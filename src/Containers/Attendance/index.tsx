"use client";

import { CalendarClock } from "lucide-react";
import GameShell from "@/Components/GameShell";
import GameStatCard from "@/Components/GameStatCard";
import { texts } from "@/Configs/Text";
import { useGameStore } from "@/Stores/useGameStore";
import { useSettingStore } from "@/Stores/useSettingStore";
import CameraBonusCard from "./components/CameraBonusCard";
import ClockCard from "./components/ClockCard";
import DailyRewardCard from "./components/DailyRewardCard";

const AttendanceContainer = () => {
  const language = useSettingStore((state) => state.language);
  const attendanceStatus = useGameStore((state) => state.attendanceStatus);
  const stats = useGameStore((state) => state.stats);
  const text = texts[language];

  const statusLabel = {
    "not-started": text.attendance.notStarted,
    working: text.attendance.working,
    "clocked-out": text.attendance.clockedOut,
  }[attendanceStatus];

  return (
    <GameShell>
      <div className="space-y-6">
        <section className="rounded-3xl border border-border bg-game-panel/80 p-6 shadow-sm backdrop-blur-xl lg:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">TinyHRIS · Attendance Mode</p>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            {text.attendance.header}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            {text.attendance.subheader}
          </p>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          <GameStatCard
            helper={text.attendance.officeTime}
            icon={<CalendarClock size={22} />}
            label={text.attendance.currentStatus}
            tone="energy"
            value={statusLabel}
          />
          <GameStatCard
            helper="Daily operation budget"
            label={text.stats.officeCash}
            tone="cash"
            value={`$${stats.officeCash.toLocaleString("en-US")}`}
          />
          <GameStatCard
            helper="Internal morale"
            label={text.stats.employeeTrust}
            tone="trust"
            value={`${stats.employeeTrust}%`}
          />
        </section>

        <section className="grid gap-6 xl:grid-cols-[1fr_0.9fr]">
          <ClockCard />
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-1">
            <DailyRewardCard />
            <CameraBonusCard />
          </div>
        </section>
      </div>
    </GameShell>
  );
};

export default AttendanceContainer;
