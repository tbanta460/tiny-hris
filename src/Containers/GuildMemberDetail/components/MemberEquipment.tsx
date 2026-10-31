"use client";
import { Backpack, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Badge, EmptyState, Meter, Panel } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";

export default function MemberEquipment({ memberId }: { memberId: string }) {
  const all = useGuildPrototypeStore((state) => state.equipment);
  const items = all.filter((entry) => entry.holderId === memberId);
  return (
    <Panel title="Perlengkapan yang dipinjamkan" eyebrow="ASET MILIK GUILD">
      <div className="g-skill-list">
        {items.map((item) => (
          <article className="g-skill" key={item.id}>
            <span>
              <ShieldCheck size={20} />
            </span>
            <div style={{ flex: 1 }}>
              <h3>{item.name}</h3>
              <p>
                {item.bonus} · Kondisi {item.condition}%
              </p>
              <div style={{ marginTop: 7 }}>
                <Meter value={item.condition} label={`Kondisi ${item.name}`} />
              </div>
            </div>
            <Badge tone={item.rarity === "Langka" ? "violet" : "gold"}>
              {item.rarity}
            </Badge>
          </article>
        ))}
        {!items.length ? (
          <EmptyState
            icon={Backpack}
            title="Belum meminjam perlengkapan"
            description="Perlengkapan guild dapat dipinjamkan dari halaman gudang."
          />
        ) : null}
        <Link className="g-button g-button-secondary" href="/inventory">
          Buka gudang perlengkapan<span>↗</span>
        </Link>
      </div>
    </Panel>
  );
}
