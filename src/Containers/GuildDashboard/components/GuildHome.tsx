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
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { canDeploy } from "@/Data/guildPrototype";
import { attackProfiles, siteKey } from "@/Data/monsterAttack";
import { locationById } from "@/Data/world";
import { forestZones } from "@/Data/forests";
import HomeRow from "./HomeRow";
import CommunityOverview from "./CommunityOverview";

export default function GuildHome() {
  const state = useGuildPrototypeStore();
  const router = useRouter();
  const ready = state.members.filter(canDeploy).length;
  const open = state.requests.filter(
    (request) =>
      request.status === "open" &&
      request.kind !== "story" &&
      (!request.locationId ||
        state.world.discovered[request.locationId] !== undefined),
  );
  const away = state.expeditions.filter(
    (expedition) => expedition.status === "active",
  );
  const dungeonAway =
    state.dungeon?.runs.filter((run) => run.phase !== "completed").length ?? 0;
  const injured = state.members.filter(
    (member) =>
      member.status !== "dead" && (member.injury || member.health < 70),
  );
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
      ? `${place.name} diserang`
      : shortage
        ? `${place.name} kekurangan pangan`
        : `${place.name} dalam pemulihan`;
    const detail = occupied.length
      ? `${occupied[0].name} dikuasai${occupied.length > 1 ? ` · ${occupied.length} tempat terdampak` : ""}`
      : shortage
        ? `Kekurangan pangan berlangsung ${shortage} hari`
        : `${damaged.length} tempat sedang diperbaiki`;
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
          title: fire ? `Kebakaran ${zone.name}` : `Migrasi dari ${zone.name}`,
          detail: group
            ? "Kawanan keluar dari habitat · Pencegatan diperlukan"
            : "Bantuan pemadaman diperlukan",
          urgent: true,
        },
      ];
    }),
  );
  return (
    <div className="guild-home">
      <header className="home-heading">
        <h1>Beranda Guild</h1>
        <Link href="/guild" className="home-trust">
          Kepercayaan warga{" "}
          <strong>
            {state.publicTrust}
            <small>/100</small>
          </strong>
        </Link>
      </header>
      <section
        id="peta-wilayah"
        className="home-map"
        aria-label="Peta Valenwood"
      >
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
              <h2 id="home-attention">Perlu perhatian</h2>
              {notices.length ? <span>{notices.length}</span> : null}
            </div>
            <div className="home-list">
              {notices.map((notice) => (
                <HomeRow
                  key={notice.href}
                  icon={ShieldAlert}
                  {...notice}
                  meta="Tinjau"
                />
              ))}
              {outbreaks.map((item) => (
                <HomeRow
                  key={item.id}
                  href={`/world/${item.regionId}`}
                  icon={Stethoscope}
                  title={`Wabah di ${locationById(item.regionId)!.name}`}
                  detail={
                    item.status === "recovering"
                      ? "Warga dalam pemulihan"
                      : "Air bersih dan perawatan diperlukan"
                  }
                  urgent
                />
              ))}
              {pendingBodies.map((item) => (
                <HomeRow
                  key={item.id}
                  href={`/world/${item.locationId}`}
                  icon={ShieldAlert}
                  title={`Bangkai perlu ditangani · ${locationById(item.locationId)!.name}`}
                  detail="Petugas memperingatkan risiko pencemaran air"
                  urgent
                />
              ))}
              {injured.length ? (
                <HomeRow
                  href="/adventurers"
                  icon={Stethoscope}
                  title={`${injured.length} anggota membutuhkan perawatan`}
                  detail={injured
                    .map((member) => member.name.split(" ")[0])
                    .join(", ")}
                  urgent
                />
              ) : null}
              {!notices.length &&
              !injured.length &&
              !outbreaks.length &&
              !pendingBodies.length ? (
                <div className="home-quiet">
                  <Check size={19} />
                  <span>Belum ada kabar mendesak.</span>
                </div>
              ) : null}
            </div>
          </section>
          <section className="home-section" aria-labelledby="home-guild">
            <div className="home-section-heading">
              <h2 id="home-guild">Urusan guild</h2>
            </div>
            <div className="home-list">
              <HomeRow
                href="/requests"
                icon={ClipboardList}
                title="Papan Permintaan"
                detail="Pilih pekerjaan dan susun tim."
                meta={`${open.length} tersedia`}
              />
              <HomeRow
                href="/adventurers"
                icon={UsersRound}
                title="Anggota Guild"
                detail="Penugasan, pendidikan, dan perawatan."
                meta={`${ready}/${state.members.filter((member) => member.status !== "dead").length} siap`}
              />
              <HomeRow
                href="/recruitment"
                icon={UserRoundPlus}
                title="Pendaftaran"
                detail="Kenali calon petualang baru."
                meta={`${state.applicants.length} pelamar`}
              />
            </div>
          </section>
        </div>
        <aside className="home-side" aria-label="Wilayah dan aktivitas">
          <section className="home-section" aria-labelledby="home-region">
            <div className="home-section-heading">
              <h2 id="home-region">Wilayah</h2>
              <a href="#peta-wilayah">
                Peta <ArrowUpRight size={13} />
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
          {away.length || dungeonAway ? (
            <section className="home-section" aria-labelledby="home-away">
              <div className="home-section-heading">
                <h2 id="home-away">Dalam penugasan</h2>
                <span>{away.length + dungeonAway} tim</span>
              </div>
              <div className="home-list">
                {state.dungeon?.runs
                  .filter((run) => run.phase !== "completed")
                  .map((run) => (
                    <HomeRow
                      key={run.id}
                      href="/world/silverdeep"
                      icon={ClipboardList}
                      title={`Silverdeep · Lantai ${run.floor}`}
                      detail={
                        run.phase === "returning"
                          ? "Dalam perjalanan pulang"
                          : `Estimasi kembali hari ${run.returnDay}`
                      }
                    />
                  ))}
                {away.map((expedition) => (
                  <HomeRow
                    key={expedition.id}
                    href={`/requests?status=active&request=${encodeURIComponent(expedition.requestId)}`}
                    icon={ClipboardList}
                    title={
                      state.requests.find(
                        (request) => request.id === expedition.requestId,
                      )?.title ?? "Penugasan guild"
                    }
                    detail={
                      expedition.outcome === "success"
                        ? "Tujuan selesai · Dalam perjalanan pulang"
                        : `Kembali hari ${expedition.returnDay}`
                    }
                  />
                ))}
              </div>
            </section>
          ) : null}
          <Link className="home-mail-link" href="/reports">
            <BookOpen size={17} />
            Buku Laporan
            <span>
              {state.reports.filter((report) => report.unread).length} baru
            </span>
            <ArrowUpRight size={14} />
          </Link>
        </aside>
      </div>
    </div>
  );
}
