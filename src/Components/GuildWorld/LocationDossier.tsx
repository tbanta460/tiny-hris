"use client";
import { ArrowRight, MapPin, UsersRound } from "lucide-react";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import {
  infrastructureState,
  localScores,
  locationById,
  locationKinds,
  needKeys,
  needLabels,
  prosperity,
} from "@/Data/world";
import { monsterById } from "@/Data/monsters";
import { Meter } from "@/Components/GuildUI";

export default function LocationDossier({
  id,
  onRequest,
}: {
  id: string;
  onRequest?: (id: string) => void;
}) {
  const state = useGuildPrototypeStore();
  const place = locationById(id);
  if (!place || state.world.discovered[id] === undefined) return null;
  const scores = localScores(state, id);
  const requests = state.requests.filter(
    (request) =>
      request.locationId === id &&
      (request.status === "open" || request.status === "active"),
  );
  const reports = state.reports.filter(
    (report) =>
      report.locationIds?.includes(id) ||
      (!report.chapterId &&
        report.areas?.some((area) => area === "food" && id === "alderfall")),
  );
  const covered = state.world.serviceAreas.includes(id);
  return (
    <section className="c-letter" aria-label={`Profil ${place.name}`}>
      <div className="c-letter-heading">
        <p className="c-kicker">
          <MapPin size={14} /> {locationKinds[place.kind]} · Valenwood
        </p>
        <h2>{place.name}</h2>
        <p>{place.role}</p>
      </div>
      <p className="c-narrative">{place.description}</p>
      {place.population ? (
        <p className="w-population">
          <UsersRound size={15} /> {place.population.toLocaleString("id-ID")}{" "}
          penduduk · Kemakmuran {prosperity(state, id)}/100
        </p>
      ) : null}
      {scores ? (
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
      ) : (
        <div className="c-letter-status">
          <strong>Kondisi saat ini</strong>
          <span>{infrastructureState(state, id)}</span>
        </div>
      )}
      <dl className="w-facts">
        <div>
          <dt>Nilai strategis</dt>
          <dd>{place.strategic}</dd>
        </div>
        {place.production.length ? (
          <div>
            <dt>Menghasilkan</dt>
            <dd>{place.production.join(", ")}</dd>
          </div>
        ) : null}
        <div>
          <dt>Bergantung pada</dt>
          <dd>{place.dependencies.join(", ")}</dd>
        </div>
        {place.connects ? (
          <div>
            <dt>Terhubung ke</dt>
            <dd>
              {place.connects.map((key) => locationById(key)?.name).join(", ")}
            </dd>
          </div>
        ) : null}
        {place.traffic ? (
          <div>
            <dt>Arus pasokan pada rute</dt>
            <dd>
              {place.traffic}% · {place.alternative}
            </dd>
          </div>
        ) : null}
        {place.habitat ? (
          <div>
            <dt>Habitat monster</dt>
            <dd>
              {place.habitat.map((key) => monsterById(key)?.name).join(", ")}
            </dd>
          </div>
        ) : null}
      </dl>
      {place.weights ? (
        <details className="c-fold">
          <summary>Peran dalam ringkasan guild</summary>
          <p className="g-story-hint">
            {covered
              ? "Masuk cakupan layanan guild. Bobot tiap bidang dibandingkan dengan total wilayah layanan."
              : "Sudah ditemukan. Ringkasan guild akan memasukkannya saat layanan diperluas."}
          </p>
          <dl className="w-weights">
            {needKeys.map((key) => (
              <div key={key}>
                <dt>{needLabels[key]}</dt>
                <dd>{place.weights![key]} bobot</dd>
              </div>
            ))}
          </dl>
        </details>
      ) : null}
      {place.weights && !covered ? (
        <div className="c-case-actions">
          <button
            type="button"
            disabled={state.busy}
            onClick={() => state.coverLocation(id)}
          >
            Perluas layanan ke {place.name} <ArrowRight size={15} />
          </button>
        </div>
      ) : null}
      {place.sites.length ? (
        <details className="c-fold">
          <summary>
            {place.sites.length} tempat di {place.name}
          </summary>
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
      {onRequest && requests.length ? (
        <details className="c-fold">
          <summary>{requests.length} pekerjaan di lokasi ini</summary>
          <div className="c-case-actions">
            {requests.map((request) => (
              <button
                type="button"
                key={request.id}
                onClick={() => onRequest(request.id)}
              >
                {request.title}
                <ArrowRight size={14} />
              </button>
            ))}
          </div>
        </details>
      ) : null}
      {reports.length ? (
        <details className="c-fold">
          <summary>Kronik lokasi</summary>
          <ol className="c-arc-entries">
            {reports.slice(0, 8).map((entry) => (
              <li key={entry.id}>
                <small>Hari {entry.day}</small>
                <strong>{entry.title}</strong>
                <p>{entry.body}</p>
              </li>
            ))}
          </ol>
        </details>
      ) : null}
    </section>
  );
}
