"use client";

import { Inbox } from "lucide-react";
import { texts } from "@/Configs/Text";
import { useGameStore } from "@/Stores/useGameStore";
import { useSettingStore } from "@/Stores/useSettingStore";
import EventChoiceCard from "@/Components/EventChoiceCard";

const ActiveEventPanel = () => {
  const language = useSettingStore((state) => state.language);
  const events = useGameStore((state) => state.events);
  const resolveEvent = useGameStore((state) => state.resolveEvent);
  const text = texts[language];

  const handleResolve = (eventId: string, choiceId: string) => {
    const event = events.find((item) => item.id === eventId);
    const choice = event?.choices.find((item) => item.id === choiceId);

    if (!choice) return;

    resolveEvent(eventId, choice.effects);
  };

  return (
    <section className="space-y-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Decision Mode</p>
        <h2 className="mt-1 text-2xl font-black text-foreground">{text.dashboard.activeEvents}</h2>
      </div>

      {events.length > 0 ? (
        <div className="space-y-4">
          {events.map((event) => (
            <EventChoiceCard key={event.id} event={event} onResolve={(choiceId) => handleResolve(event.id, choiceId)} />
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-border bg-game-panel/85 p-8 text-center shadow-sm backdrop-blur-xl">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-game-success/25 bg-game-success/10 text-game-success">
            <Inbox size={24} />
          </div>
          <h3 className="mt-4 text-xl font-black text-foreground">{text.dashboard.noEvent}</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{text.dashboard.noEventDescription}</p>
        </div>
      )}
    </section>
  );
};

export default ActiveEventPanel;
