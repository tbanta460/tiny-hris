"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import WorldMap from "@/Components/GuildWorld/WorldMap";
import {
  ArrowUpRight,
  BookOpen,
  Castle,
  Check,
  ClipboardList,
  Landmark,
  ShieldAlert,
  Stethoscope,
  UserRoundPlus,
  UsersRound,
} from "lucide-react";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { attackProfiles, siteKey } from "@/Data/monsterAttack";
import { locationById } from "@/Data/world";
import { forestZones } from "@/Data/forests";
import HomeRow from "./HomeRow";
import CommunityOverview from "./CommunityOverview";

export default function GuildHome() {
  const state = useGuildData();
  const router = useRouter();
  const ready = state.counts.ready;
  const injured = state.counts.injured;
  const away = state.counts.expeditions;
  const dungeonAway = state.counts.dungeonRuns;
  const system = state.eventSystem;
  const outbreaks =
    state.epidemics?.outbreaks.filter((item) => item.status !== "resolved") ??
    [];
  const pendingBodies = state.world.remains.filter(
    (item) =>
      item.waterRiskDay !== undefined &&
      item.handledDay === undefined &&
      !outbreaks.some((event) => event.regionId === item.locationId),
  );
  const notices = attackProfiles.flatMap((profile) => {
    const place = locationById(profile.id)!;
    const attacks =
      system?.attacks.filter(
        (attack) =>
          attack.regionId === profile.id && attack.status === "active",
      ) ?? [];
    const damaged = place.sites.filter(
      (site) => (system?.sites[siteKey(profile.id, site.id)]?.damage ?? 0) > 0,
    );
    const occupied = place.sites.filter(
      (site) => system?.sites[siteKey(profile.id, site.id)]?.occupiedBy,
    );
    const shortage = system?.supplies[profile.id].shortageDays ?? 0;
    if (!attacks.length && !damaged.length && !shortage) return [];
    const title = attacks.length
      ? `${place.name} attacked`
      : shortage
        ? `${place.name} food shortage`
        : `${place.name} recovering`;
    const detail = occupied.length
      ? `${occupied[0].name} occupied${occupied.length > 1 ? ` · ${occupied.length} affected sites` : ""}`
      : shortage
        ? `Food shortage for ${shortage} days`
        : `${damaged.length} sites under repair`;
    return [
      {
        href: `/world/${profile.id}`,
        title,
        detail,
        urgent: attacks.length > 0 || shortage > 0,
      },
    ];
  });
  notices.push(
    ...forestZones.flatMap((zone) => {
      const fire = state.forests?.fires.find(
        (fire) => fire.zoneId === zone.id && fire.status === "burning",
      );
      const group = state.forests?.migrations.find(
        (group) => group.zoneId === zone.id && group.status === "moving",
      );
      if (!fire && !group) return [];
      return [
        {
          href: `/world/${zone.locationId}`,
          title: fire ? `Fire ${zone.name}` : `Migration from ${zone.name}`,
          detail: group
            ? "A group has left its habitat · Interception needed"
            : "Firefighting assistance needed",
          urgent: true,
        },
      ];
    }),
  );
  return (
    <div className="guild-home">
      <header className="home-heading">
        <h1>Guild Home</h1>
        <Link href="/guild" className="home-trust">
          {" "}
          Public trust{" "}
          <strong>
            {state.publicTrust}
            <small>/100</small>
          </strong>
        </Link>
      </header>
      <section id="region-map" className="home-map" aria-label="Valenwood Map">
        <WorldMap
          selected={null}
          onSelect={(id) => router.push(`/world/${id}`)}
        />
      </section>
      <CommunityOverview />
      <div className="home-grid">
        <div className="home-main">
          <section className="home-section" aria-labelledby="home-attention">
            <div className="home-section-heading">
              <h2 id="home-attention">Needs attention</h2>
              {notices.length ? <span>{notices.length}</span> : null}
            </div>
            <div className="home-list">
              {notices.map((notice) => (
                <HomeRow
                  key={notice.href}
                  icon={ShieldAlert}
                  {...notice}
                  meta="Review"
                />
              ))}
              {outbreaks.map((item) => (
                <HomeRow
                  key={item.id}
                  href={`/world/${item.regionId}`}
                  icon={Stethoscope}
                  title={`Outbreak in ${locationById(item.regionId)!.name}`}
                  detail={
                    item.status === "recovering"
                      ? "Residents recovering"
                      : "Clean water and treatment needed"
                  }
                  urgent
                />
              ))}
              {pendingBodies.map((item) => (
                <HomeRow
                  key={item.id}
                  href={`/world/${item.locationId}`}
                  icon={ShieldAlert}
                  title={`Remains need cleanup · ${locationById(item.locationId)!.name}`}
                  detail="Officials warn of water contamination"
                  urgent
                />
              ))}
              {injured ? (
                <HomeRow
                  href="/adventurers"
                  icon={Stethoscope}
                  title={`${injured} members need treatment`}
                  detail="Review conditions in the adventurer roster"
                  urgent
                />
              ) : null}
              {!notices.length &&
              !injured &&
              !outbreaks.length &&
              !pendingBodies.length ? (
                <div className="home-quiet">
                  <Check size={19} />
                  <span>No urgent news.</span>
                </div>
              ) : null}
            </div>
          </section>
          <section className="home-section" aria-labelledby="home-guild">
            <div className="home-section-heading">
              <h2 id="home-guild">Guild business</h2>
            </div>
            <div className="home-list">
              <HomeRow
                href="/requests"
                icon={ClipboardList}
                title="Request Board"
                detail="Choose a request and assemble a team."
                meta={`${state.counts.requests} available`}
              />
              <HomeRow
                href="/adventurers"
                icon={UsersRound}
                title="Guild Members"
                detail="Assignments, training, and treatment."
                meta={`${ready}/${state.counts.members} ready`}
              />
              <HomeRow
                href="/recruitment"
                icon={UserRoundPlus}
                title="Recruitment"
                detail="Meet prospective adventurers."
                meta={`${state.counts.applicants} applicants`}
              />
            </div>
          </section>
        </div>
        <aside className="home-side" aria-label="Regions and activities">
          <section className="home-section" aria-labelledby="home-region">
            <div className="home-section-heading">
              <h2 id="home-region">Region</h2>
              <a href="#region-map">
                {" "}
                Map <ArrowUpRight size={13} />
              </a>
            </div>
            <div className="home-list">
              {attackProfiles.map((profile) => {
                const place = locationById(profile.id)!;
                return (
                  <HomeRow
                    key={profile.id}
                    href={`/world/${profile.id}`}
                    icon={place.kind === "capital" ? Castle : Landmark}
                    title={place.name}
                    detail={place.role.split(",")[0]}
                  />
                );
              })}
            </div>
          </section>
          {away || dungeonAway ? (
            <section className="home-section" aria-labelledby="home-away">
              <div className="home-section-heading">
                <h2 id="home-away">On assignment</h2>
                <span>{away + dungeonAway} teams</span>
              </div>
              <div className="home-list">
                {dungeonAway ? (
                  <HomeRow
                    href="/world/silverdeep"
                    icon={ClipboardList}
                    title={`${dungeonAway} teams exploring Silverdeep`}
                    detail="Review exploration progress"
                  />
                ) : null}
                {away ? (
                  <HomeRow
                    href="/requests?status=active"
                    icon={ClipboardList}
                    title={`${away} teams working on requests`}
                    detail="Review ongoing assignments"
                  />
                ) : null}
              </div>
            </section>
          ) : null}
          <Link className="home-mail-link" href="/reports">
            <BookOpen size={17} /> Report Ledger{" "}
            <span>{state.counts.unread} new</span>
            <ArrowUpRight size={14} />
          </Link>
        </aside>
      </div>
    </div>
  );
}
