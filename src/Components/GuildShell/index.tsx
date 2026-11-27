"use client";
import GovernmentStatus from "./components/GovernmentStatus";
import { governmentLocked } from "@/Data/government";
import "./government.css";
import Link from "next/link";
import GuildLogo from "@/Components/GuildBrand";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  ArrowRight,
  Backpack,
  Bell,
  BookOpen,
  Building2,
  ChevronRight,
  CircleHelp,
  GraduationCap,
  Coins,
  LayoutGrid,
  Menu,
  RotateCcw,
  ScrollText,
  Castle,
  Swords,
  Ship,
  UserRoundPlus,
  UsersRound,
  X,
} from "lucide-react";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { guildLevel, xpForLevel } from "@/Data/monsterAttack";
import { formatMoney } from "@/Data/guildPrototype";
import { calendarLabel } from "@/Data/calendar";
import { Button, Drawer } from "@/Components/GuildUI";
import { useLogoutMutation } from "@/Stores/api/auth/useLogoutMutation";
import NextDayPanel from "./components/NextDayPanel";
import DaySummary from "./components/DaySummary";
import "./guild.css";
import "@/Components/MemberSkills/skills.css";
import "./medieval.css";
import "@/Components/GuildWorld/world.css";
import "@/Components/GuildWorld/atlas.css";
import "@/Components/GuildWorld/attacks.css";
import "./compact.css";
import "./members.css";
import "./relations.css";
import "./graduation.css";
import "@/Containers/GuildRequests/components/mission.css";
import "@/Components/GuildWorld/epidemic.css";
import "@/Components/GuildWorld/forest.css";
import "./game-theme.css";
import "./game-layout.css";

const navigationGroups = [
  {
    label: "Guild",
    items: [
      { href: "/dashboard", label: "Guild Home", icon: LayoutGrid },
      { href: "/requests", label: "Request Board", icon: ScrollText },
      { href: "/stories", label: "Stories", icon: BookOpen },
    ],
  },
  {
    label: "Adventurers",
    items: [
      { href: "/adventurers", label: "Guild Members", icon: UsersRound },
      { href: "/recruitment", label: "Recruitment", icon: UserRoundPlus },
      { href: "/jobs", label: "Jobs & Skills", icon: GraduationCap },
      { href: "/inventory", label: "Equipment", icon: Backpack },
    ],
  },
  {
    label: "World & exploration",
    items: [
      { href: "/world/silverdeep", label: "Dungeon", icon: Castle },
      { href: "/monsters", label: "Monster Bestiary", icon: Swords },
      { href: "/imports", label: "Imports & Supplies", icon: Ship },
      {
        href: "/institutions",
        label: "Institutions & Relations",
        icon: Building2,
      },
    ],
  },
  {
    label: "Records",
    items: [{ href: "/reports", label: "Report Ledger", icon: BookOpen }],
  },
];

