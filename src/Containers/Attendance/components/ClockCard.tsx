"use client";

import { Clock3, LogIn, LogOut } from "lucide-react";
import { texts } from "@/Configs/Text";
import { useGameStore } from "@/Stores/useGameStore";
import { useSettingStore } from "@/Stores/useSettingStore";
import GameBadge from "@/Components/GameBadge";
import GameButton from "@/Components/GameButton";

const ClockCard = () => {
  const language = useSettingStore((state) => state.language);
  const attendanceStatus = useGameStore((state) => state.attendanceStatus);
  const clockIn = useGameStore((state) => state.clockIn);
  const clockOut = useGameStore((state) => state.clockOut);
  const text = texts[language];

  const statusLabel = {
    "not-started": text.attendance.notStarted,
    working: text.attendance.working,
    "clocked-out": text.attendance.clockedOut,
  }[attendanceStatus];

  const statusVariant = attendanceStatus === "working" ? "success" : attendanceStatus === "clocked-out" ? "energy" : "warning";

  return (
    <section className="rounded-3xl border border-border bg-game-panel/85 p-6 shadow-sm backdrop-blur-xl">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Player Attendance</p>
          <h2 className="mt-1 text-2xl font-black text-foreground">{text.attendance.currentStatus}</h2>
          <div className="mt-3">
            <GameBadge variant={statusVariant}>{statusLabel}</GameBadge>
          </div>
        </div>

        <div className="grid h-14 w-14 place-items-center rounded-2xl border border-game-energy/25 bg-game-energy/10 text-game-energy">
          <Clock3 size={26} />
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <GameButton disabled={attendanceStatus !== "not-started"} onClick={clockIn} variant="success">
          <LogIn size={18} /> {text.attendance.clockIn}
        </GameButton>
        <GameButton disabled={attendanceStatus !== "working"} onClick={clockOut} variant="secondary">
          <LogOut size={18} /> {text.attendance.clockOut}
        </GameButton>
      </div>

      <p className="mt-4 text-sm leading-6 text-muted-foreground">
        {attendanceStatus === "not-started" ? text.attendance.clockInReward : text.attendance.alreadyClockedIn}
      </p>
    </section>
  );
};

export default ClockCard;
