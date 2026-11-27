"use client";
import EpidemicStatus from "./EpidemicStatus";
import ForestStatus from "./ForestStatus";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import {
  infrastructureState,
  localScores,
  locationById,
  locationKinds,
  needKeys,
  needLabels,
  prosperity,
} from "@/Data/world";
import { profileFor } from "@/Data/monsterAttack";
import SettlementAttackStatus from "./AttackStatus";
import LocationJourney from "./LocationJourney";
import { Meter } from "@/Components/GuildUI";

export default function LocationDossier({
  id,
  onRequest,
  asPage = false,
  showOverview = true,
  presentation = "panel",
}: {
  id: string;
  onRequest?: (id: string) => void;
  asPage?: boolean;
  showOverview?: boolean;
  presentation?: "panel" | "page";
}) {
  const state = useGuildData();
  const place = locationById(id);
  if (!place || state.world.discovered[id] === undefined) return null;
  const scores = localScores(state, id);
  const requests = state.requests.filter(
    (request) =>
      request.locationId === id &&
      ["open", "active"].includes(request.status) &&
      !request.forestAction &&
      !state.forests?.migrations.some(
        (group) => !!group.attackId && group.attackId === request.eventId,
      ),
  );
  const reports = state.reports
    .filter((report) => report.locationIds?.includes(id))
    .slice(0, 5);
  const covered = state.world.serviceAreas.includes(id);
  const hasAttackStatus = !!state.eventSystem && !!profileFor(id);
  const Heading = asPage ? "h1" : "h2";
  return (
    <article
      className={`c-letter${presentation === "page" ? " game-dossier" : ""}`}
      aria-label={`Profile ${place.name}`}
    >
      {showOverview ? (
        <header className="c-letter-heading">
          <p className="c-kicker">{locationKinds[place.kind]} · Valenwood</p>
          <Heading>{place.name}</Heading>
          <p>{place.role}</p>
        </header>
      ) : null}
      <ForestStatus locationId={id} onRequest={onRequest} />
      <EpidemicStatus regionId={id} />
      {id === "silverdeep" ? (
        <Link className="g-button g-button-primary" href="/world/silverdeep">
          {" "}
          Explore dungeon <ArrowRight size={14} />
        </Link>
      ) : null}
      {hasAttackStatus ? (
        <SettlementAttackStatus
          regionId={id}
          showSupplies={presentation !== "page"}
        />
      ) : (
        <p className="c-narrative">{infrastructureState(state, id)}</p>
      )}
      {onRequest && requests.length ? (
        <section className="location-request-list game-section">
          <header className="game-section-heading">
            <h2>Local requests</h2>
            <span>{requests.length} requests</span>
          </header>
          <div className="c-case-actions">
            {requests.map((request) => (
              <button
                type="button"
                key={request.id}
                onClick={() => onRequest(request.id)}
              >
                <span>
                  {request.title}
                  <small>
                    {request.status === "active"
                      ? "On assignment"
                      : `Rank ${request.rank} · Estimate ${request.duration} days`}
                  </small>
                </span>
                <ArrowRight size={14} />
              </button>
            ))}
          </div>
        </section>
      ) : null}
      <details className="c-fold game-journey-fold">
        <summary>Journey planner</summary>
        <LocationJourney destination={id} />
      </details>
      {showOverview && scores ? (
        <details className="c-fold">
          <summary>Community conditions</summary>
          <div className="w-local-values">
            {needKeys.map((key) => (
              <div key={key}>
                <span>{needLabels[key]}</span>
                <strong>
                  {scores[key]}
                  <small>/100</small>
                </strong>
                <Meter value={scores[key]} label={needLabels[key]} />
              </div>
            ))}
          </div>
        </details>
      ) : null}
      <details className="c-fold">
        <summary>About {place.name}</summary>
        <p className="c-narrative">{place.description}</p>
        {place.population ? (
          <p>
            {place.population.toLocaleString("en-US")} residents · Prosperity{" "}
            {prosperity(state, id)}/100
          </p>
        ) : null}
        <dl className="w-facts">
          <div>
            <dt>Role</dt>
            <dd>{place.strategic}</dd>
          </div>
          {place.production.length ? (
            <div>
              <dt>Produces</dt>
              <dd>{place.production.join(", ")}</dd>
            </div>
          ) : null}
        </dl>
      </details>
      {showOverview && !hasAttackStatus && place.sites.length ? (
        <details className="c-fold">
          <summary>Sites in {place.name}</summary>
          <ul className="w-sites">
            {place.sites.map((site) => (
              <li key={site.id}>
                <strong>{site.name}</strong>
                <p>{site.purpose}</p>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      {place.weights && !covered ? (
        <div className="c-case-actions">
          <button
            type="button"
            disabled={state.busy}
            onClick={() => state.coverLocation(id)}
          >
            {" "}
            Extend coverage to {place.name}
            <ArrowRight size={15} />
          </button>
        </div>
      ) : null}
      {reports.length ? (
        <details className="c-fold">
          <summary>Latest news</summary>
          <ol className="c-arc-entries">
            {reports.map((entry) => (
              <li key={entry.id}>
                <small>Day {entry.day}</small>
                <strong>{entry.title}</strong>
                <p>{entry.body}</p>
              </li>
            ))}
          </ol>
        </details>
      ) : null}
    </article>
  );
}