export default function GuildShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const state = useGuildData();
  const logout = useLogoutMutation();
  const { notice, dismissNotice } = state;
  const [mobile, setMobile] = useState(false);
  const [panel, setPanel] = useState<
    "next" | "summary" | "settings" | "reset" | null
  >(null);
  const close = useCallback(() => setPanel(null), []);
  const summary = useCallback(() => setPanel("summary"), []);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => dismissNotice(), 6500);
    return () => window.clearTimeout(timer);
  }, [notice, dismissNotice]);
  const locked = governmentLocked(state.government);
  const closed = state.government?.phase === "closed";
  const unread = state.counts.unread;
  const level = state.eventSystem ? guildLevel(state.eventSystem.guildXp) : 1;
  const xp = state.eventSystem
    ? state.eventSystem.guildXp - xpForLevel(level)
    : 0;
  const needed = xpForLevel(level + 1) - xpForLevel(level);
  const navigate = () => {
    setMobile(false);
    setPanel(null);
  };
  const sidebar = (
    <>
      <Link href="/dashboard" className="g-brand" onClick={navigate}>
        <span>
          <GuildLogo priority />
          <small>VALENWOOD</small>
        </span>
      </Link>
      <Link
        href="/guild"
        onClick={navigate}
        className="shell-progress"
        aria-label={`Guild level ${level}, ${xp} of ${needed} EXP`}
      >
        <span>
          <strong>Level {level}</strong>
          <small>
            {xp}/{needed} EXP
          </small>
        </span>
        <progress value={xp} max={needed} aria-label="Guild experience" />
      </Link>
      <nav aria-label="Guild navigation">
        {navigationGroups.map((group) => (
          <div
            className="shell-nav-group"
            role="group"
            aria-label={group.label}
            key={group.label}
          >
            <h2>{group.label}</h2>
            {group.items.map(({ href, label, icon: Icon }) => {
              const active =
                path === href ||
                (href === "/dashboard" &&
                  (path === "/" ||
                    (path.startsWith("/world/") &&
                      path !== "/world/silverdeep"))) ||
                path.startsWith(href + "/");
              const count =
                href === "/requests"
                  ? state.counts.requests
                  : href === "/recruitment"
                    ? state.counts.applicants
                    : href === "/reports"
                      ? unread
                      : 0;
              return (
                <Link
                  key={href}
                  href={href}
                  className={`g-nav-item ${active ? "is-active" : ""}`}
                  aria-current={active ? "page" : undefined}
                  onClick={navigate}
                >
                  <Icon size={18} strokeWidth={1.6} />
                  <span>{label}</span>
                  {count ? <small>{count}</small> : null}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="g-sidebar-bottom shell-bottom shell-nav-group">
        <h2>System</h2>
        <Link
          href="/guild"
          className={`g-nav-item ${path === "/guild" ? "is-active" : ""}`}
          onClick={navigate}
        >
          <GuildLogo mark className="guild-logo-nav" />
          <span>Guild Profile</span>
          <ChevronRight size={14} />
        </Link>
        {state.adminEnabled ? (
          <Link
            href="/admin"
            className={`g-nav-item shell-admin ${path === "/admin" ? "is-active" : ""}`}
            onClick={navigate}
          >
            <CircleHelp size={16} />
            <span>Admin · Event Testing</span>
          </Link>
        ) : null}
        <button
          type="button"
          className="shell-settings"
          onClick={() => {
            setMobile(false);
            setPanel("settings");
          }}
        >
          <CircleHelp size={15} /> Guide & settings{" "}
        </button>
      </div>
    </>
  );
  return (
    <div
      className="guild-app guild-medieval guild-game"
      data-testid="guild-shell"
    >
      <aside className="g-sidebar" data-testid="guild-sidebar">
        {sidebar}
      </aside>
      {mobile ? (
        <div className="g-mobile-nav">
          <button
            className="g-mobile-scrim"
            aria-label="Close navigation"
            onClick={() => setMobile(false)}
          />
          <aside>
            {sidebar}
            <button
              className="g-mobile-close"
              aria-label="Close menu"
              onClick={() => setMobile(false)}
            >
              <X size={20} />
            </button>
          </aside>
        </div>
      ) : null}
      <div className="g-main">
        <header className="g-topbar shell-topbar">
          <div className="shell-date">
            <button
              type="button"
              className="g-icon-button g-mobile-menu"
              aria-label="Open menu"
              onClick={() => setMobile(true)}
            >
              <Menu size={21} />
            </button>
            <span>{calendarLabel(state.day)}</span>
          </div>
          <div className="g-topbar-actions">
            {path === "/admin" ? (
              <button
                type="button"
                className="g-reset-button"
                disabled={state.busy || state.revision === null}
                onClick={() => setPanel("reset")}
              >
                <RotateCcw size={13} />
                Reset Data
              </button>
            ) : null}
            <span className="g-topbar-gold">
              <Coins size={16} />
              {formatMoney(state.gold)}
            </span>
            <Link
              href="/reports"
              className="g-notification"
              aria-label={`${unread} unread reports`}
            >
              <Bell size={17} />
              {unread ? <i /> : null}
            </Link>
            <button
              type="button"
              className="shell-next"
              disabled={state.busy || state.revision === null || closed}
              onClick={() => setPanel("next")}
            >
              {" "}
              {closed ? "Game Over" : locked ? "Continue" : "Next Day"}{" "}
              <ArrowRight size={15} />
            </button>
          </div>
        </header>
        <main className="g-content" key={state.resetGeneration}>
          {state.revision !== null ? (
            <>
              <GovernmentStatus onRestart={() => setPanel("reset")} />
              {!locked ||
              path === "/stories" ||
              path.startsWith("/stories/") ||
              ["/reports", "/admin", "/dashboard", "/"].includes(path)
                ? children
                : null}
            </>
          ) : (
            <div className="g-panel g-save-loading" role="status">
              <h2>{state.loadError ?? "Opening guild records…"}</h2>
              {state.loadError ? (
                <Button onClick={state.load}>Try again</Button>
              ) : null}
            </div>
          )}
        </main>
      </div>
      {state.notice ? (
        <div
          className={`g-toast g-toast-${state.notice.tone}`}
          role={state.notice.tone === "error" ? "alert" : "status"}
        >
          <span>{state.notice.text}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={state.dismissNotice}
          >
            <X size={16} />
          </button>
        </div>
      ) : null}
      {panel === "next" ? (
        <NextDayPanel onClose={close} onAdvanced={summary} />
      ) : panel === "summary" ? (
        <DaySummary onClose={close} />
      ) : panel === "settings" ? (
        <Drawer title="Guide & settings" onClose={close}>
          <div className="shell-help">
            <h3>Account {state.account.username}</h3>
            <Button
              variant="secondary"
              disabled={logout.isPending}
              onClick={() => logout.mutate()}
            >
              {" "}
              Sign out{" "}
            </Button>
            <h3>Manage guild</h3>
            <p>
              {" "}
              Accept requests, assemble teams, and advance the day to follow
              their assignments.{" "}
            </p>
            <h3>Regional records</h3>
            <p>
              {" "}
              Select a location on the Guild Home map to inspect local
              conditions, journeys, and community needs.{" "}
            </p>
            <hr />
            <Button
              variant="secondary"
              disabled={state.busy}
              onClick={() => setPanel("reset")}
            >
              <RotateCcw size={14} />
              Reset Data
            </Button>
          </div>
        </Drawer>
      ) : panel === "reset" ? (
        <Drawer title="Start over?" onClose={close}>
          <p className="g-body-copy">
            {" "}
            All progress for this guild will be replaced. Your new start begins
            on Spring 1, Year 1. Your original starting roster is retained.{" "}
          </p>
          <div className="g-drawer-actions">
            <Button variant="secondary" disabled={state.busy} onClick={close}>
              {" "}
              Cancel{" "}
            </Button>
            <Button
              disabled={state.busy || state.revision === null}
              onClick={async () => {
                if (await state.reset()) close();
              }}
            >
              <RotateCcw size={15} />
              {state.busy ? "Resetting…" : "Reset and start over"}
            </Button>
          </div>
        </Drawer>
      ) : null}
    </div>
  );
}
