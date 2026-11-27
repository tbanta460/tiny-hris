"use client";
import { formatMoney } from "@/Data/currency";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Hammer, Backpack } from "lucide-react";
import { Badge, Button, EmptyState } from "@/Components/GuildUI";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { institutionQuote } from "@/Data/institutions";
import { equipmentOwner } from "@/Data/equipment";
import GameSection from "@/Components/GuildUI/GameSection";
import EquipmentCard from "./components/EquipmentCard";
import LootAllocation from "./components/LootAllocation";

export default function GuildInventoryContainer() {
  const { equipment, loot, members, institutions, repair, gold, busy } =
    useGuildData();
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
          <h1>Equipment</h1>
        </div>
        <div className="g-heading-actions">
          <Link
            className="g-button g-button-secondary"
            href="/institutions?institution=ironroot"
          >
            Visit Ironroot
          </Link>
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
            <Hammer size={14} /> Maintain stock · {formatMoney(repairCost)}
          </Button>
        </div>
      </header>
      <div className="g-toolbar">
        <div className="g-tabs" role="tablist" aria-label="Equipment section">
          {[
            ["stock", "Guild stock"],
            [
              "loot",
              `Assignment rewards${pending.length ? ` (${pending.length})` : ""}`,
            ],
            ["members", "Member inventory"],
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
                equipment{" "}
              </Badge>
            </Link>
          ))}
        </div>
      ) : (tab === "stock" ? stock.length > 0 : pending.length > 0) ? (
        <GameSection
          title={tab === "stock" ? "Guild stock" : "Assignment rewards"}
          className="game-equipment-list"
        >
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
        </GameSection>
      ) : null}
      {(tab === "stock" && !stock.length) ||
      (tab === "loot" && !pending.length) ? (
        <section className="g-panel">
          <EmptyState
            icon={Backpack}
            title={
              tab === "loot" ? "No rewards to allocate" : "Guild stock empty"
            }
          />
        </section>
      ) : null}
    </>
  );
}
