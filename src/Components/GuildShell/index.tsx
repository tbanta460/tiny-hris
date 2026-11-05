"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  LayoutGrid,
  ScrollText,
  UsersRound,
  UserRoundPlus,
  Building2,
  Backpack,
  BookOpen,
  ChevronRight,
  Leaf,
  Coins,
  Bell,
  Menu,
  X,
  ArrowUpRight,
  CircleHelp,
  RotateCcw,
  Sun,
  ArrowRight,
} from "lucide-react";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { formatGold } from "@/Data/guildPrototype";
import { Badge, Button, Drawer, GuildEmblem } from "@/Components/GuildUI";
import NextDayPanel from "./components/NextDayPanel";
import DaySummary from "./components/DaySummary";
import "./guild.css";
import "./medieval.css";
import "@/Components/GuildWorld/world.css";
import "@/Components/GuildWorld/atlas.css";

const navigation = [
  { href: "/dashboard", label: "Beranda Guild", icon: LayoutGrid },
  { href: "/world", label: "Atlas & Bestiari", icon: BookOpen },
  { href: "/requests", label: "Papan Permintaan", icon: ScrollText },
  { href: "/adventurers", label: "Anggota Guild", icon: UsersRound },
  { href: "/recruitment", label: "Pendaftaran", icon: UserRoundPlus },
  { href: "/institutions", label: "Relasi & Lembaga", icon: Building2 },
  { href: "/inventory", label: "Perlengkapan", icon: Backpack },
  { href: "/reports", label: "Buku Laporan", icon: BookOpen },
];
export default function GuildShell({
  children,
  section = "Beranda Guild",
}: {
  children: ReactNode;
  section?: string;
}) {
  const path = usePathname();
  const state = useGuildPrototypeStore();
  const [mobile, setMobile] = useState(false);
  const [panel, setPanel] = useState<"next" | "summary" | "guide" | null>(null);
  const close = useCallback(() => setPanel(null), []);
  const summary = useCallback(() => setPanel("summary"), []);
  useEffect(() => {
    void useGuildPrototypeStore.getState().load();
  }, [state.revision]);
  useEffect(() => {
    if (!state.notice) return;
    const timeout = window.setTimeout(
      () => useGuildPrototypeStore.getState().dismissNotice(),
      6500,
    );
    return () => window.clearTimeout(timeout);
  }, [state.notice]);
  const unread = state.reports.filter((report) => report.unread).length;
  const sidebar = (
    <>
      <Link
        className="g-brand"
        href="/dashboard"
        onClick={() => setMobile(false)}
      >
        <span className="g-brand-crest">
          <GuildEmblem />
        </span>
        <span>
          <strong>{state.guildName}</strong>
          <small>ADVENTURERS’ GUILD</small>
        </span>
      </Link>
      <div className="g-guild-level">
        <span className="g-guild-level-icon">II</span>
        <div>
          <strong>Guild tingkat perak</strong>
          <small>Valenwood · Kerajaan Aurel</small>
        </div>
      </div>
      <p className="g-nav-label">MEJA GUILDMASTER</p>
      <nav aria-label="Navigasi guild">
        {navigation.map(({ href, label, icon: Icon }) => {
          const active =
            path === href ||
            (href === "/dashboard" && path === "/") ||
            (href === "/adventurers" && path.startsWith("/adventurers/"));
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
              onClick={() => setMobile(false)}
            >
              <Icon size={18} strokeWidth={1.6} />
              <span>{label}</span>
              {count ? <small>{count}</small> : null}
            </Link>
          );
        })}
      </nav>
      <div className="g-sidebar-bottom">
        <div className="g-season-card">
          <Leaf size={22} strokeWidth={1.3} />
          <span className="g-eyebrow">KONDISI MUSIM</span>
          <strong>Musim monster</strong>
          <p>
            Aktivitas monster meningkat.
            <br />
            Lembah membutuhkan bantuan.
          </p>
          <Link href="/requests">
            Lihat permintaan
            <ArrowUpRight size={13} />
          </Link>
        </div>
        <Link
          href="/guild"
          className={`g-guild-profile-link ${path === "/guild" ? "is-active" : ""}`}
        >
          <span>
            <GuildEmblem small />
          </span>
          <span>
            <strong>Profil {state.guildName}</strong>
            <small>Fasilitas & identitas guild</small>
          </span>
          <ChevronRight size={15} />
        </Link>
        <button className="g-guide-link" onClick={() => setPanel("guide")}>
          <CircleHelp size={15} />
          Panduan & skenario demo
          <ArrowUpRight size={13} />
        </button>
      </div>
    </>
  );
  return (
    <div className="guild-app guild-medieval">
      <aside className="g-sidebar">{sidebar}</aside>
      {mobile ? (
        <div className="g-mobile-nav">
          <button
            aria-label="Tutup navigasi"
            className="g-mobile-scrim"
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
        <header className="g-topbar">
          <div className="g-breadcrumb">
            <button
              className="g-icon-button g-mobile-menu"
              aria-label="Buka menu"
              onClick={() => setMobile(true)}
            >
              <Menu size={21} />
            </button>
            <GuildEmblem small />
            <span>{state.guildName}</span>
            <ChevronRight size={12} />
            <strong>{section}</strong>
          </div>
          <div className="g-topbar-actions">
            <span className="g-topbar-gold">
              <Coins size={15} />
              {formatGold(state.gold)}
              <small>G</small>
            </span>
            <Link
              href="/reports"
              className="g-notification"
              aria-label={`${unread} laporan belum dibaca`}
            >
              <Bell size={18} />
              {unread ? <i /> : null}
            </Link>
            <span className="g-guildmaster-avatar">G</span>
          </div>
        </header>
        <div className="g-daybar">
          <div>
            <span className="g-day-icon">
              <Sun size={17} />
            </span>
            <strong>Hari {state.day}</strong>
            <span className="g-daybar-divider" />
            <span>Bulan Amberfall · Tahun I</span>
            <Badge tone="gold">Musim Gugur</Badge>
          </div>
          <button
            disabled={state.busy || state.revision === null}
            onClick={() => setPanel("next")}
          >
            Lanjut Hari
            <ArrowRight size={15} />
          </button>
        </div>
        <main className="g-content">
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
        <footer className="g-footer">
          <span>
            <GuildEmblem small />
            Setiap keputusan membentuk kisah guild Anda.
          </span>
          <span>Silverbranch Chronicles</span>
        </footer>
      </div>
      {state.notice ? (
        <div
          className={`g-toast g-toast-${state.notice.tone}`}
          role={state.notice.tone === "error" ? "alert" : "status"}
        >
          <span>{state.notice.text}</span>
          <button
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
      ) : panel === "guide" ? (
        <Drawer
          title="Selamat datang, Guildmaster."
          eyebrow="PROTOTYPE INTERAKTIF"
          onClose={close}
        >
          <p className="g-body-copy">
            Kabar wilayah, catatan bab, dan penugasan tersimpan di arsip guild.
            Gunakan browser ini untuk kembali ke simpanan yang sama.
          </p>
          <ol className="g-guide-steps">
            <li>
              Pilih pekerjaan dari Papan Permintaan, baca briefing, lalu susun
              tim.
            </li>
            <li>
              Periksa kondisi anggota. Anda dapat menjadwalkan istirahat,
              pendidikan, atau perawatan.
            </li>
            <li>
              Tekan Lanjut Hari untuk melihat ekspedisi kembali dan kegiatan
              berkembang.
            </li>
            <li>
              Rekrut anggota sesuai kemampuan dana dan kapasitas guild. Baca
              laporan untuk memahami akibat keputusan.
            </li>
          </ol>
          <div className="g-callout">
            <ScrollText size={20} />
            <p>
              Cerita utama selalu tersedia. Permintaan khusus memiliki batas
              penerimaan yang ditampilkan jelas.
            </p>
          </div>
          <p className="g-body-copy">
            Kronik wilayah mencatat akibat pilihan guild. Main Story dan Side
            Story dimulai lewat Play. Lanjut Chapter memajukan cerita.
          </p>
          <Button
            variant="secondary"
            disabled={state.busy || state.revision === null}
            onClick={async () => {
              if (
                window.confirm(
                  "Mulai ulang simpanan guild ini? Seluruh progresnya akan diganti.",
                ) &&
                (await state.reset())
              )
                close();
            }}
          >
            <RotateCcw size={15} />
            Ulangi skenario demo
          </Button>
        </Drawer>
      ) : null}
    </div>
  );
}
