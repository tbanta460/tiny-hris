"use client";

import { Gift, Sparkles } from "lucide-react";
import { texts } from "@/Configs/Text";
import { useGameStore } from "@/Stores/useGameStore";
import { useSettingStore } from "@/Stores/useSettingStore";
import GameBadge from "@/Components/GameBadge";
import GameButton from "@/Components/GameButton";

const DailyRewardCard = () => {
  const language = useSettingStore((state) => state.language);
  const attendanceStatus = useGameStore((state) => state.attendanceStatus);
  const rewardClaimed = useGameStore((state) => state.rewardClaimed);
  const claimDailyReward = useGameStore((state) => state.claimDailyReward);
  const text = texts[language];

  return (
    <section className="rounded-3xl border border-border bg-game-panel/85 p-6 shadow-sm backdrop-blur-xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Reward Chest</p>
          <h2 className="mt-1 text-2xl font-black text-foreground">{text.attendance.dailyReward}</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">+ $150 Office Cash · +1 Recruitment Credit</p>
        </div>
        <div className="grid h-14 w-14 place-items-center rounded-2xl border border-game-cash/25 bg-game-cash/10 text-game-cash">
          <Gift size={26} />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <GameBadge variant="cash">+$150</GameBadge>
        <GameBadge variant="energy"><Sparkles size={13} /> +1 Credit</GameBadge>
      </div>

      <GameButton
        className="mt-5 w-full"
        disabled={rewardClaimed || attendanceStatus === "not-started"}
        onClick={claimDailyReward}
        variant="primary"
      >
        {rewardClaimed ? text.attendance.rewardClaimed : text.attendance.claimReward}
      </GameButton>
    </section>
  );
};

export default DailyRewardCard;
