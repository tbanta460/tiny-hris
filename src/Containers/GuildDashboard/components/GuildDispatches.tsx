"use client";
import { Check, Flame, ShieldAlert, Stethoscope, Wind } from "lucide-react";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { attackProfiles, siteKey } from "@/Data/monsterAttack";
import { locationById } from "@/Data/world";
import { forestZones } from "@/Data/forests";
import HomeRow from "./HomeRow";

export default function GuildDispatches() {
  const state = useGuildData();
  const system = state.eventSystem;
  const outbreaks =
    state.epidemics?.outbreaks.filter((item) => item.status !== "resolved") ??
    [];
  const remains = state.world.remains.filter(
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
    return [
      {
        id: `region-${profile.id}`,
        href: `/world/${profile.id}`,
        icon: ShieldAlert,
        title: attacks.length
          ? `${place.name} under attack`
          : shortage
            ? `${place.name} food shortage`
            : `${place.name} is recovering`,
        detail: occupied.length
          ? `${occupied[0].name} occupied${occupied.length > 1 ? ` · ${occupied.length} affected sites` : ""}`
          : shortage
            ? `Food shortage for ${shortage} days`
            : `${damaged.length} sites under repair`,
        urgent: attacks.length > 0 || shortage > 0,
      },
    ];
  });
  const fires = forestZones.flatMap((zone) => {
    const fire = state.forests?.fires.find(
      (item) => item.zoneId === zone.id && item.status === "burning",
    );
    const migration = state.forests?.migrations.find(
      (item) => item.zoneId === zone.id && item.status === "moving",
    );
    if (!fire && !migration) return [];
    return [
      {
        id: `forest-${zone.id}`,
        href: `/world/${zone.locationId}`,
        icon: fire ? Flame : Wind,
        title: fire ? `Fire in ${zone.name}` : `Migration from ${zone.name}`,
        detail: migration
          ? "A group has left its habitat. Interception needed."
          : "Firefighting assistance needed.",
        urgent: true,
      },
    ];
  });
  const total =
    notices.length +
    fires.length +
    outbreaks.length +
    remains.length +
    (state.counts.injured ? 1 : 0);
  return (
    <section className="desk-dispatches" aria-label="Guild attention">
      <div className={`desk-attention ${total ? "has-notices" : ""}`}>
        {total ? <ShieldAlert size={19} /> : <Check size={19} />}
        <span>
          {total
            ? `${total} ${total === 1 ? "matter needs" : "matters need"} attention`
            : "No urgent news"}
        </span>
      </div>
      {total ? (
        <div className="desk-dispatch-list">
          {[...notices, ...fires].map(({ id, ...notice }) => (
            <HomeRow key={id} {...notice} />
          ))}
          {outbreaks.map((item) => (
            <HomeRow
              key={item.id}
              href={`/world/${item.regionId}`}
              icon={Stethoscope}
              title={`Outbreak in ${locationById(item.regionId)?.name ?? item.regionId}`}
              detail={
                item.status === "recovering"
                  ? "Residents are recovering."
                  : "Clean water and treatment needed."
              }
              urgent={item.status !== "recovering"}
            />
          ))}
          {remains.map((item) => (
            <HomeRow
              key={item.id}
              href={`/world/${item.locationId}`}
              icon={ShieldAlert}
              title={`Remains in ${locationById(item.locationId)?.name ?? item.locationId}`}
              detail="Cleanup needed to prevent water contamination."
              urgent
            />
          ))}
          {state.counts.injured ? (
            <HomeRow
              href="/adventurers"
              icon={Stethoscope}
              title={`${state.counts.injured} ${state.counts.injured === 1 ? "adventurer needs" : "adventurers need"} treatment`}
              urgent
            />
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
