import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

type GameStatTone = "cash" | "trust" | "risk" | "exp" | "energy" | "default";

const toneClassName: Record<GameStatTone, string> = {
  cash: "text-game-cash bg-game-cash/10 border-game-cash/20",
  trust: "text-game-trust bg-game-trust/10 border-game-trust/20",
  risk: "text-game-risk bg-game-risk/10 border-game-risk/20",
  exp: "text-game-exp bg-game-exp/10 border-game-exp/20",
  energy: "text-game-energy bg-game-energy/10 border-game-energy/20",
  default: "text-primary bg-primary/10 border-primary/20",
};

type GameStatCardProps = {
  label: string;
  value: string | number;
  helper?: string;
  change?: number;
  icon?: ReactNode;
  tone?: GameStatTone;
};

const GameStatCard = ({ label, value, helper, change, icon, tone = "default" }: GameStatCardProps) => {
  const isPositive = typeof change === "number" && change >= 0;

  return (
    <article className="rounded-2xl border border-border bg-game-panel/85 p-4 shadow-sm backdrop-blur-xl">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{label}</p>
          <h3 className="mt-2 text-2xl font-black text-foreground">{value}</h3>
        </div>

        {icon ? (
          <div className={`rounded-2xl border p-3 ${toneClassName[tone]}`}>
            {icon}
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="line-clamp-1 text-xs text-muted-foreground">{helper}</p>

        {typeof change === "number" ? (
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-bold ${isPositive ? "bg-game-success/10 text-game-success" : "bg-game-risk/10 text-game-risk"}`}>
            {isPositive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {isPositive ? "+" : ""}{change}
          </span>
        ) : null}
      </div>
    </article>
  );
};

export default GameStatCard;
