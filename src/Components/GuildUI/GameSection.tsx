import { useId, type ReactNode } from "react";

export default function GameSection({
  title,
  action,
  children,
  className = "",
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <section className={`game-section ${className}`} aria-labelledby={id}>
      <header className="game-section-heading">
        <h2 id={id}>{title}</h2>
        {action}
      </header>
      {children}
    </section>
  );
}
