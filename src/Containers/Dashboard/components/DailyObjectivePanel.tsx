"use client";

import { Gift } from "lucide-react";
import { texts } from "@/Configs/Text";
import { useGameStore } from "@/Stores/useGameStore";
import { useSettingStore } from "@/Stores/useSettingStore";
import GameBadge from "@/Components/GameBadge";
import ProgressBar from "@/Components/ProgressBar";

const DailyObjectivePanel = () => {
  const language = useSettingStore((state) => state.language);
  const objectives = useGameStore((state) => state.objectives);
  const text = texts[language];

  return (
    <section className="rounded-3xl border border-border bg-game-panel/85 p-5 shadow-sm backdrop-blur-xl">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Quest Board</p>
          <h2 className="mt-1 text-xl font-black text-foreground">{text.dashboard.dailyObjective}</h2>
        </div>
        <div className="grid h-11 w-11 place-items-center rounded-2xl border border-game-exp/25 bg-game-exp/10 text-game-exp">
          <Gift size={20} />
        </div>
      </div>

      <div className="space-y-3">
        {objectives.map((objective) => {
          const percent = (objective.progress / objective.target) * 100;

          return (
            <article key={objective.id} className="rounded-2xl border border-border bg-game-panel-soft p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-black text-foreground">{objective.title[language]}</h3>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">{objective.description[language]}</p>
                </div>
                <GameBadge variant={percent >= 100 ? "success" : "energy"}>
                  {objective.progress}/{objective.target}
                </GameBadge>
              </div>

              <div className="mt-4">
                <ProgressBar value={percent} variant={percent >= 100 ? "success" : "energy"} />
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {typeof objective.reward.officeCash === "number" ? (
                  <GameBadge variant="cash">+${objective.reward.officeCash}</GameBadge>
                ) : null}
                {typeof objective.reward.employeeTrust === "number" ? (
                  <GameBadge variant="trust">+{objective.reward.employeeTrust} Trust</GameBadge>
                ) : null}
                {typeof objective.reward.reputation === "number" ? (
                  <GameBadge variant="success">+{objective.reward.reputation} Rep</GameBadge>
                ) : null}
                {typeof objective.reward.recruitmentCredits === "number" ? (
                  <GameBadge variant="energy">+{objective.reward.recruitmentCredits} Credits</GameBadge>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};

export default DailyObjectivePanel;
