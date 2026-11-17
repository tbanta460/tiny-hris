"use client";
import { Backpack } from "lucide-react";
import Link from "next/link";
import { EmptyState, Panel } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { equipmentOwner } from "@/Data/equipment";
import { formatGold } from "@/Data/guildPrototype";
import EquipmentCard from "@/Containers/GuildInventory/components/EquipmentCard";

export default function MemberEquipment({ memberId }: { memberId: string }) {
  const { equipment, members } = useGuildPrototypeStore();
  const member = members.find((entry) => entry.id === memberId);
  const items = equipment.filter((entry) => equipmentOwner(entry) === memberId);
  return (
    <Panel
      title="Inventori pribadi"
      eyebrow={`UANG PRIBADI · ${formatGold(member?.gold ?? 0)} G`}
    >
      <div className="member-inventory-body">
        <div className="g-equipment-grid">
          {items.map((item) => (
            <EquipmentCard key={item.id} equipment={item} personal />
          ))}
        </div>
        {!items.length ? (
          <EmptyState
            icon={Backpack}
            title="Inventori masih kosong"
            description="Dapatkan peralatan dari hadiah penugasan atau beli dari stok guild."
          />
        ) : null}
        <Link className="g-button g-button-secondary" href="/inventory">
          Lihat stok & hadiah penugasan <span>↗</span>
        </Link>
      </div>
    </Panel>
  );
}
