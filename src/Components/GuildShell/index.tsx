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

const navigation = [
  { href: "/dashboard", label: "Beranda Guild", icon: LayoutGrid },
  { href: "/requests", label: "Papan Permintaan", icon: ScrollText },
  { href: "/adventurers", label: "Anggota Guild", icon: UsersRound },
  { href: "/recruitment", label: "Pendaftaran", icon: UserRoundPlus },
  { href: "/institutions", label: "Relasi & Lembaga", icon: Building2 },
  { href: "/inventory", label: "Perlengkapan", icon: Backpack },
  { href: "/reports", label: "Buku Laporan", icon: BookOpen },
];
let hydrated = false;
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
    if (!hydrated) {
      hydrated = true;
      void useGuildPrototypeStore.persist.rehydrate();
    }
  }, []);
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
              ? state.requests.filter((request) => request.status === "open")
                  .length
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
    <div className="guild-app">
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
          <button onClick={() => setPanel("next")}>
            Lanjut Hari
            <ArrowRight size={15} />
          </button>
        </div>
        <main className="g-content">{children}</main>
        <footer className="g-footer">
          <span>
            <GuildEmblem small />
            Setiap keputusan membentuk kisah guild Anda.
          </span>
          <span>
            Silverbranch Chronicles <i /> Prototype UI
          </span>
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
            Ini adalah gambaran awal UI dan alur pengelolaan guild fantasy.
            Skenario contoh tersimpan di browser ini, terpisah dari data backend
            HR sebelumnya.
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
            Angka biaya, perkembangan, dan hasil penugasan adalah simulasi awal
            untuk mengevaluasi desain. Mekanisme dunia, penyakit, dan
            keseimbangan game akan dikembangkan berikutnya.
          </p>
          <Button
            variant="secondary"
            onClick={() => {
              state.reset();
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
