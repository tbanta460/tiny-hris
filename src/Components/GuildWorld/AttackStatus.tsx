"use client";
import { Button } from "@/Components/GuildUI";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import {
  attackTiers,
  damageLabel,
  guildLevel,
  profileFor,
  siteCapacity,
  siteKey,
  xpForLevel,
} from "@/Data/monsterAttack";
import { locationById } from "@/Data/world";
import type { AttackRegion } from "@/Types/monsterAttack";

export function GuildEventOverview({
  onLocation,
}: {
  onLocation?: (id: string) => void;
}) {
  const state = useGuildPrototypeStore();
  const system = state.eventSystem;
  if (!system) return null;
  const level = guildLevel(system.guildXp);
  const active = system.attacks.filter((attack) => attack.status === "active");
  return (
    <section
      className="g-panel a-overview"
      aria-label="Perkembangan guild dan serangan"
    >
      <div>
        <span className="g-eyebrow">PERKEMBANGAN GUILD</span>
        <h2>Level {level}</h2>
        <p>
          {system.guildXp - xpForLevel(level)} /{" "}
          {xpForLevel(level + 1) - xpForLevel(level)} EXP menuju level
          berikutnya
        </p>
      </div>
      <div>
        <strong>{active.length} serangan aktif</strong>
        <p>Serangan ganas · kerusakan fisik dan persediaan</p>
        <div className="a-inline-actions">
          {active.map((attack) =>
            onLocation ? (
              <button
                type="button"
                key={attack.id}
                onClick={() => onLocation(attack.regionId)}
              >
                {locationById(attack.regionId)?.name} ·{" "}
                {attackTiers[attack.tier].label}
              </button>
            ) : (
              <span key={attack.id}>
                {locationById(attack.regionId)?.name} ·{" "}
                {attackTiers[attack.tier].label}
              </span>
            ),
          )}
        </div>
      </div>
    </section>
  );
}

export default function SettlementAttackStatus({
  regionId,
}: {
  regionId: string;
}) {
  const state = useGuildPrototypeStore();
  const system = state.eventSystem;
  const profile = profileFor(regionId);
  if (!system || !profile) return null;
  const place = locationById(regionId)!;
  const supply = system.supplies[regionId as AttackRegion];
  const relief = state.requests.find(
    (request) =>
      request.locationId === regionId &&
      request.eventAction === "relief" &&
      ["open", "active"].includes(request.status),
  );
  const capacity = siteCapacity(
    system.sites[siteKey(regionId, profile.foodSite)],
  );
  const days = supply.stock / place.population!;
  const affected = place.sites.filter((site) => {
    const condition = system.sites[siteKey(regionId, site.id)];
    return condition && (condition.occupiedBy || condition.damage > 0);
  });
  const siteRows = (sites: typeof place.sites) => (
    <div className="a-table-wrap">
      <table>
        <thead>
          <tr>
            <th>Tempat</th>
            <th>Kondisi</th>
            <th>Kerusakan</th>
          </tr>
        </thead>
        <tbody>
          {sites.map((site) => {
            const condition = system.sites[siteKey(regionId, site.id)];
            const damage = condition?.damage ?? 0;
            return (
              <tr key={site.id}>
                <td>{site.name}</td>
                <td>
                  {condition?.occupiedBy
                    ? "Dikuasai monster"
                    : damage
                      ? `Pulih ±${Math.ceil(damage / 50)} hari`
                      : "Dapat digunakan"}
                </td>
                <td>
                  {damage}% · {damageLabel(damage)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
  return (
    <section
      className="a-settlement"
      aria-label={`Serangan dan persediaan ${place.name}`}
    >
      <div className="a-supply-line">
        <span>
          Cadangan{" "}
          <strong>
            {days.toLocaleString("id-ID", { maximumFractionDigits: 1 })} hari
          </strong>
        </span>
        <span>
          Pasokan <strong>{Math.round(capacity * 100)}%</strong>
        </span>
        {supply.shortageDays > 0 ? (
          <span className="is-shortage">
            Kekurangan pangan {supply.shortageDays} hari
          </span>
        ) : null}
      </div>
      {capacity > 0 && capacity < 1 ? (
        <p className="a-recovery-note">
          Dengan pasokan saat ini, cadangan bertahan sekitar{" "}
          {(days / (1 - capacity)).toLocaleString("id-ID", {
            maximumFractionDigits: 1,
          })}{" "}
          hari.
        </p>
      ) : null}
      {affected.length ? (
        <>
          <h3>Tempat terdampak</h3>
          {siteRows(affected)}
        </>
      ) : (
        <p>Seluruh tempat dapat digunakan.</p>
      )}
      <details className="a-sites-fold">
        <summary>Semua tempat ({place.sites.length})</summary>
        {siteRows(place.sites)}
      </details>
      <div className="a-inline-actions">
        <Button
          variant="secondary"
          disabled={state.busy || !!relief}
          onClick={() =>
            state.runCommand(["requestRelief", regionId as AttackRegion])
          }
        >
          {relief
            ? relief.status === "active"
              ? "Impor dalam perjalanan"
              : "Permintaan impor tersedia"
            : "Ajukan impor pangan"}
        </Button>
      </div>
    </section>
  );
}
