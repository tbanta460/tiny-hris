"use client";
import Link from "next/link";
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
  Coins,
  LayoutGrid,
  Menu,
  RotateCcw,
  ScrollText,
  Swords,
  Ship,
  UserRoundPlus,
  UsersRound,
  X,
} from "lucide-react";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { guildLevel, xpForLevel } from "@/Data/monsterAttack";
import { formatGold } from "@/Data/guildPrototype";
import { calendarLabel } from "@/Data/calendar";
import { Button, Drawer, GuildEmblem } from "@/Components/GuildUI";
import NextDayPanel from "./components/NextDayPanel";
import DaySummary from "./components/DaySummary";
import "./guild.css";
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

const navigation = [
  { href: "/dashboard", label: "Beranda Guild", icon: LayoutGrid },
  { href: "/requests", label: "Papan Permintaan", icon: ScrollText },
  { href: "/adventurers", label: "Anggota Guild", icon: UsersRound },
  { href: "/recruitment", label: "Pendaftaran", icon: UserRoundPlus },
  { href: "/monsters", label: "Info Monster", icon: Swords },
  { href: "/imports", label: "Impor & Pasokan", icon: Ship },
  { href: "/institutions", label: "Relasi & Lembaga", icon: Building2 },
  { href: "/inventory", label: "Perlengkapan", icon: Backpack },
  { href: "/reports", label: "Buku Laporan", icon: BookOpen },
];

export default function GuildShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const state = useGuildPrototypeStore();
  const [mobile, setMobile] = useState(false);
  const [panel, setPanel] = useState<
    "next" | "summary" | "settings" | "reset" | null
  >(null);
  const close = useCallback(() => setPanel(null), []);
  const summary = useCallback(() => setPanel("summary"), []);
  useEffect(() => {
    void useGuildPrototypeStore.getState().load();
  }, []);
  useEffect(() => {
    if (!state.notice) return;
    const timer = window.setTimeout(
      () => useGuildPrototypeStore.getState().dismissNotice(),
      6500,
    );
    return () => window.clearTimeout(timer);
  }, [state.notice]);
  const unread = state.reports.filter((report) => report.unread).length;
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
        <span className="g-brand-crest">
          <GuildEmblem small />
        </span>
        <span>
          <strong>{state.guildName}</strong>
          <small>VALENWOOD</small>
        </span>
      </Link>
      <Link
        href="/guild"
        onClick={navigate}
        className="shell-progress"
        aria-label={`Guild level ${level}, ${xp} dari ${needed} EXP`}
      >
        <span>
          <strong>Level {level}</strong>
          <small>
            {xp}/{needed} EXP
          </small>
        </span>
        <progress value={xp} max={needed} aria-label="Pengalaman guild" />
      </Link>
      <nav aria-label="Navigasi guild">
        {navigation.map(({ href, label, icon: Icon }) => {
          const active =
            path === href ||
            (href === "/dashboard" &&
              (path === "/" || path.startsWith("/world/"))) ||
            path.startsWith(href + "/");
          const count =
            href === "/requests"
              ? state.requests.filter(
                  (request) =>
                    request.kind !== "story" &&
                    request.status === "open" &&
                    (!request.locationId ||
                      state.world.discovered[request.locationId] !== undefined),
                ).length
              : href === "/recruitment"
                ? state.applicants.length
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
      </nav>
      <div className="g-sidebar-bottom shell-bottom">
        <Link
          href="/guild"
          className={`g-nav-item ${path === "/guild" ? "is-active" : ""}`}
          onClick={navigate}
        >
          <GuildEmblem small />
          <span>Profil Guild</span>
          <ChevronRight size={14} />
        </Link>
        {state.adminEnabled ? (
          <Link
            href="/admin"
            className={`g-nav-item shell-admin ${path === "/admin" ? "is-active" : ""}`}
            onClick={navigate}
          >
            <CircleHelp size={16} />
            <span>Admin · Uji Event</span>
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
          <CircleHelp size={15} />
          Panduan & pengaturan
        </button>
      </div>
    </>
  );
  return (
    <div className="guild-app guild-medieval" data-testid="guild-shell">
      <aside className="g-sidebar" data-testid="guild-sidebar">
        {sidebar}
      </aside>
      {mobile ? (
        <div className="g-mobile-nav">
          <button
            className="g-mobile-scrim"
            aria-label="Tutup navigasi"
            onClick={() => setMobile(false)}
          />
          <aside>
            {sidebar}
            <button
              className="g-mobile-close"
              aria-label="Tutup menu"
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
              aria-label="Buka menu"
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
              {formatGold(state.gold)}
              <small>G</small>
            </span>
            <Link
              href="/reports"
              className="g-notification"
              aria-label={`${unread} laporan belum dibaca`}
            >
              <Bell size={17} />
              {unread ? <i /> : null}
            </Link>
            <button
              type="button"
              className="shell-next"
              disabled={state.busy || state.revision === null}
              onClick={() => setPanel("next")}
            >
              Lanjut Hari
              <ArrowRight size={15} />
            </button>
          </div>
        </header>
        <main className="g-content" key={state.resetGeneration}>
          {state.revision !== null ? (
            children
          ) : (
            <div className="g-panel g-save-loading" role="status">
              <h2>{state.loadError ?? "Membuka arsip guild…"}</h2>
              {state.loadError ? (
                <Button onClick={state.load}>Coba lagi</Button>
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
            aria-label="Tutup pemberitahuan"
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
        <Drawer title="Panduan & pengaturan" onClose={close}>
          <div className="shell-help">
            <h3>Kelola guild</h3>
            <p>
              Terima permintaan, susun tim, dan lanjutkan hari untuk mengikuti
              hasil penugasan.
            </p>
            <h3>Catatan wilayah</h3>
            <p>
              Pilih lokasi pada peta di Beranda Guild untuk meninjau kondisi
              tempat, perjalanan, dan kebutuhan setempat.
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
        <Drawer title="Mulai kembali dari awal?" onClose={close}>
          <p className="g-body-copy">
            Seluruh progres guild ini akan diganti. Permainan dimulai kembali
            pada Hari 1 Musim Semi, Tahun 1.
          </p>
          <div className="g-drawer-actions">
            <Button variant="secondary" disabled={state.busy} onClick={close}>
              Batal
            </Button>
            <Button
              disabled={state.busy || state.revision === null}
              onClick={async () => {
                if (await state.reset()) close();
              }}
            >
              <RotateCcw size={15} />
              {state.busy ? "Mereset…" : "Reset dan mulai dari awal"}
            </Button>
          </div>
        </Drawer>
      ) : null}
    </div>
  );
}
