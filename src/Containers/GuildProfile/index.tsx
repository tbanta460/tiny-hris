"use client";
import { useState } from "react";
import {
  Coins,
  UsersRound,
  ShieldCheck,
  Handshake,
  Feather,
} from "lucide-react";
import { Badge, Button, GuildEmblem, Panel } from "@/Components/GuildUI";
import { dailyUpkeep, formatGold } from "@/Data/guildPrototype";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import GuildFacilities from "./components/GuildFacilities";

export default function GuildProfileContainer() {
  const state = useGuildPrototypeStore();
  const [name, setName] = useState("");
  return (
    <>
      <section className="g-guild-banner">
        <GuildEmblem />
        <div>
          <span className="g-eyebrow">ADVENTURERS’ GUILD · VALENWOOD</span>
          <h1>{state.guildName}</h1>
          <p>
            Sebuah rumah bagi petualang, dan harapan bagi mereka yang
            membutuhkan bantuan.
          </p>
        </div>
        <Badge tone="green">Peringkat Perak · II</Badge>
      </section>
      <div className="g-stat-grid">
        {[
          {
            label: "Dana guild",
            value: formatGold(state.gold),
            unit: "G",
            icon: Coins,
          },
          {
            label: "Anggota terdaftar",
            value: state.members.filter((entry) => entry.status !== "dead")
              .length,
            unit: `/ ${state.capacity}`,
            icon: UsersRound,
          },
          {
            label: "Kepercayaan masyarakat",
            value: state.publicTrust,
            unit: "/ 100",
            icon: ShieldCheck,
          },
          {
            label: "Mitra lembaga",
            value: state.institutions.filter(
              (institution) => institution.partnership,
            ).length,
            unit: "kerja sama",
            icon: Handshake,
          },
        ].map(({ label, value, unit, icon: Icon }) => (
          <article className="g-stat" key={label}>
            <span className="g-stat-icon">
              <Icon size={16} />
            </span>
            <span className="g-stat-label">{label}</span>
            <div className="g-stat-value">
              {value}
              <small>{unit}</small>
            </div>
          </article>
        ))}
      </div>
      <div className="g-dashboard-grid">
        <div className="g-stack">
          <GuildFacilities />
          <Panel title="Nama yang akan mereka ingat" eyebrow="IDENTITAS GUILD">
            <div className="g-inline-input">
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={30}
                placeholder={state.guildName}
                aria-label="Nama guild baru"
              />
              <Button
                disabled={!name.trim() || state.busy}
                onClick={async () => {
                  if (await state.rename(name)) setName("");
                }}
              >
                <Feather size={14} />
                Simpan nama
              </Button>
            </div>
          </Panel>
        </div>
        <div className="g-stack">
          <Panel title="Kebutuhan harian">
            <div className="g-bio">
              <p>
                Setiap anggota membutuhkan makanan, tempat tinggal, dan dukungan
                dasar.
              </p>
              <div className="g-summary-row">
                <span>
                  {
                    state.members.filter((entry) => entry.status !== "dead")
                      .length
                  }{" "}
                  anggota × 18 G
                </span>
                <strong>{dailyUpkeep(state)} G / hari</strong>
              </div>
              <p style={{ marginTop: 15 }}>
                Biaya diproses ketika Anda melanjutkan hari. Pendidikan,
                perawatan, dan persiapan ekspedisi dihitung terpisah.
              </p>
            </div>
          </Panel>
          <div className="g-world-card">
            <span className="g-eyebrow">NILAI YANG DIJAGA</span>
            <h3>Pulang bersama.</h3>
            <p>
              Guild yang baik membangun kemampuan anggotanya sekaligus menjaga
              mereka tetap sehat, percaya, dan memiliki masa depan.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
