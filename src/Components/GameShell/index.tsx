"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  Activity,
  Banknote,
  BriefcaseBusiness,
  Building2,
  CalendarCheck,
  CalendarDays,
  Clock3,
  Gauge,
  HandCoins,
  LayoutDashboard,
  Menu,
  ShieldCheck,
  Sparkles,
  UsersRound,
  X,
} from "lucide-react";
import { useState } from "react";
import { texts } from "@/Configs/Text";
import { useGameStore } from "@/Stores/useGameStore";
import { useSettingStore } from "@/Stores/useSettingStore";
import { buildGameCalendarDisplay } from "@/Utils/gameCalendar";
import GameBadge from "@/Components/GameBadge";
import LanguageSwitcher from "@/Components/LanguageSwitcher";
import type { GameStats } from "@/Types/game";

type GameShellProps = {
  children: ReactNode;
  statsOverride?: GameStats;
  energy?: number;
};

const GameShell = ({ children, statsOverride, energy }: GameShellProps) => {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const language = useSettingStore((state) => state.language);
  const localStats = useGameStore((state) => state.stats);
  const stats = statsOverride ?? localStats;
  const text = texts[language];
  const calendar = buildGameCalendarDisplay(stats, language);

  const navigationItems = [
    { label: text.gameShell.dashboard, href: "/dashboard", icon: LayoutDashboard, enabled: true },
    { label: text.gameShell.attendance, href: "/attendance", icon: Clock3, enabled: true },
    { label: text.gameShell.timeManagement, href: "/time-management", icon: CalendarCheck, enabled: true },
    { label: text.gameShell.employeeActivity, href: "/employee-activity", icon: Activity, enabled: true },
    { label: text.gameShell.payroll, href: "/payroll", icon: HandCoins, enabled: true },
    { label: text.gameShell.recruitment, href: "/recruitment", icon: UsersRound, enabled: true },
    { label: text.gameShell.companyProgress, href: "/company-progress", icon: Building2, enabled: true },
  ];

  const sidebar = (
    <aside className="flex h-full flex-col border-r border-border bg-game-panel/80 p-4 backdrop-blur-xl">
      <div className="flex items-center gap-3 rounded-2xl border border-border bg-game-panel-soft p-3">
        <div className="grid h-11 w-11 place-items-center rounded-2xl border border-primary/30 bg-primary/15 text-primary">
          <BriefcaseBusiness size={22} />
        </div>
        <div>
          <h1 className="text-lg font-black leading-none text-foreground">{text.gameShell.title}</h1>
          <p className="mt-1 text-xs font-semibold text-muted-foreground">{text.gameShell.subtitle}</p>
        </div>
      </div>

      <nav className="mt-6 space-y-2">
        {navigationItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (pathname === "/" && item.href === "/dashboard");

          if (!item.enabled) {
            return (
              <div
                key={item.href}
                className="flex cursor-not-allowed items-center justify-between rounded-2xl border border-transparent px-3 py-3 text-sm font-bold text-muted-foreground/60"
              >
                <span className="flex items-center gap-3">
                  <Icon size={18} />
                  {item.label}
                </span>
                <span className="rounded-full bg-game-panel-strong px-2 py-0.5 text-[10px] uppercase">{text.common.soon}</span>
              </div>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setIsMobileMenuOpen(false)}
              className={`flex items-center gap-3 rounded-2xl border px-3 py-3 text-sm font-bold ${isActive ? "border-primary/30 bg-primary/15 text-primary shadow-[0_0_24px_color-mix(in_oklch,var(--game-glow)_16%,transparent)]" : "border-transparent text-muted-foreground hover:border-border hover:bg-game-panel-soft hover:text-foreground"}`}
            >
              <Icon size={18} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto rounded-2xl border border-game-success/25 bg-game-success/10 p-4 text-game-success">
        <div className="flex items-center gap-2 text-sm font-black">
          <ShieldCheck size={18} />
          {text.gameShell.systemOnline}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {text.calendar.yearPrefix}{calendar.gameYear} · {calendar.date}
        </p>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="fixed inset-y-0 left-0 z-40 hidden w-72 lg:block">{sidebar}</div>

      {isMobileMenuOpen ? (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-md lg:hidden">
          <div className="h-full w-80 max-w-[86vw]">{sidebar}</div>
          <button
            aria-label={text.common.close}
            className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full border border-border bg-game-panel text-foreground"
            onClick={() => setIsMobileMenuOpen(false)}
            type="button"
          >
            <X size={18} />
          </button>
        </div>
      ) : null}

      <main className="lg:pl-72">
        <header className="sticky top-0 z-30 border-b border-border bg-background/80 px-4 py-3 backdrop-blur-xl sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                aria-label={text.common.openMenu}
                className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-game-panel lg:hidden"
                onClick={() => setIsMobileMenuOpen(true)}
                type="button"
              >
                <Menu size={18} />
              </button>

              <GameBadge variant="energy">
                <Gauge size={14} /> {text.common.day} {stats.currentDay}
              </GameBadge>
              <GameBadge variant="trust">
                <CalendarDays size={14} /> {text.calendar.yearPrefix}{calendar.gameYear}
              </GameBadge>
              <GameBadge variant="default">
                {calendar.date} · {text.calendar[calendar.phaseKey]}
              </GameBadge>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <GameBadge variant="cash">
                <Banknote size={14} /> ${stats.officeCash.toLocaleString("en-US")}
              </GameBadge>
              <GameBadge variant="trust">
                <ShieldCheck size={14} /> {stats.employeeTrust}%
              </GameBadge>
              <GameBadge variant="energy">
                <Sparkles size={14} /> {energy === undefined ? stats.recruitmentCredits : `${energy} Energy`}
              </GameBadge>
              <LanguageSwitcher />
            </div>
          </div>
        </header>

        <div className="p-4 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
};

export default GameShell;
