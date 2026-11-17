"use client";
import { useState } from "react";
import { Button } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { equipmentSummary } from "@/Data/equipment";
import type { EquipmentLoot, GuildEquipment } from "@/Types/guild";

export default function LootAllocation({
  batch,
  item,
}: {
  batch: EquipmentLoot;
  item: GuildEquipment;
}) {
  const { members, busy, claimLoot } = useGuildPrototypeStore();
  const [recipient, setRecipient] = useState("");
  const eligible = members.filter(
    (member) =>
      batch.memberIds.includes(member.id) &&
      ["ready", "rest"].includes(member.status),
  );
  return (
    <article className="g-equipment-card member-item-card">
      <small>HADIAH · {batch.title}</small>
      <h3>{item.name}</h3>
      <p>{equipmentSummary(item)}</p>
      <label className="member-shop-label">
        Penerima
        <select
          className="g-select"
          aria-label={`Penerima ${item.name}`}
          value={recipient}
          onChange={(event) => setRecipient(event.target.value)}
        >
          <option value="">Pilih anggota rombongan…</option>
          {eligible.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
              {item.job && item.job !== member.job
                ? " · Tidak dapat memakai"
                : ""}
            </option>
          ))}
        </select>
      </label>
      <Button
        variant="secondary"
        disabled={busy || !eligible.some((member) => member.id === recipient)}
        onClick={() => claimLoot(batch.id, item.id, recipient)}
      >
        Berikan kepada anggota
      </Button>
    </article>
  );
}
