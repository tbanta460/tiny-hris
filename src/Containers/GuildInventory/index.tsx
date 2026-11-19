"use client";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Hammer, Backpack } from "lucide-react";
import { Badge, Button, EmptyState } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { institutionQuote } from "@/Data/institutions";
import { equipmentOwner } from "@/Data/equipment";
import EquipmentCard from "./components/EquipmentCard";
import LootAllocation from "./components/LootAllocation";

export default function GuildInventoryContainer() {
  const { equipment, loot, members, institutions, repair, gold, busy } =
    useGuildPrototypeStore();
  const params = useSearchParams();
  const [tab, setTab] = useState(
    params.get("tab") === "loot" ? "loot" : "stock",
  );
  const forge = institutions.find(
    (institution) => institution.id === "ironroot",
  );
  const repairCost = forge ? institutionQuote(forge).cost : 0;
  const stock = equipment.filter(
    (item) => !equipmentOwner(item) && !item.lootId && !item.lost,
  );
  const pending = equipment.filter((item) => !!item.lootId && !item.lost);
  return (
    <>
      <header className="g-page-heading">
        <div>
          <h1>Perlengkapan</h1>
          <p>Stok guild untuk dijual dan hadiah yang menunggu pembagian.</p>
        </div>
        <Button
          variant="secondary"
          disabled={
            busy ||
            !forge ||
            gold < repairCost ||
            !stock.some((item) => item.condition < 100)
          }
          onClick={repair}
        >
          <Hammer size={14} />
          Rawat stok · {repairCost} G
        </Button>
      </header>
      <Link
        className="g-text-link relation-jobs-link"
        href="/institutions?institution=ironroot"
      >
        Beli stok dari Ironroot →
      </Link>
      <div className="g-toolbar">
        <div className="g-tabs" role="tablist" aria-label="Bagian perlengkapan">
          {[
            ["stock", "Stok guild"],
            [
              "loot",
              `Hadiah penugasan${pending.length ? ` (${pending.length})` : ""}`,
            ],
            ["members", "Inventori anggota"],
          ].map(([value, label]) => (
            <button
              key={value}
              role="tab"
              aria-selected={tab === value}
              className={tab === value ? "is-active" : ""}
              onClick={() => setTab(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {tab === "members" ? (
        <div className="g-panel member-owner-list">
          {members.map((member) => (
            <Link
              key={member.id}
              href={`/adventurers/${member.id}?tab=equipment`}
            >
              <span>{member.name}</span>
              <Badge>
                {
                  equipment.filter(
                    (item) => equipmentOwner(item) === member.id && !item.lost,
                  ).length
                }{" "}
                peralatan
              </Badge>
            </Link>
          ))}
        </div>
      ) : (
        <div className="g-equipment-grid">
          {tab === "stock"
            ? stock.map((item) => (
                <EquipmentCard key={item.id} equipment={item} />
              ))
            : pending.map((item) => {
                const batch = loot?.find((batch) => batch.id === item.lootId);
                return batch ? (
                  <LootAllocation key={item.id} item={item} batch={batch} />
                ) : null;
              })}
        </div>
      )}
      {(tab === "stock" && !stock.length) ||
      (tab === "loot" && !pending.length) ? (
        <section className="g-panel">
          <EmptyState
            icon={Backpack}
            title={
              tab === "loot"
                ? "Belum ada hadiah untuk dibagikan"
                : "Stok guild habis"
            }
            description={
              tab === "loot"
                ? "Hadiah peralatan tersedia setelah rombongan menyelesaikan tugas dan kembali."
                : "Peralatan yang telah dibeli tersimpan di inventori pribadi anggota."
            }
          />
        </section>
      ) : null}
    </>
  );
}
