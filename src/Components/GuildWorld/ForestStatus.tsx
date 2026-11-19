"use client";
import Link from "next/link";
import { Flame, Trees, ArrowRight } from "lucide-react";
import {
  forestZones,
  forestTier,
  forestTierLabel,
  forestWaterLabel,
  forestStageLabel,
} from "@/Data/forests";
import { monsterById } from "@/Data/monsters";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { Badge } from "@/Components/GuildUI";
import "./forest.css";

export default function ForestStatus({
  locationId,
  onRequest,
}: {
  locationId: string;
  onRequest?: (id: string) => void;
}) {
  const state = useGuildPrototypeStore();
  if (!state.forests) return null;
  const system = state.forests;
  const zones = forestZones.filter(
    (zone) =>
      zone.locationId === locationId ||
      (zone.regionId === locationId &&
        (system.zones[zone.id].damage > 0 ||
          system.migrations.some(
            (group) => group.zoneId === zone.id && group.status !== "resolved",
          ))),
  );
  if (!zones.length) return null;
  return (
    <section
      className="forest-status"
      aria-label="Habitat dan kebakaran hutan"
      id="habitat-hutan"
    >
      {zones.map((zone) => {
        const condition = system.zones[zone.id];
        const fire =
          system.fires.find(
            (fire) =>
              fire.zoneId === zone.id &&
              ["burning", "contained"].includes(fire.status),
          ) ??
          [...system.fires]
            .reverse()
            .find(
              (fire) => fire.zoneId === zone.id && fire.status === "recovering",
            );
        const groups = system.migrations.filter(
          (group) => group.zoneId === zone.id && group.status !== "resolved",
        );
        const requests = state.requests.filter(
          (request) =>
            ["open", "active"].includes(request.status) &&
            ((request.forestFireId === fire?.id && !!request.forestAction) ||
              groups.some(
                (group) =>
                  group.id === request.forestMigrationId ||
                  (group.attackId && group.attackId === request.eventId),
              )),
        );
        return (
          <article
            className={`forest-card ${fire?.status === "burning" ? "is-burning" : ""}`}
            key={zone.id}
          >
            <header>
              <div>
                {fire?.status === "burning" ? (
                  <Flame size={19} />
                ) : (
                  <Trees size={19} />
                )}
                <h3>{zone.name}</h3>
              </div>
              <Badge tone={fire?.status === "burning" ? "rust" : "green"}>
                {fire
                  ? forestStageLabel[fire.status]
                  : condition.damage
                    ? "Pemulihan hutan"
                    : "Habitat tenang"}
              </Badge>
            </header>
            <p className="forest-description">{zone.description}</p>
            {fire ? (
              <dl className="forest-values">
                <div>
                  <dt>Api</dt>
                  <dd>
                    {fire.intensity.toFixed(0)}%{" "}
                    <small>
                      {fire.intensity
                        ? forestTierLabel[forestTier(fire.intensity)]
                        : "Padam"}
                    </small>
                  </dd>
                </div>
                <div>
                  <dt>Kerusakan hutan</dt>
                  <dd>{condition.damage.toFixed(1)}%</dd>
                </div>
                <div>
                  <dt>Tekanan migrasi</dt>
                  <dd>{fire.pressure.toFixed(0)}%</dd>
                </div>
              </dl>
            ) : null}
            {fire?.status === "burning" ? (
              <p className="forest-note">
                Bantuan mulai bekerja setelah tiba di lokasi. Api dapat membesar
                selama perjalanan.
              </p>
            ) : fire?.status === "recovering" ? (
              <p className="forest-note">
                Api sudah padam. Akses dan hasil hutan pulih bertahap.
              </p>
            ) : null}
            {groups.map((group) => (
              <div className="forest-migration" key={group.id}>
                <strong>
                  {monsterById(group.monsterId)?.name} ×{group.count}
                </strong>
                <span>
                  {group.status === "attacking"
                    ? "Telah mencapai permukiman"
                    : group.arrivalDay > state.day
                      ? `Bergerak · perkiraan tiba ${group.arrivalDay - state.day} hari lagi`
                      : "Berada di perbatasan"}
                </span>
              </div>
            ))}
            {requests.length ? (
              <div className="forest-actions">
                {requests.map((request) =>
                  onRequest ? (
                    <button
                      type="button"
                      key={request.id}
                      onClick={() => onRequest(request.id)}
                    >
                      <span>
                        {request.title}
                        <small>
                          {request.status === "active"
                            ? "Dalam penugasan"
                            : `Estimasi ${request.duration} hari`}
                        </small>
                      </span>
                      <ArrowRight size={14} />
                    </button>
                  ) : (
                    <Link
                      key={request.id}
                      href={`/requests?request=${encodeURIComponent(request.id)}`}
                    >
                      {request.title}
                      <ArrowRight size={14} />
                    </Link>
                  ),
                )}
              </div>
            ) : null}
            <details className="c-fold">
              <summary>
                Penghuni habitat · {forestWaterLabel[zone.waterAccess]}
              </summary>
              <ul className="forest-residents">
                {zone.residents.map((resident) => (
                  <li key={resident.monsterId}>
                    <strong>
                      {monsterById(resident.monsterId)?.name} ·{" "}
                      {condition.population[resident.monsterId]} di habitat
                    </strong>
                    <p>{resident.response}</p>
                  </li>
                ))}
              </ul>
            </details>
          </article>
        );
      })}
    </section>
  );
}
