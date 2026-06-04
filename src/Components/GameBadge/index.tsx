import type { ReactNode } from "react";

type GameBadgeVariant = "default" | "success" | "warning" | "risk" | "cash" | "trust" | "energy";

const variantClassName: Record<GameBadgeVariant, string> = {
  default: "border-border bg-game-panel-soft text-muted-foreground",
  success: "border-game-success/30 bg-game-success/10 text-game-success",
  warning: "border-game-warning/30 bg-game-warning/10 text-game-warning",
  risk: "border-game-risk/30 bg-game-risk/10 text-game-risk",
  cash: "border-game-cash/30 bg-game-cash/10 text-game-cash",
  trust: "border-game-trust/30 bg-game-trust/10 text-game-trust",
  energy: "border-game-energy/30 bg-game-energy/10 text-game-energy",
};

type GameBadgeProps = {
  children: ReactNode;
  variant?: GameBadgeVariant;
};

const GameBadge = ({ children, variant = "default" }: GameBadgeProps) => {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${variantClassName[variant]}`}>
      {children}
    </span>
  );
};

export default GameBadge;
