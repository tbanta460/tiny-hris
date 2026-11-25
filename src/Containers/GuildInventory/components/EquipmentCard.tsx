"use client";
import { useState } from "react";
import { Sword, Shield, Shirt, WandSparkles } from "lucide-react";
import { Badge, Button, Meter } from "@/Components/GuildUI";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import {
  equipmentRarity,
  equipmentOwner,
  equipmentPrice,
  equipmentSummary,
} from "@/Data/equipment";
import { formatMoney } from "@/Data/guildPrototype";
import type { GuildEquipment } from "@/Types/guild";

export default function EquipmentCard({
  equipment,
  personal = false,
}: {
  equipment: GuildEquipment;
  personal?: boolean;
}) {
  const { members, equip, buyEquipment, busy } = useGuildData();
  const [buyerId, setBuyerId] = useState("");
  const owner = members.find(
    (member) => member.id === equipmentOwner(equipment),
  );
  const buyer = members.find((member) => member.id === buyerId);
  const price = equipmentPrice(equipment);
  const Icon =
    equipment.type === "Shield"
      ? Shield
      : equipment.type === "Armor"
        ? Shirt
        : equipment.job === "Mage"
          ? WandSparkles
          : Sword;
  return (
    <article className="g-equipment-card member-item-card">
      <div>
        <span className="g-equipment-symbol">
          <Icon size={28} strokeWidth={1} />
        </span>
        <Badge
          tone={equipment.lost ? "rust" : equipment.holderId ? "green" : "gold"}
        >
          {equipment.lost
            ? "Lost"
            : equipment.holderId
              ? "Worn"
              : owner
                ? "Stored"
                : "Guild stock"}
        </Badge>
      </div>
      <h3>{equipment.name}</h3>
      <p>
        {equipment.type} ·{" "}
        <span
          className="equipment-rarity"
          data-rarity={equipmentRarity(equipment.rarity)}
        >
          {equipmentRarity(equipment.rarity)}
        </span>
        {equipment.job ? ` · ${equipment.job}` : ""}
      </p>
      <p className="member-item-bonus">{equipmentSummary(equipment)}</p>
      <div className="g-equipment-condition">
        <span>Condition</span>
        <span>{equipment.condition}%</span>
      </div>
      <Meter
        value={equipment.condition}
        tone={equipment.condition >= 75 ? "green" : "gold"}
        label={`Condition ${equipment.name}`}
      />
      {owner ? (
        personal ? (
          <Button
            variant="secondary"
            disabled={
              busy ||
              equipment.lost ||
              (!equipment.holderId && equipment.condition <= 0) ||
              !["ready", "rest"].includes(owner.status) ||
              !!(
                !equipment.holderId &&
                equipment.job &&
                owner.job !== equipment.job
              )
            }
            onClick={() =>
              equip(equipment.id, equipment.holderId ? undefined : owner.id)
            }
          >
            {equipment.holderId ? "Store in inventory" : "Equip item"}
          </Button>
        ) : (
          <p>Owner {owner.name}</p>
        )
      ) : (
        <>
          <strong>Price {formatMoney(price)}</strong>
          <label className="member-shop-label">
            {" "}
            Buyer{" "}
            <select
              className="g-select"
              value={buyerId}
              onChange={(event) => setBuyerId(event.target.value)}
              aria-label={`Buyer ${equipment.name}`}
            >
              <option value="">Choose a member…</option>
              {members
                .filter(
                  (member) =>
                    member.status !== "dead" &&
                    (!equipment.job || member.job === equipment.job),
                )
                .map((member) => (
                  <option
                    key={member.id}
                    value={member.id}
                    disabled={!["ready", "rest"].includes(member.status)}
                  >
                    {member.name} · {formatMoney(member.gold ?? 0)}
                  </option>
                ))}
            </select>
          </label>
          <Button
            variant="secondary"
            disabled={
              busy ||
              equipment.lost ||
              equipment.condition <= 0 ||
              !buyer ||
              !["ready", "rest"].includes(buyer.status) ||
              (buyer.gold ?? 0) < price
            }
            onClick={() => buyEquipment(equipment.id, buyerId)}
          >
            {" "}
            Buy · {formatMoney(price)}
          </Button>
          {buyer && (buyer.gold ?? 0) < price ? (
            <p role="status">Insufficient personal funds.</p>
          ) : null}
        </>
      )}
    </article>
  );
}
