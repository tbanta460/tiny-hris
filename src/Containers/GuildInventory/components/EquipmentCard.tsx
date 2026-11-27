"use client";
import { formatMoney } from "@/Data/currency";
import { useState } from "react";
import { Sword, Shield, Shirt, WandSparkles } from "lucide-react";
import { Badge, Button, Meter, Money } from "@/Components/GuildUI";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import {
  equipmentRarity,
  equipmentOwner,
  equipmentPrice,
  equipmentSummary,
} from "@/Data/equipment";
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
  const rarity = equipmentRarity(equipment.rarity);
  return (
    <article className="game-equipment-row">
      <span className="game-row-icon">
        <Icon size={26} strokeWidth={1.5} />
      </span>
      <div className="game-row-copy">
        <h3>{equipment.name}</h3>
        <div className="game-row-meta">
          <span className="equipment-rarity" data-rarity={rarity}>
            {rarity}
          </span>
          <span>
            {equipment.type}
            {equipment.job ? ` · ${equipment.job}` : ""}
          </span>
          {equipment.lost ? (
            <Badge tone="rust">Lost</Badge>
          ) : equipment.holderId ? (
            <Badge tone="green">Equipped</Badge>
          ) : owner ? (
            <span>Stored</span>
          ) : null}
        </div>
        <p>{equipmentSummary(equipment)}</p>
      </div>
      <div className="game-item-condition">
        <span>
          Condition<strong>{equipment.condition}%</strong>
        </span>
        <Meter
          value={equipment.condition}
          tone={equipment.condition >= 75 ? "green" : "gold"}
          label={`${equipment.name} condition`}
        />
      </div>
      <div className="game-item-action">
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
              {equipment.holderId ? "Unequip" : "Equip"}
            </Button>
          ) : (
            <span>{owner.name}</span>
          )
        ) : (
          <details className="game-item-purchase">
            <summary>
              <Money amount={price} />
              <span>Buy</span>
            </summary>
            <div className="game-purchase-form">
              <label>
                Buyer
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
                Buy · <Money amount={price} />
              </Button>
              {buyer && (buyer.gold ?? 0) < price && (
                <p role="status">Insufficient personal funds.</p>
              )}
            </div>
          </details>
        )}
      </div>
    </article>
  );
}
