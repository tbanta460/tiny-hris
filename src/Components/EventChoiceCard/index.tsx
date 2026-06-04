"use client";

import { AlertTriangle, CheckCircle2, CircleDollarSign, HeartHandshake, ShieldCheck } from "lucide-react";
import { useSettingStore } from "@/Stores/useSettingStore";
import type { GameEvent } from "@/Types/game";
import GameBadge from "@/Components/GameBadge";
import GameButton from "@/Components/GameButton";

type EventChoiceCardProps = {
  event: GameEvent;
  onResolve: (choiceId: string) => void;
};

const EventChoiceCard = ({ event, onResolve }: EventChoiceCardProps) => {
  const language = useSettingStore((state) => state.language);

  const severityVariant = event.severity === "high" ? "risk" : event.severity === "medium" ? "warning" : "success";

  return (
    <article className="rounded-3xl border border-border bg-game-panel/85 p-5 shadow-sm backdrop-blur-xl">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <GameBadge variant={severityVariant}>{event.severity.toUpperCase()}</GameBadge>
            <GameBadge>{event.type.toUpperCase()}</GameBadge>
          </div>
          <h3 className="mt-3 text-xl font-black text-foreground">{event.title[language]}</h3>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{event.description[language]}</p>
        </div>

        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-game-warning/30 bg-game-warning/10 text-game-warning">
          <AlertTriangle size={22} />
        </div>
      </div>

      <div className="mt-5 grid gap-3 xl:grid-cols-3">
        {event.choices.map((choice) => (
          <div key={choice.id} className="rounded-2xl border border-border bg-game-panel-soft p-4">
            <h4 className="font-black text-foreground">{choice.label[language]}</h4>
            <p className="mt-2 min-h-10 text-xs leading-5 text-muted-foreground">{choice.description[language]}</p>

            <div className="mt-4 flex flex-wrap gap-2">
              {typeof choice.effects.officeCash === "number" ? (
                <GameBadge variant={choice.effects.officeCash >= 0 ? "cash" : "risk"}>
                  <CircleDollarSign size={13} /> {choice.effects.officeCash >= 0 ? "+" : ""}{choice.effects.officeCash}
                </GameBadge>
              ) : null}
              {typeof choice.effects.employeeTrust === "number" ? (
                <GameBadge variant={choice.effects.employeeTrust >= 0 ? "trust" : "risk"}>
                  <HeartHandshake size={13} /> {choice.effects.employeeTrust >= 0 ? "+" : ""}{choice.effects.employeeTrust}
                </GameBadge>
              ) : null}
              {typeof choice.effects.reputation === "number" ? (
                <GameBadge variant={choice.effects.reputation >= 0 ? "success" : "risk"}>
                  <ShieldCheck size={13} /> {choice.effects.reputation >= 0 ? "+" : ""}{choice.effects.reputation}
                </GameBadge>
              ) : null}
            </div>

            <GameButton className="mt-4 w-full" onClick={() => onResolve(choice.id)} variant="secondary">
              <CheckCircle2 size={16} /> Resolve
            </GameButton>
          </div>
        ))}
      </div>
    </article>
  );
};

export default EventChoiceCard;
