"use client";

import { Camera, ShieldCheck } from "lucide-react";
import { texts } from "@/Configs/Text";
import { useSettingStore } from "@/Stores/useSettingStore";
import GameBadge from "@/Components/GameBadge";
import GameButton from "@/Components/GameButton";

const CameraBonusCard = () => {
  const language = useSettingStore((state) => state.language);
  const text = texts[language];

  return (
    <section className="rounded-3xl border border-border bg-game-panel/85 p-6 shadow-sm backdrop-blur-xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Optional Validation</p>
          <h2 className="mt-1 text-2xl font-black text-foreground">{text.attendance.cameraBonus}</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{text.attendance.cameraBonusDescription}</p>
        </div>
        <div className="grid h-14 w-14 place-items-center rounded-2xl border border-game-trust/25 bg-game-trust/10 text-game-trust">
          <Camera size={26} />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <GameBadge variant="trust"><ShieldCheck size={13} /> +2 Trust</GameBadge>
        <GameBadge variant="success">+2 Discipline</GameBadge>
      </div>

      <GameButton className="mt-5 w-full" disabled variant="secondary">
        Camera Test Soon
      </GameButton>
    </section>
  );
};

export default CameraBonusCard;
