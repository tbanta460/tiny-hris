"use client";
import { Backpack } from "lucide-react";
import Link from "next/link";
import { EmptyState, Panel } from "@/Components/GuildUI";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { equipmentOwner } from "@/Data/equipment";
import { formatMoney } from "@/Data/guildPrototype";
import EquipmentCard from "@/Containers/GuildInventory/components/EquipmentCard";

export default function MemberEquipment({ memberId }: { memberId: string }) {
  const { equipment, members } = useGuildData();
  const member = members.find((entry) => entry.id === memberId);
  const items = equipment.filter((entry) => equipmentOwner(entry) === memberId);
  return (
    <Panel
      title="Personal inventory"
      eyebrow={`PERSONAL FUNDS · ${formatMoney(member?.gold ?? 0)}`}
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
            title="Inventory empty"
            description="Earn equipment through assignments or buy it from guild stock."
          />
        ) : null}
        <Link className="g-button g-button-secondary" href="/inventory">
          {" "}
          View stock & assignment rewards <span>↗</span>
        </Link>
      </div>
    </Panel>
  );
}
