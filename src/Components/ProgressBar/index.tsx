type ProgressBarVariant = "default" | "success" | "warning" | "risk" | "cash" | "trust" | "energy";

const variantClassName: Record<ProgressBarVariant, string> = {
  default: "bg-primary",
  success: "bg-game-success",
  warning: "bg-game-warning",
  risk: "bg-game-risk",
  cash: "bg-game-cash",
  trust: "bg-game-trust",
  energy: "bg-game-energy",
};

type ProgressBarProps = {
  value: number;
  variant?: ProgressBarVariant;
};

const ProgressBar = ({ value, variant = "default" }: ProgressBarProps) => {
  const safeValue = Math.max(0, Math.min(100, value));

  return (
    <div className="h-2 overflow-hidden rounded-full bg-game-panel-strong">
      <div className={`h-full rounded-full ${variantClassName[variant]}`} style={{ width: `${safeValue}%` }} />
    </div>
  );
};

export default ProgressBar;
