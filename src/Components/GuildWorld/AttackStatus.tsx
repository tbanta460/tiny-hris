"use client";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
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
  const state = useGuildData();
  const system = state.eventSystem;
  if (!system) return null;
  const level = guildLevel(system.guildXp);
  const active = system.attacks.filter((attack) => attack.status === "active");
  return (
    <section
      className="g-panel a-overview"
      aria-label="Guild growth and attacks"
    >
      <div>
        <span className="g-eyebrow">GUILD DEVELOPMENT</span>
        <h2>Level {level}</h2>
        <p>
          {system.guildXp - xpForLevel(level)} /{" "}
          {xpForLevel(level + 1) - xpForLevel(level)} EXP to next level{" "}
        </p>
      </div>
      <div>
        <strong>{active.length} active attacks</strong>
        <p>Feral assault · structural damage and supplies</p>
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
  showSupplies = true,
}: {
  regionId: string;
  showSupplies?: boolean;
}) {
  const state = useGuildData();
  const system = state.eventSystem;
  const profile = profileFor(regionId);
  if (!system || !profile) return null;
  const place = locationById(regionId)!;
  const affected = place.sites.filter((site) => {
    const condition = system.sites[siteKey(regionId, site.id)];
    return condition && (condition.occupiedBy || condition.damage > 0);
  });
  const siteRows = (sites: typeof place.sites) => (
    <div className="a-table-wrap">
      <table>
        <thead>
          <tr>
            <th>Site</th>
            <th>Condition</th>
            <th>Damage</th>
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
                    ? "Occupied by monsters"
                    : damage
                      ? `Recovery ~${Math.ceil(damage / 50)} days`
                      : "Available"}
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
      aria-label={`Attacks and supplies ${place.name}`}
    >
      {showSupplies ? <SettlementSupplies regionId={regionId} /> : null}
      {!showSupplies ? (
        <section className="game-section">
          <header className="game-section-heading">
            <h2>Places</h2>
            <span>{place.sites.length} sites</span>
          </header>
          {siteRows(place.sites)}
        </section>
      ) : (
        <>
          {affected.length ? (
            <>
              <h3>Affected sites</h3>
              {siteRows(affected)}
            </>
          ) : (
            <p>All sites are available.</p>
          )}
          <details className="a-sites-fold">
            <summary>All sites ({place.sites.length})</summary>
            {siteRows(place.sites)}
          </details>
        </>
      )}
    </section>
  );
}

export function SettlementSupplies({ regionId }: { regionId: string }) {
  const state = useGuildData();
  const system = state.eventSystem;
  const profile = profileFor(regionId);
  const place = locationById(regionId);
  if (!system || !profile || !place?.population) return null;
  const supply = system.supplies[regionId as AttackRegion];
  if (!supply) return null;
  const capacity = siteCapacity(
    system.sites[siteKey(regionId, profile.foodSite)],
  );
  const days = supply.stock / place.population;
  return (
    <section className="game-supplies" aria-label="Food reserves">
      <h2>Supplies</h2>
      <dl>
        <div>
          <dt>Reserves</dt>
          <dd>
            {days.toLocaleString("en-US", { maximumFractionDigits: 1 })}{" "}
            <small>days</small>
          </dd>
        </div>
        <div>
          <dt>Production</dt>
          <dd>
            {Math.round(capacity * 100)}
            <small>%</small>
          </dd>
        </div>
      </dl>
      {supply.shortageDays > 0 && (
        <p className="game-danger">
          Food shortage · {supply.shortageDays} days
        </p>
      )}
      {capacity > 0 && capacity < 1 && (
        <p>
          Reserves cover ~
          {(days / (1 - capacity)).toLocaleString("en-US", {
            maximumFractionDigits: 1,
          })}{" "}
          days at current production.
        </p>
      )}
    </section>
  );
}
