"use client";
import Link from "next/link";
import { ArrowUpRight, TrendingDown, TrendingUp, Mountain } from "lucide-react";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { Meter, Panel } from "@/Components/GuildUI";

export default function GuildTrends() {
  const { members, publicTrust, regionalThreat } = useGuildPrototypeStore();
  const mood = Math.round(
    members.reduce((sum, member) => sum + member.mood, 0) / members.length,
  );
  const healthy = publicTrust >= 65 && mood >= 65;
  return (
    <>
      <Panel title="Arah perkembangan" eyebrow="DENYUT GUILD">
        <div className="g-trend-body">
          <div className="g-trend-item">
            <span>Minat petualang di wilayah</span>
            <strong className="g-text-green">
              Meningkat <TrendingUp size={11} style={{ display: "inline" }} />
            </strong>
          </div>
          <div className="g-trend-item">
            <span>Daya tarik guild</span>
            <strong className={healthy ? "g-text-green" : "g-text-rust"}>
              {healthy ? "Terjaga" : "Menurun"}{" "}
              {healthy ? (
                <TrendingUp size={11} style={{ display: "inline" }} />
              ) : (
                <TrendingDown size={11} style={{ display: "inline" }} />
              )}
            </strong>
          </div>
          <svg
            className="g-trend-sparkline"
            viewBox="0 0 240 58"
            role="img"
            aria-label="Ilustrasi tren minat petualang meningkat"
          >
            <path
              d="M0 48H240M0 29H240M0 10H240"
              stroke="#e9ecdf"
              strokeWidth="1"
            />
            <path
              d="m0 43 25-5 22 6 29-15 24 4 30-17 20 7 31-13 29 6 30-13"
              fill="none"
              stroke="#91a17d"
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
            <path
              d={
                healthy
                  ? "m0 44 23-1 22 3 29-6 26 2 30-12 20 1 30-8 30 3 30-9"
                  : "m0 20 23 1 22 3 29 6 26-2 30 12 20-1 30 8 30-3 30 9"
              }
              fill="none"
              stroke={healthy ? "#64835b" : "#b68d67"}
              strokeWidth="2"
            />
            <circle
              cx="238"
              cy={healthy ? 17 : 53}
              r="3"
              fill={healthy ? "#64835b" : "#b68d67"}
            />
          </svg>
          <p className="g-trend-note">
            Dungeon baru menarik calon petualang. Kondisi anggota dan
            kepercayaan masyarakat menentukan daya tarik guild Anda.
          </p>
        </div>
      </Panel>
      <article className="g-world-card">
        <Mountain size={65} />
        <span className="g-eyebrow">KABAR DARI WILAYAH</span>
        <h3>Musim yang menantang</h3>
        <p>
          Aktivitas monster meningkat di sekitar jalur tambang Emberfall.
          Permintaan pengamanan terus dibutuhkan.
        </p>
        <Meter
          value={regionalThreat}
          tone={regionalThreat >= 75 ? "rust" : "gold"}
          label="Ancaman monster Emberfall"
        />
        <small>
          <span>Ancaman di Emberfall</span>
          <strong>{regionalThreat}%</strong>
        </small>
        <Link href="/requests">
          <span>Tanggapi lewat permintaan</span>
          <ArrowUpRight size={14} />
        </Link>
      </article>
    </>
  );
}
