"use client";
import { formatMoney } from "@/Data/currency";

import Link from "next/link";
import {
  X,
  Sword,
  BowArrow,
  Sparkles,
  Sun,
  ArrowUpRight,
  Coins,
  type LucideIcon,
} from "lucide-react";
import {
  useEffect,
  useRef,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import { STATUS_LABELS, roman } from "@/Data/guildPrototype";
import type { Adventurer, AdventurerJob } from "@/Types/guild";

export const jobIcons: Record<AdventurerJob, LucideIcon> = {
  Warrior: Sword,
  Archer: BowArrow,
  Mage: Sparkles,
  Priest: Sun,
};
export function GuildEmblem({ small = false }: { small?: boolean }) {
  return (
    <svg
      width={small ? 28 : 48}
      height={small ? 28 : 48}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M32 4 54 13v20c0 13-14 23-22 28C24 56 10 46 10 33V13Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M32 13v36m0-15C20 34 18 24 18 24s12-1 14 10Zm0-7c11 0 13-10 13-10s-12-1-13 10Zm0 15c11 0 13-10 13-10s-12-1-13 10Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle cx="32" cy="10" r="1.5" fill="currentColor" />
    </svg>
  );
}
export function Portrait({
  member,
  size = "medium",
}: {
  member: Pick<Adventurer, "name" | "job" | "accent">;
  size?: "small" | "medium" | "large" | "hero";
}) {
  const Icon = jobIcons[member.job];
  return (
    <div
      className={`g-portrait g-portrait-${size} g-accent-${member.accent}`}
      role="img"
      aria-label={`Portrait of ${member.name}`}
    >
      <svg viewBox="0 0 100 110" aria-hidden="true">
        <path className="g-portrait-aura" d="M0 0h100v110H0z" />
        <circle
          cx="50"
          cy="46"
          r="30"
          fill="none"
          stroke="currentColor"
          strokeOpacity=".18"
        />
        <path
          d="M8 110c1-23 19-38 42-38s42 15 42 38Z"
          fill="currentColor"
          opacity=".85"
        />
        <path d="m32 77 18 14 18-14-7 33H39Z" fill="#e5d4b0" />
        <path d="M41 62h18v19l-9 9-9-9Z" fill="#bd9378" />
        <ellipse cx="50" cy="46" rx="18" ry="24" fill="#d9b394" />
        <path
          d={
            member.job === "Warrior"
              ? "M31 43c-4-22 33-37 39-7l-4 20-4-23-28 10 1 18-5-9Z"
              : member.job === "Mage"
                ? "M27 57c-4-31 8-43 23-43 27 0 26 35 24 57L64 61l-4-30-18 12-6 22Z"
                : member.job === "Priest"
                  ? "M27 46c0-25 45-30 46 1l-8-8-7-12-25 20v23l-8 7Z"
                  : "M26 58c-1-35 13-44 26-44 24 0 27 29 20 47l-6-28-28 14-4 21Z"
          }
          fill={member.accent === "gold" ? "#8c6949" : "#343a31"}
        />
        <path
          d="M40 48h4m12 0h4"
          stroke="#544438"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="m47 59 5 1 4-2"
          stroke="#9b705d"
          strokeWidth="1.5"
          fill="none"
        />
        <path
          d="m17 100 17-21 7 31m42-10L66 79l-7 31"
          stroke="#f4e8ce"
          strokeOpacity=".45"
          fill="none"
        />
        <path d="M8 108h84" stroke="#f4e8ce" strokeOpacity=".3" />
      </svg>
      <span className="g-portrait-class">
        <Icon size={size === "hero" ? 18 : 11} />
      </span>
    </div>
  );
}
export function Badge({
  children,
  tone = "neutral",
  dot = false,
}: {
  children: ReactNode;
  tone?: string;
  dot?: boolean;
}) {
  return (
    <span className={`g-badge g-badge-${tone}`}>
      {dot ? <i /> : null}
      {children}
    </span>
  );
}
export function MemberStatus({ member }: { member: Adventurer }) {
  if (member.status === "dead") return <Badge tone="rust">Fallen</Badge>;
  const needsCare = !!member.injury && member.status !== "treatment";
  return (
    <Badge
      tone={
        needsCare
          ? "rust"
          : member.status === "ready"
            ? "green"
            : member.status === "academy"
              ? "violet"
              : member.status === "expedition"
                ? "blue"
                : "gold"
      }
      dot
    >
      {needsCare ? "Needs treatment" : STATUS_LABELS[member.status]}
    </Badge>
  );
}
export function JobLabel({
  member,
}: {
  member: Pick<Adventurer, "job" | "rank">;
}) {
  const Icon = jobIcons[member.job];
  return (
    <span className="g-job-label">
      <Icon size={13} />
      {member.job} <span className="g-rank">{roman(member.rank)}</span>
    </span>
  );
}
export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
}) {
  return (
    <button
      type="button"
      {...props}
      className={`g-button g-button-${variant} ${className}`}
    >
      {children}
    </button>
  );
}
export function Panel({
  title,
  eyebrow,
  action,
  children,
  className = "",
}: {
  title: string;
  eyebrow?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`g-panel ${className}`}>
      <div className="g-panel-heading">
        <div>
          {eyebrow ? <span className="g-eyebrow">{eyebrow}</span> : null}
          <h2>{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
export function TextLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className="g-text-link">
      {children}
      <ArrowUpRight size={14} />
    </Link>
  );
}
export function Meter({
  value,
  tone = "green",
  label,
}: {
  value: number;
  tone?: string;
  label?: string;
}) {
  return (
    <div
      className="g-meter"
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
    >
      <span
        className={`g-fill-${tone}`}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}
export function Money({ amount }: { amount: number | string }) {
  return (
    <span className="g-gold">
      <Coins size={14} />
      {typeof amount === "number" ? formatMoney(amount) : amount}
    </span>
  );
}
export function EmptyState({
  icon: Icon = Sparkles,
  title,
  description,
  children,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="g-empty">
      <Icon size={30} strokeWidth={1.2} />
      <h3>{title}</h3>
      {description ? <p>{description}</p> : null}
      {children}
    </div>
  );
}
export function Drawer({
  title,
  eyebrow,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  eyebrow?: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "Tab") {
        const targets = ref.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled),a[href],input,select,textarea,[tabindex="0"]',
        );
        if (!targets?.length) return;
        const first = targets[0],
          last = targets[targets.length - 1];
        if (
          event.shiftKey &&
          (document.activeElement === first ||
            document.activeElement === ref.current)
        ) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = old;
      document.removeEventListener("keydown", key);
      previous?.focus();
    };
  }, [onClose]);
  return (
    <div className="g-overlay">
      <button className="g-scrim" aria-label="Close panel" onClick={onClose} />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`g-drawer ${wide ? "g-drawer-wide" : ""}`}
      >
        <div className="g-drawer-heading">
          <div>
            {eyebrow ? <span className="g-eyebrow">{eyebrow}</span> : null}
            <h2>{title}</h2>
          </div>
          <button
            className="g-icon-button"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
        <div className="g-drawer-body">{children}</div>
      </div>
    </div>
  );
}
