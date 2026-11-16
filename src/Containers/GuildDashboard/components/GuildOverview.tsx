"use client";
import {
  Coins,
  UsersRound,
  ShieldCheck,
  BedDouble,
  TrendingUp,
  MapPin,
  Leaf,
} from "lucide-react";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { dailyUpkeep, formatGold } from "@/Data/guildPrototype";
import { Badge } from "@/Components/GuildUI";
import RegionIllustration from "@/Components/GuildUI/RegionIllustration";

export default function GuildOverview() {
  const state = useGuildPrototypeStore();
  const ready = state.members.filter(
    (member) => member.status === "ready",
  ).length;
  const stats = [
    {
      label: "Dana guild",
      value: formatGold(state.gold),
      unit: "Gold",
      icon: Coins,
      foot: `${dailyUpkeep(state)} G kebutuhan / hari`,
      tone: "",
    },
    {
      label: "Anggota siap bertugas",
      value: String(ready).padStart(2, "0"),
      unit: `/ ${state.members.length} anggota`,
      icon: UsersRound,
      foot: `${state.members.filter((member) => member.status === "expedition").length} sedang dalam ekspedisi`,
      tone: "",
    },
    {
      label: "Kepercayaan masyarakat",
      value: String(state.publicTrust),
      unit: "/ 100",
      icon: ShieldCheck,
      foot:
        state.publicTrust >= 65
          ? "Dipercaya masyarakat"
          : "Perlu membangun kepercayaan",
      tone: state.publicTrust >= 65 ? "is-positive" : "is-warning",
    },
    {
      label: "Kapasitas penginapan",
      value: `${state.members.length}`,
      unit: `/ ${state.capacity} tempat`,
      icon: BedDouble,
      foot: `${state.capacity - state.members.length} tempat untuk anggota baru`,
      tone: "",
    },
  ];
  return (
    <>
      <section className="g-welcome">
        <div className="g-welcome-copy">
          <span className="g-eyebrow">SELAMAT DATANG KEMBALI, GUILDMASTER</span>
          <h1>
            Setiap petualangan
            <br />
            dimulai dari sini.
          </h1>
          <p>
            Selembar permintaan, sebuah keputusan.
            <br />
            Mari menulis bab berikutnya untuk {state.guildName}.
          </p>
          <div className="g-welcome-meta">
            <span>
              <MapPin size={12} />
              Valenwood, Kerajaan Valencia
            </span>
            <Badge tone="green" dot>
              Guild beroperasi
            </Badge>
          </div>
        </div>
        <RegionIllustration className="g-welcome-map" />
      </section>
      <section className="g-stat-grid" aria-label="Ringkasan status guild">
        {stats.map(({ label, value, unit, icon: Icon, foot, tone }) => (
          <article className="g-stat" key={label}>
            <span className="g-stat-icon">
              <Icon size={15} strokeWidth={1.5} />
            </span>
            <p className="g-stat-label">{label}</p>
            <div className="g-stat-value">
              {value}
              <small>{unit}</small>
            </div>
            <span className={`g-stat-foot ${tone}`}>
              {tone ? <TrendingUp size={10} /> : <Leaf size={9} />} {foot}
            </span>
          </article>
        ))}
      </section>
    </>
  );
}
