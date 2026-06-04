import type { ButtonHTMLAttributes, ReactNode } from "react";

type GameButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "success";

const variantClassName: Record<GameButtonVariant, string> = {
  primary: "border-primary/40 bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_0_24px_color-mix(in_oklch,var(--game-glow)_20%,transparent)]",
  secondary: "border-border bg-game-panel-soft text-foreground hover:bg-game-panel-strong",
  ghost: "border-transparent bg-transparent text-muted-foreground hover:bg-game-panel-soft hover:text-foreground",
  danger: "border-game-risk/40 bg-game-risk/15 text-game-risk hover:bg-game-risk/25",
  success: "border-game-success/40 bg-game-success/15 text-game-success hover:bg-game-success/25",
};

type GameButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: GameButtonVariant;
};

const GameButton = ({ children, variant = "primary", className = "", ...props }: GameButtonProps) => {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50 ${variantClassName[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

export default GameButton;
