"use client";

import { CalendarCheck } from "lucide-react";
import { texts } from "@/Configs/Text";
import { mockAttendanceSummary } from "@/Data/mockGameState";
import { useSettingStore } from "@/Stores/useSettingStore";
import GameBadge from "@/Components/GameBadge";

const AttendanceSnapshot = () => {
  const language = useSettingStore((state) => state.language);
  const text = texts[language];

  const rows = [
    { label: text.dashboard.present, value: mockAttendanceSummary.present, variant: "success" as const },
    { label: text.dashboard.late, value: mockAttendanceSummary.late, variant: "warning" as const },
    { label: text.dashboard.absent, value: mockAttendanceSummary.absent, variant: "risk" as const },
    { label: text.dashboard.earlyOut, value: mockAttendanceSummary.earlyOut, variant: "energy" as const },
  ];

  return (
    <section className="rounded-3xl border border-border bg-game-panel/85 p-5 shadow-sm backdrop-blur-xl">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Today</p>
          <h2 className="mt-1 text-xl font-black text-foreground">{text.dashboard.attendanceSnapshot}</h2>
        </div>
        <div className="grid h-11 w-11 place-items-center rounded-2xl border border-game-energy/25 bg-game-energy/10 text-game-energy">
          <CalendarCheck size={20} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {rows.map((row) => (
          <div key={row.label} className="rounded-2xl border border-border bg-game-panel-soft p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-muted-foreground">{row.label}</p>
              <GameBadge variant={row.variant}>{row.value}</GameBadge>
            </div>
            <p className="mt-3 text-2xl font-black text-foreground">{row.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default AttendanceSnapshot;
