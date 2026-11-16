"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Compass,
  ScrollText,
  ShieldCheck,
  Swords,
  UsersRound,
} from "lucide-react";
import { Portrait, JobLabel, MemberStatus } from "@/Components/GuildUI";
import { canDeploy } from "@/Data/guildPrototype";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import DispatchDrawer from "@/Containers/GuildRequests/components/DispatchDrawer";
import { GuildEventOverview } from "@/Components/GuildWorld/AttackStatus";
import CouncilMap from "./CouncilMap";
import RegionChronicle from "./RegionChronicle";
import LocationDossier from "@/Components/GuildWorld/LocationDossier";
import RegionSummary from "@/Components/GuildWorld/RegionSummary";
import { StoryPanel } from "@/Components/GuildStories";
import { regionalScores } from "@/Data/world";
import {
  communityAreas,
  readCommunityCases,
  type Area,
} from "./communityCases";

export default function CouncilDesk() {
  const state = useGuildPrototypeStore();
  const [area, setArea] = useState<Area | "story" | "side-story">("food");
  const [locationId, setLocationId] = useState<string | null>(null);
  const scores = regionalScores(state);
  const [requestId, setRequestId] = useState<string | null>(null);
  const cases = readCommunityCases(state);
  const ready = state.members.filter(canDeploy).length;
  const expeditions = state.expeditions.filter(
    (entry) => entry.status === "active",
  );
  const latestReports = state.reports.slice(0, 3);

  return (
    <div className="c-desk">
      <header className="c-desk-heading">
        <div>
          <p className="c-kicker">
            <Compass size={15} /> Kerajaan Valencia <span>◆</span> Valenwood
          </p>
          <h1>Beranda Guild</h1>
          <p className="c-heading-note">
            Peta, surat, dan kabar dari permukiman di bawah pengawasan{" "}
            {state.guildName}.
          </p>
        </div>
        <div className="c-status-strip" aria-label="Keadaan guild">
          <Link href="/guild">
            <ShieldCheck size={19} />
            <span>
              <small>Kepercayaan warga</small>
              <strong>
                {state.publicTrust}
                <small> / 100</small>
              </strong>
            </span>
          </Link>
          <Link href="/adventurers">
            <UsersRound size={19} />
            <span>
              <small>Siap bertugas</small>
              <strong>
                {ready}
                <small> / {state.members.length}</small>
              </strong>
            </span>
          </Link>
        </div>
      </header>

      <GuildEventOverview onLocation={setLocationId} />
      <div className="c-council-grid">
        <section className="c-atlas c-frame" aria-labelledby="c-atlas-title">
          <div className="c-panel-heading">
            <div>
              <p className="c-kicker">Catatan wilayah</p>
              <h2 id="c-atlas-title">Kebutuhan Masyarakat</h2>
            </div>
            <Compass size={26} strokeWidth={1.2} />
          </div>
          <CouncilMap selected={locationId} onSelect={setLocationId} />
          <div
            className="c-area-tabs"
            role="group"
            aria-label="Bidang kebutuhan masyarakat"
          >
            {(Object.keys(communityAreas) as Area[]).map((key) => {
              const { icon: Icon, label } = communityAreas[key];
              return (
                <button
                  type="button"
                  key={key}
                  aria-pressed={key === area}
                  onClick={() => {
                    setLocationId(null);
                    setArea(key);
                  }}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{label}</span>
                  <small data-priority={cases[key].priority ?? 0}>
                    {scores[key]}/100
                  </small>
                </button>
              );
            })}
            {!state.eventSystem ? (
              <>
                <button
                  type="button"
                  className="c-story-tab"
                  aria-pressed={area === "story"}
                  onClick={() => {
                    setLocationId(null);
                    setArea("story");
                  }}
                >
                  <BookOpen size={18} aria-hidden="true" />
                  <span>Main Story</span>
                  <small>
                    {state.stories.main?.complete
                      ? "Bab selesai"
                      : state.stories.main
                        ? "Berlangsung"
                        : "Siap dimulai"}
                  </small>
                </button>
                <button
                  type="button"
                  className="c-story-tab"
                  aria-pressed={area === "side-story"}
                  onClick={() => {
                    setLocationId(null);
                    setArea("side-story");
                  }}
                >
                  <BookOpen size={18} />
                  <span>Side Story</span>
                  <small>Kisah Rowan</small>
                </button>
              </>
            ) : null}
          </div>
          <RegionSummary
            metric={area === "story" || area === "side-story" ? "safety" : area}
            onSelect={setLocationId}
          />
          <Link href="/world" className="c-text-link w-atlas-link">
            Buka atlas dan bestiari <ArrowRight size={14} />
          </Link>
        </section>

        {locationId ? (
          <LocationDossier id={locationId} onRequest={setRequestId} />
        ) : area === "story" ? (
          <StoryPanel id="main" />
        ) : area === "side-story" ? (
          <StoryPanel id="rowan" />
        ) : (
          <RegionChronicle key={area} area={area} onRequest={setRequestId} />
        )}
      </div>

      <div className="c-hall-grid">
        <section className="c-frame c-hall">
          <div className="c-panel-heading">
            <div>
              <p className="c-kicker">Balai guild</p>
              <h2>Para Petualang</h2>
            </div>
            <Link href="/adventurers" className="c-text-link">
              Daftar anggota <ArrowRight size={14} />
            </Link>
          </div>
          <div className="c-roster">
            {state.members.slice(0, 6).map((member) => (
              <Link
                href={`/adventurers/${member.id}`}
                key={member.id}
                className="c-member"
              >
                <Portrait member={member} />
                <div>
                  <strong>{member.name}</strong>
                  <JobLabel member={member} />
                  <MemberStatus member={member} />
                </div>
              </Link>
            ))}
          </div>
        </section>
        <section className="c-frame c-hall">
          <div className="c-panel-heading">
            <div>
              <p className="c-kicker">Surat masuk</p>
              <h2>Kabar Terbaru</h2>
            </div>
            <Link href="/reports" className="c-text-link">
              Buku laporan <ArrowRight size={14} />
            </Link>
          </div>
          <ul className="c-letters">
            {latestReports.map((entry) => (
              <li key={entry.id}>
                <BookOpen size={17} aria-hidden="true" />
                <div>
                  <small>
                    Hari {entry.day}
                    {entry.unread ? " · Baru" : ""}
                  </small>
                  <strong>{entry.title}</strong>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="c-hall-grid">
        <section className="c-frame c-hall">
          <div className="c-panel-heading">
            <div>
              <p className="c-kicker">Di luar balai</p>
              <h2>Penugasan Berjalan</h2>
            </div>
            <Link href="/requests" className="c-text-link">
              Papan permintaan <ArrowRight size={14} />
            </Link>
          </div>
          <ul className="c-letters">
            {expeditions.map((entry) => (
              <li key={entry.id}>
                <Swords size={17} aria-hidden="true" />
                <div>
                  <small>Kembali hari {entry.returnDay}</small>
                  <strong>
                    {
                      state.requests.find(
                        (request) => request.id === entry.requestId,
                      )?.title
                    }
                  </strong>
                </div>
              </li>
            ))}
            {state.members
              .filter(
                (member) =>
                  member.status === "academy" || member.status === "treatment",
              )
              .map((member) => (
                <li key={member.id}>
                  <BookOpen size={17} aria-hidden="true" />
                  <div>
                    <small>Kembali hari {member.availableDay}</small>
                    <strong>
                      {member.name} ·{" "}
                      {member.status === "academy" ? "Pendidikan" : "Perawatan"}
                    </strong>
                  </div>
                </li>
              ))}
          </ul>
          {expeditions.length === 0 &&
          !state.members.some(
            (member) =>
              member.status === "academy" || member.status === "treatment",
          ) ? (
            <p className="c-heading-note">
              Semua anggota sudah kembali ke balai.
            </p>
          ) : null}
        </section>
        {
          <section className="c-frame c-hall c-chronicle">
            <p className="c-kicker">
              <ScrollText size={16} /> Cerita utama · Tanpa tenggat
            </p>
            <h2>Jejak Segel Utara</h2>
            <p>
              {state.stories.main?.complete
                ? "Bab pertama selesai. Chapter yang sudah dibaca tersimpan dalam kronik."
                : "Buka surat kerajaan, ikuti chapter, dan tentukan kapan guild siap menghadapi kejadian berikutnya."}
            </p>
            <button
              type="button"
              onClick={() => {
                setArea("story");
                setLocationId(null);
                document
                  .getElementById("c-atlas-title")
                  ?.scrollIntoView({ block: "start" });
              }}
            >
              Buka kronik <ArrowRight size={15} />
            </button>
          </section>
        }
      </div>

      {requestId ? (
        <DispatchDrawer
          key={requestId}
          requestId={requestId}
          onClose={() => setRequestId(null)}
        />
      ) : null}
    </div>
  );
}
