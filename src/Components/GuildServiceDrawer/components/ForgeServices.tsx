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
import { formatGold } from "@/Data/guildPrototype";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import type { Institution } from "@/Types/guild";

export default function ForgeServices({
  institution,
}: {
  institution: Institution;
}) {
  const state = useGuildPrototypeStore();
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
      <h3>Beli stok untuk guild</h3>
      <label className="member-shop-label">
        Jumlah per barang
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
                Beli {quantity}
              </Button>
            </article>
          );
        })}
      </div>
      <details className="c-fold">
        <summary>Harga jual kepada anggota</summary>
        <p>
          Barang masuk ke stok guild. Harga jual kepada anggota memakai harga
          dasar barang dan kondisinya; pengaruh relasi tidak dikenakan lagi.
        </p>
      </details>
      <section className="relation-repair">
        <h3>Perawatan stok guild</h3>
        <p>Memulihkan kondisi barang milik guild yang tersedia untuk dijual.</p>
        <div className="relation-repair-action">
          <ServicePrice base={repairQuote.baseCost} amount={repairQuote.cost} />
          <Button
            variant="secondary"
            disabled={state.busy || !damaged || state.gold < repairQuote.cost}
            onClick={() => state.repair()}
          >
            Rawat stok guild
          </Button>
        </div>
      </section>
      <p className="g-section-note">Dana guild: {formatGold(state.gold)} G</p>
    </div>
  );
}
