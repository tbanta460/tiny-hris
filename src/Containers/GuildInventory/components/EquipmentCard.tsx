"use client";
import { Sword, Shield, Shirt, WandSparkles } from "lucide-react";
import { Badge, Meter } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import type { GuildEquipment } from "@/Types/guild";

export default function EquipmentCard({
  equipment,
}: {
  equipment: GuildEquipment;
}) {
  const { members, equip } = useGuildPrototypeStore();
  const holder = members.find((member) => member.id === equipment.holderId);
  const Icon =
    equipment.type === "Perisai"
      ? Shield
      : equipment.type === "Zirah"
        ? Shirt
        : equipment.job === "Mage"
          ? WandSparkles
          : Sword;
  return (
    <article className="g-equipment-card">
      <div>
        <span className="g-equipment-symbol">
          <Icon size={32} strokeWidth={1} />
        </span>
        <Badge
          tone={
            equipment.rarity === "Langka"
              ? "violet"
              : equipment.rarity === "Unggul"
                ? "gold"
                : "neutral"
          }
        >
          {equipment.rarity}
        </Badge>
      </div>
      <h3>{equipment.name}</h3>
      <p>
        {equipment.type} · {equipment.bonus}
        {equipment.lost ? " · Hilang dalam penugasan" : ""}
      </p>
      <div className="g-equipment-condition">
        <span>Kondisi perlengkapan</span>
        <span>{equipment.condition}%</span>
      </div>
      <Meter
        value={equipment.condition}
        tone={equipment.condition >= 75 ? "green" : "gold"}
        label={`Kondisi ${equipment.name}`}
      />
      <select
        className="g-select"
        aria-label={`Pemegang ${equipment.name}`}
        value={equipment.holderId ?? ""}
        disabled={equipment.lost || holder?.status === "expedition"}
        onChange={(event) =>
          equip(equipment.id, event.target.value || undefined)
        }
      >
        <option value="">Tersedia di gudang</option>
        {members
          .filter(
            (member) =>
              !equipment.job ||
              member.job === equipment.job ||
              member.id === equipment.holderId,
          )
          .map((member) => (
            <option
              key={member.id}
              value={member.id}
              disabled={!["ready", "rest"].includes(member.status)}
            >
              {member.name}
              {!["ready", "rest"].includes(member.status)
                ? " · Tidak di guild"
                : ""}
            </option>
          ))}
      </select>
    </article>
  );
}
