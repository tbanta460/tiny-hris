"use client";
import { useState } from "react";
import { Hammer, Backpack } from "lucide-react";
import GuildShell from "@/Components/GuildShell";
import { Badge, Button, EmptyState } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import EquipmentCard from "./components/EquipmentCard";

export default function GuildInventoryContainer() {
  const { equipment, repair, gold } = useGuildPrototypeStore();
  const [filter, setFilter] = useState("all");
  const visible = equipment.filter(
    (entry) =>
      filter === "all" ||
      (filter === "stock" ? !entry.holderId : !!entry.holderId),
  );
  return (
    <GuildShell section="Perlengkapan">
      <header className="g-page-heading">
        <div>
          <span className="g-eyebrow">
            PERSIAPAN YANG BAIK MEMBAWA MEREKA PULANG
          </span>
          <h1>Gudang Perlengkapan</h1>
          <p>
            Kelola aset guild dan pinjamkan perlengkapan kepada anggota sesuai
            kebutuhan job mereka.
          </p>
        </div>
        <Button variant="secondary" disabled={gold < 70} onClick={repair}>
          <Hammer size={14} />
          Rawat stok · 70 G
        </Button>
      </header>
      <div className="g-toolbar">
        <div
          className="g-tabs"
          role="tablist"
          aria-label="Ketersediaan perlengkapan"
        >
          {[
            ["all", "Semua perlengkapan"],
            ["stock", "Di gudang"],
            ["used", "Dipinjamkan"],
          ].map(([value, label]) => (
            <button
              role="tab"
              aria-selected={filter === value}
              key={value}
              className={filter === value ? "is-active" : ""}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <Badge>{equipment.length} aset tercatat</Badge>
      </div>
      {visible.length ? (
        <div className="g-equipment-grid">
          {visible.map((entry) => (
            <EquipmentCard key={entry.id} equipment={entry} />
          ))}
        </div>
      ) : (
        <div className="g-panel">
          <EmptyState
            icon={Backpack}
            title="Tidak ada perlengkapan di bagian ini"
            description="Ubah filter untuk melihat seluruh aset guild."
          />
        </div>
      )}
      <p className="g-board-footer">
        Perlengkapan yang dibawa dalam ekspedisi tidak dapat dipindahkan hingga
        tim kembali. Bonus perlengkapan masih berupa rancangan UI.
      </p>
    </GuildShell>
  );
}
