"use client";
import { useState } from "react";
import { Button } from "@/Components/GuildUI";
import ServicePrice from "@/Components/GuildUI/ServicePrice";
import {
  equipmentOwner,
  equipmentTemplates,
  equipmentSummary,
  makeEquipment,
} from "@/Data/equipment";
import { institutionQuote } from "@/Data/institutions";
import { formatMoney } from "@/Data/guildPrototype";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import type { Institution } from "@/Types/guild";

export default function ForgeServices({
  institution,
}: {
  institution: Institution;
}) {
  const state = useGuildData();
  const [quantity, setQuantity] = useState(1);
  const repairQuote = institutionQuote(institution);
  const damaged = state.equipment.some(
    (item) =>
      !equipmentOwner(item) &&
      !item.lootId &&
      !item.lost &&
      item.condition < 100,
  );
  return (
    <div className="relation-forge">
      <h3>Buy guild stock</h3>
      <label className="member-shop-label">
        {" "}
        Quantity per item{" "}
        <select
          className="g-select"
          value={quantity}
          onChange={(event) => setQuantity(Number(event.target.value))}
        >
          {[1, 2, 3, 5, 10].map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </label>
      <div className="relation-stock-list">
        {Object.entries(equipmentTemplates).map(([id, template]) => {
          const quote = institutionQuote(institution, template.price);
          return (
            <article key={id} className="relation-stock-row">
              <div>
                <h3>{template.name}</h3>
                <p>{equipmentSummary(makeEquipment(id, id))}</p>
                <ServicePrice
                  base={quote.baseCost * quantity}
                  amount={quote.cost * quantity}
                />
              </div>
              <Button
                variant="secondary"
                disabled={state.busy || state.gold < quote.cost * quantity}
                onClick={() => state.purchaseStock(id, quantity)}
              >
                {" "}
                Buy {quantity}
              </Button>
            </article>
          );
        })}
      </div>
      <details className="c-fold">
        <summary>Sale price for members</summary>
        <p>
          {" "}
          Items enter guild stock. Member sale prices use the item’s base price
          and condition; relationship modifiers are not applied again.{" "}
        </p>
      </details>
      <section className="relation-repair">
        <h3>Guild stock maintenance</h3>
        <p>Restore the condition of guild-owned items available for sale.</p>
        <div className="relation-repair-action">
          <ServicePrice base={repairQuote.baseCost} amount={repairQuote.cost} />
          <Button
            variant="secondary"
            disabled={state.busy || !damaged || state.gold < repairQuote.cost}
            onClick={() => state.repair()}
          >
            {" "}
            Maintain guild stock{" "}
          </Button>
        </div>
      </section>
      <p className="g-section-note">Guild funds: {formatMoney(state.gold)}</p>
    </div>
  );
}
