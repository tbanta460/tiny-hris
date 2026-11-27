"use client";
import { useState } from "react";
import { Button } from "@/Components/GuildUI";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { equipmentRarity, equipmentSummary } from "@/Data/equipment";
import type { EquipmentLoot, GuildEquipment } from "@/Types/guild";

export default function LootAllocation({
  batch,
  item,
}: {
  batch: EquipmentLoot;
  item: GuildEquipment;
}) {
  const { members, busy, claimLoot } = useGuildData();
  const [recipient, setRecipient] = useState("");
  const eligible = members.filter(
    (member) =>
      batch.memberIds.includes(member.id) &&
      ["ready", "rest"].includes(member.status),
  );
  return (
    <article className="game-loot-row">
      <div className="game-row-copy">
        <small>REWARD · {batch.title}</small>
        <h3>{item.name}</h3>
        <p>
          <span
            className="equipment-rarity"
            data-rarity={equipmentRarity(item.rarity)}
          >
            {equipmentRarity(item.rarity)}
          </span>
          {item.job ? ` · ${item.job}` : ""}
        </p>
        <p>{equipmentSummary(item)}</p>
      </div>
      <div className="game-loot-action">
        <label className="member-shop-label">
          {" "}
          Recipient{" "}
          <select
            className="g-select"
            aria-label={`Recipient ${item.name}`}
            value={recipient}
            onChange={(event) => setRecipient(event.target.value)}
          >
            <option value="">Choose a team member…</option>
            {eligible.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
                {item.job && item.job !== member.job ? " · Cannot equip" : ""}
              </option>
            ))}
          </select>
        </label>
        <Button
          variant="secondary"
          disabled={busy || !eligible.some((member) => member.id === recipient)}
          onClick={() => claimLoot(batch.id, item.id, recipient)}
        >
          {" "}
          Give to member{" "}
        </Button>
      </div>
    </article>
  );
}
