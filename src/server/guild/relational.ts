import { randomUUID } from "node:crypto";
import type { Sql } from "@/server/db";
import {
  columns,
  entitySpecs,
  guildFields,
  quoted,
} from "@/server/db/guildSchema";
import type { GuildState, Applicant } from "@/Types/guild";

type ObjectValue = Record<string, unknown>;
export type EntityRow = ObjectValue & {
  id: string;
  ordinal: number;
  defined_paths: string[];
};
export type GuildRows = Record<string, EntityRow[]>;
export { unpack as unpackEntity };
const clean = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
function read(object: unknown, path: string): unknown {
  return path
    .split(".")
    .reduce<unknown>(
      (value, key) =>
        value && typeof value === "object"
          ? (value as ObjectValue)[key]
          : undefined,
      object,
    );
}
function write(object: ObjectValue, path: string, value: unknown) {
  const parts = path.split(".");
  let target = object;
  for (const key of parts.slice(0, -1))
    target = (target[key] ??= {}) as ObjectValue;
  target[parts.at(-1)!] = value;
}
function pack(
  object: unknown,
  fields: string,
): ObjectValue & { defined_paths: string[] } {
  const row: ObjectValue & { defined_paths: string[] } = { defined_paths: [] };
  for (const { path, name } of columns(fields)) {
    const value = read(object, path);
    if (value !== undefined) row.defined_paths.push(path);
    row[name] = value === undefined ? null : clean(value);
  }
  return row;
}
function unpack(row: ObjectValue, fields: string): ObjectValue {
  const object: ObjectValue = {};
  for (const { path, name } of columns(fields)) {
    if ((row.defined_paths as string[]).includes(path))
      write(object, path, row[name]);
  }
  return object;
}

export function flattenGuild(state: GuildState): GuildRows {
  const tables: GuildRows = Object.fromEntries(
    entitySpecs.map((spec) => [spec.table, []]),
  );
  tables.guilds = [{ id: "", ordinal: 0, ...pack(state, guildFields) }];
  const add = (table: string, id: string, object: unknown) => {
    const spec = entitySpecs.find((item) => item.table === table)!;
    tables[table].push({
      id,
      ordinal: tables[table].length,
      ...pack(object, spec.fields),
    });
  };
  for (const member of state.members) {
    add("guild_members", member.id, { ...member, memberGroup: "member" });
    if (member.skillStudy)
      add("guild_skill_studies", member.id, {
        ...member.skillStudy,
        memberId: member.id,
      });
    if (member.training)
      add("guild_training", member.id, {
        ...member.training,
        memberId: member.id,
      });
  }
  for (const institution of state.institutions)
    add("guild_institutions", institution.id, institution);
  const candidates = new Map<string, Applicant>();
  for (const [id, cohort] of Object.entries(
    state.academyGraduation?.cohorts ?? {},
  )) {
    add("guild_cohorts", id, cohort);
    for (const candidate of cohort.candidates)
      candidates.set(candidate.id, candidate);
  }
  for (const applicant of state.applicants)
    candidates.set(applicant.id, applicant);
  for (const applicant of candidates.values()) {
    add("guild_candidate_profiles", applicant.id, {
      ...applicant.member,
      profileMemberId: applicant.member.id,
    });
    add("guild_applicants", applicant.id, {
      ...applicant,
      memberId: applicant.member.id,
      offered: state.applicants.some((item) => item.id === applicant.id),
    });
  }
  for (const request of state.requests)
    add("guild_requests", request.id, request);
  for (const expedition of state.expeditions) {
    add("guild_expeditions", expedition.id, {
      ...expedition,
      casualtiesRecorded: expedition.casualtyIds !== undefined,
    });
    for (const [index, memberId] of expedition.memberIds.entries()) {
      add("guild_expedition_members", `${expedition.id}/${index}`, {
        expeditionId: expedition.id,
        memberId,
        casualty: expedition.casualtyIds?.includes(memberId) ?? false,
        risk: expedition.mission?.risks.find(
          (risk) => risk.memberId === memberId,
        ),
      });
    }
  }
  for (const loot of state.loot ?? []) {
    add("guild_loot", loot.id, loot);
    for (const [index, memberId] of loot.memberIds.entries())
      add("guild_loot_members", `${loot.id}/${index}`, {
        lootId: loot.id,
        memberId,
      });
    for (const [index, itemId] of loot.itemIds.entries())
      add("guild_loot_items", `${loot.id}/${index}`, {
        lootId: loot.id,
        itemId,
      });
  }
  for (const item of state.equipment) add("guild_equipment", item.id, item);
  for (const report of state.reports) {
    add("guild_reports", report.id, {
      ...report,
      membersRecorded: report.memberIds !== undefined,
    });
    for (const [index, memberId] of (report.memberIds ?? []).entries())
      add("guild_report_members", `${report.id}/${index}`, {
        reportId: report.id,
        memberId,
      });
  }
  const regions = new Set([
    ...Object.keys(state.world.discovered),
    ...Object.keys(state.world.prosperity),
    ...Object.keys(state.eventSystem?.supplies ?? {}),
    ...state.world.serviceAreas,
    ...Object.keys(state.world.distress ?? {}),
  ]);
  for (const id of regions)
    add("guild_regions", id, {
      discoveredDay: state.world.discovered[id],
      serviceArea: state.world.serviceAreas.includes(id),
      prosperity: state.world.prosperity[id],
      distressPressure: state.world.distress?.[id],
      ...state.eventSystem?.supplies[
        id as keyof NonNullable<GuildState["eventSystem"]>["supplies"]
      ],
    });
  for (const [id, site] of Object.entries(state.eventSystem?.sites ?? {}))
    add("guild_sites", id, site);
  for (const incident of state.world.incidents)
    add("guild_incidents", incident.id, incident);
  for (const remains of state.world.remains)
    add("guild_remains", remains.id, remains);
  for (const attack of state.eventSystem?.attacks ?? [])
    add("guild_attacks", attack.id, attack);
  for (const schedule of state.eventSystem?.schedule ?? [])
    add("guild_attack_schedule", schedule.id, schedule);
  for (const outbreak of state.epidemics?.outbreaks ?? []) {
    add("guild_outbreaks", outbreak.id, outbreak);
    for (const source of outbreak.sources)
      add("guild_outbreak_sources", `${outbreak.id}/${source.id}`, {
        ...source,
        outbreakId: outbreak.id,
      });
  }
  for (const schedule of state.epidemics?.schedule ?? [])
    add("guild_outbreak_schedule", schedule.id, schedule);
  for (const [id, zone] of Object.entries(state.forests?.zones ?? {})) {
    add("guild_forest_zones", id, zone);
    for (const [monsterId, population] of Object.entries(zone.population))
      add("guild_habitat_populations", `${id}/${monsterId}`, {
        zoneId: id,
        monsterId,
        population,
      });
  }
  for (const fire of state.forests?.fires ?? [])
    add("guild_fires", fire.id, fire);
  for (const migration of state.forests?.migrations ?? [])
    add("guild_migrations", migration.id, migration);
  for (const schedule of state.forests?.schedule ?? [])
    add("guild_fire_schedule", schedule.id, schedule);
  for (const run of state.dungeon?.runs ?? []) {
    add("guild_dungeon_runs", run.id, run);
    for (const [index, memberId] of run.memberIds.entries())
      add("guild_dungeon_members", `${run.id}/${index}`, {
        runId: run.id,
        memberId,
      });
    for (const drop of run.pendingDrops)
      add("guild_dungeon_drops", `${run.id}/${drop.id}`, {
        ...drop,
        runId: run.id,
      });
    for (const [index, log] of run.log.entries())
      add("guild_dungeon_logs", `${run.id}/${index}`, {
        ...log,
        runId: run.id,
      });
  }
  for (const [id, story] of Object.entries(state.stories))
    add("guild_stories", id, story);
  for (const [eventType, events] of Object.entries({
    attack: state.eventSystem?.attacks ?? [],
    outbreak: state.epidemics?.outbreaks ?? [],
    fire: state.forests?.fires ?? [],
  }))
    for (const event of events) add("guild_events", event.id, { eventType });
  for (const request of state.requests)
    if (
      request.eventId &&
      !tables.guild_events.some((row) => row.id === request.eventId)
    )
      add("guild_events", request.eventId, { eventType: "legacy" });
  const records = (
    category: string,
    values: Record<string, unknown> | string[] | undefined,
  ) => {
    for (const [recordKey, value] of Object.entries(values ?? {}))
      add("guild_records", `${category}/${recordKey}`, {
        category,
        recordKey,
        value,
      });
  };
  records("storyStarted", state.storyStarted);
  records("serviceAreaOrder", state.world.serviceAreas);
  records("attackSeasons", state.eventSystem?.generatedSeasons);
  records("rewardedRequests", state.eventSystem?.rewardedRequests);
  records("rewardedEvents", state.eventSystem?.rewardedEvents);
  records("epidemicSeasons", state.epidemics?.generatedSeasons);
  records("fireSeasons", state.forests?.generatedSeasons);
  records("clearedFloors", state.dungeon?.clearedFloors);
  records("announcements", state.academyGraduation?.announcements);
  records("settled", state.institutionRelations?.settled);
  records("nextOfferDay", state.institutionRelations?.nextOfferDay);
  return tables;
}

export function inflateGuild(tables: GuildRows): GuildState {
  const state = unpack(tables.guilds[0], guildFields) as unknown as GuildState;
  const rows = (table: string) =>
    (tables[table] ?? []).map(
      (row) =>
        ({
          id: row.id,
          ...unpack(
            row,
            entitySpecs.find((spec) => spec.table === table)!.fields,
          ),
        }) as ObjectValue,
    );
  const typed = <T>(table: string) => rows(table) as unknown as T[];
  state.members = typed<
    GuildState["members"][number] & { memberGroup?: string }
  >("guild_members")
    .filter((member) => member.memberGroup !== "archived")
    .map(({ memberGroup: _group, ...member }) => member);
  state.institutions = typed("guild_institutions");
  for (const study of rows("guild_skill_studies")) {
    const member = state.members.find((m) => m.id === study.memberId);
    const { id: _id, memberId: _memberId, ...record } = study;
    if (member)
      member.skillStudy = record as unknown as NonNullable<
        typeof member.skillStudy
      >;
  }
  for (const training of rows("guild_training")) {
    const member = state.members.find((item) => item.id === training.memberId);
    if (member) {
      const { id: _id, memberId: _memberId, ...record } = training;
      member.training = record as unknown as NonNullable<
        typeof member.training
      >;
    }
  }
  const applicants = rows("guild_applicants").map(
    ({ memberId: _memberId, offered, ...row }) => {
      const profile = rows("guild_candidate_profiles").find(
        (item) => item.id === row.id,
      )!;
      const {
        id: _id,
        profileMemberId,
        memberGroup: _group,
        ...member
      } = profile;
      return {
        offered,
        applicant: {
          ...row,
          member: { ...member, id: profileMemberId },
        } as unknown as Applicant,
      };
    },
  );
  state.applicants = applicants
    .filter((item) => item.offered)
    .map((item) => item.applicant);
  if (state.academyGraduation)
    state.academyGraduation.cohorts = Object.fromEntries(
      rows("guild_cohorts").map(({ id, ...cohort }) => [
        id,
        {
          ...cohort,
          candidates: applicants
            .filter((item) => item.applicant.recommendation?.cohortId === id)
            .map((item) => item.applicant),
        },
      ]),
    ) as NonNullable<GuildState["academyGraduation"]>["cohorts"];
  state.requests = typed("guild_requests");
  state.expeditions = typed<GuildState["expeditions"][number]>(
    "guild_expeditions",
  ).map((expedition) => {
    const links = rows("guild_expedition_members").filter(
      (row) => row.expeditionId === expedition.id,
    );
    expedition.memberIds = links.map((row) => row.memberId as string);
    const casualties = links
      .filter((row) => row.casualty)
      .map((row) => row.memberId as string);
    if ((expedition as unknown as ObjectValue).casualtiesRecorded)
      expedition.casualtyIds = casualties;
    if (expedition.mission)
      expedition.mission.risks = links
        .filter((row) => row.risk)
        .map((row) => ({
          ...(row.risk as object),
          memberId: row.memberId,
        })) as NonNullable<typeof expedition.mission>["risks"];
    delete (expedition as unknown as ObjectValue).casualtiesRecorded;
    return expedition;
  });
  state.loot = typed<NonNullable<GuildState["loot"]>[number]>("guild_loot").map(
    (loot) => ({
      ...loot,
      memberIds: rows("guild_loot_members")
        .filter((row) => row.lootId === loot.id)
        .map((row) => row.memberId as string),
      itemIds: rows("guild_loot_items")
        .filter((row) => row.lootId === loot.id)
        .map((row) => row.itemId as string),
    }),
  );
  state.equipment = typed("guild_equipment");
  state.reports = typed<GuildState["reports"][number]>("guild_reports").map(
    (report) => {
      const links = rows("guild_report_members").filter(
        (row) => row.reportId === report.id,
      );
      if (links.length)
        report.memberIds = links.map((row) => row.memberId as string);
      delete (report as unknown as ObjectValue).membersRecorded;
      return report;
    },
  );
  state.world ??= { version: 1 } as GuildState["world"];
  state.world.discovered = {};
  state.world.prosperity = {};
  state.world.serviceAreas = [];
  for (const region of rows("guild_regions")) {
    const id = region.id as string;
    if (region.discoveredDay !== undefined)
      state.world.discovered[id] = region.discoveredDay as number;
    if (region.prosperity !== undefined)
      state.world.prosperity[id] = region.prosperity as number;
    if (region.distressPressure !== undefined)
      (state.world.distress ??= {})[id] = region.distressPressure as number;
    if (region.serviceArea) state.world.serviceAreas.push(id);
  }
  state.world.incidents = typed("guild_incidents");
  state.world.remains = typed("guild_remains");
  if (state.eventSystem) {
    state.eventSystem.attacks = typed("guild_attacks");
    state.eventSystem.schedule = typed("guild_attack_schedule");
    state.eventSystem.sites = Object.fromEntries(
      rows("guild_sites").map(({ id, ...site }) => [id, site]),
    );
    state.eventSystem.supplies = Object.fromEntries(
      rows("guild_regions")
        .filter((row) => row.stock !== undefined)
        .map((row) => [
          row.id,
          {
            stock: row.stock,
            shortageDays: row.shortageDays,
            foodScore: row.foodScore,
          },
        ]),
    ) as NonNullable<GuildState["eventSystem"]>["supplies"];
  }
  if (state.epidemics) {
    state.epidemics.outbreaks = typed<
      NonNullable<GuildState["epidemics"]>["outbreaks"][number]
    >("guild_outbreaks").map((outbreak) => ({
      ...outbreak,
      sources: rows("guild_outbreak_sources")
        .filter((source) => source.outbreakId === outbreak.id)
        .map(({ id, outbreakId: _outbreakId, ...source }) => ({
          ...source,
          id: (id as string).slice(outbreak.id.length + 1),
        })) as typeof outbreak.sources,
    }));
    state.epidemics.schedule = typed("guild_outbreak_schedule");
  }
  if (state.forests) {
    state.forests.zones = Object.fromEntries(
      rows("guild_forest_zones").map(({ id, ...zone }) => [
        id,
        {
          ...zone,
          population: Object.fromEntries(
            rows("guild_habitat_populations")
              .filter((row) => row.zoneId === id)
              .map((row) => [row.monsterId, row.population]),
          ),
        },
      ]),
    ) as NonNullable<GuildState["forests"]>["zones"];
    state.forests.fires = typed("guild_fires");
    state.forests.migrations = typed("guild_migrations");
    state.forests.schedule = typed("guild_fire_schedule");
  }
  if (state.dungeon)
    state.dungeon.runs = typed<
      NonNullable<GuildState["dungeon"]>["runs"][number]
    >("guild_dungeon_runs").map((run) => ({
      ...run,
      memberIds: rows("guild_dungeon_members")
        .filter((row) => row.runId === run.id)
        .map((row) => row.memberId as string),
      pendingDrops: rows("guild_dungeon_drops")
        .filter((row) => row.runId === run.id)
        .map(({ runId: _runId, id, ...drop }) => ({
          ...drop,
          id: (id as string).slice(run.id.length + 1),
        })) as typeof run.pendingDrops,
      log: rows("guild_dungeon_logs")
        .filter((row) => row.runId === run.id)
        .map(({ id: _id, runId: _runId, ...log }) => log) as typeof run.log,
    }));
  state.stories = Object.fromEntries(
    rows("guild_stories").map(({ id, ...story }) => [id, story]),
  );
  const recordRows = rows("guild_records");
  const record = (category: string) =>
    Object.fromEntries(
      recordRows
        .filter((row) => row.category === category)
        .map((row) => [row.recordKey, row.value]),
    );
  const list = (category: string) =>
    Object.values(record(category)) as string[];
  if (recordRows.some((row) => row.category === "serviceAreaOrder"))
    state.world.serviceAreas = list("serviceAreaOrder");
  state.storyStarted = record("storyStarted") as GuildState["storyStarted"];
  if (state.eventSystem) {
    state.eventSystem.generatedSeasons = list("attackSeasons");
    state.eventSystem.rewardedRequests = list("rewardedRequests");
    state.eventSystem.rewardedEvents = list("rewardedEvents");
  }
  if (state.epidemics)
    state.epidemics.generatedSeasons = list("epidemicSeasons");
  if (state.forests) state.forests.generatedSeasons = list("fireSeasons");
  if (state.dungeon)
    state.dungeon.clearedFloors = record("clearedFloors") as Record<
      string,
      number
    >;
  if (state.academyGraduation)
    state.academyGraduation.announcements = record("announcements") as Record<
      string,
      boolean
    >;
  if (state.institutionRelations) {
    state.institutionRelations.settled = record("settled") as Record<
      string,
      boolean
    >;
    state.institutionRelations.nextOfferDay = record("nextOfferDay") as Record<
      string,
      number
    >;
  }
  return state;
}

export async function loadGuildRows(
  sql: Sql,
  guildId: string,
  boundedHistory = false,
): Promise<GuildRows> {
  const [guild] = await sql.query<EntityRow>(
    "SELECT * FROM guilds WHERE id=$1",
    [guildId],
  );
  if (!guild) throw new Error("Guild not found");
  const tables: GuildRows = { guilds: [guild] };
  // One round trip, rather than one network request per relational table.
  const records = await sql.query<{ table_name: string; entity: EntityRow }>(
    entitySpecs
      .map(
        (spec) =>
          `SELECT '${spec.table}' AS table_name,to_jsonb(t) AS entity FROM ${spec.table} t WHERE guild_id=$1${boundedHistory && spec.table === "guild_reports" ? " AND id IN (SELECT id FROM guild_reports WHERE guild_id=$1 ORDER BY ordinal LIMIT 100)" : boundedHistory && spec.table === "guild_report_members" ? ' AND "reportId" IN (SELECT id FROM guild_reports WHERE guild_id=$1 ORDER BY ordinal LIMIT 100)' : boundedHistory && spec.table === "guild_expeditions" ? ` AND (status='active' OR id IN (SELECT id FROM guild_expeditions WHERE guild_id=$1 ORDER BY "departedDay" DESC LIMIT 50))` : boundedHistory && spec.table === "guild_expedition_members" ? ` AND "expeditionId" IN (SELECT id FROM guild_expeditions WHERE guild_id=$1 AND (status='active' OR id IN (SELECT id FROM guild_expeditions WHERE guild_id=$1 ORDER BY "departedDay" DESC LIMIT 50)))` : ""}`,
      )
      .join(" UNION ALL "),
    [guildId],
  );
  for (const spec of entitySpecs)
    tables[spec.table] = records
      .filter((row) => row.table_name === spec.table)
      .map((row) => row.entity)
      .sort((a, b) => a.ordinal - b.ordinal || a.id.localeCompare(b.id));
  return tables;
}

// Preserve stable order values when new reports arrive at the front. Existing
// rows do not need to be rewritten just because their array index shifted.
function stableOrdinals(before: EntityRow[], after: EntityRow[]) {
  const previous = new Map(before.map((row) => [row.id, row.ordinal]));
  const anchors = after
    .map((row, index) => ({ index, ordinal: previous.get(row.id) }))
    .filter((row) => row.ordinal !== undefined) as {
    index: number;
    ordinal: number;
  }[];
  if (
    anchors.some(
      (row, index) => index > 0 && row.ordinal <= anchors[index - 1].ordinal,
    )
  )
    return;
  for (let i = 0; i < after.length; i++) {
    const old = previous.get(after[i].id);
    if (old !== undefined) {
      after[i].ordinal = old;
      continue;
    }
    const left = anchors.filter((row) => row.index < i).at(-1);
    const right = anchors.find((row) => row.index > i);
    after[i].ordinal =
      left && right
        ? left.ordinal +
          ((right.ordinal - left.ordinal) * (i - left.index)) /
            (right.index - left.index)
        : right
          ? right.ordinal - (right.index - i)
          : left
            ? left.ordinal + (i - left.index)
            : i;
  }
}

export async function persistGuildRows(
  sql: Sql,
  guildId: string,
  state: GuildState,
  before?: GuildRows,
) {
  const tables = flattenGuild(state);
  // Keep tombstones for members referenced by historical reports/expeditions.
  for (const row of before?.guild_members ?? [])
    if (!tables.guild_members.some((next) => next.id === row.id))
      tables.guild_members.push({ ...row, memberGroup: "archived" });
  const references = [
    ...tables.guild_expedition_members.map((row) => row.memberId),
    ...tables.guild_report_members.map((row) => row.memberId),
    ...tables.guild_loot_members.map((row) => row.memberId),
    ...tables.guild_equipment.flatMap((row) => [row.ownerId, row.holderId]),
  ].filter((id): id is string => typeof id === "string");
  for (const id of new Set(references))
    if (!tables.guild_members.some((row) => row.id === id))
      tables.guild_members.push({
        id,
        ordinal: tables.guild_members.length,
        ...pack({ name: id, memberGroup: "archived" }, entitySpecs[0].fields),
      });
  const root = tables.guilds[0];
  const rootNames = [
    "defined_paths",
    ...columns(guildFields).map((column) => column.name),
  ];
  await sql.query(
    `UPDATE guilds SET ${rootNames.map((name, index) => `${quoted(name)}=$${index + 2}`).join(",")}, updated_at=now() WHERE id=$1`,
    [guildId, ...rootNames.map((name) => root[name])],
  );
  for (const spec of entitySpecs) {
    const oldRows = before?.[spec.table] ?? [];
    stableOrdinals(oldRows, tables[spec.table]);
    const previous = new Map(oldRows.map((row) => [row.id, row]));
    const names = [
      "id",
      "ordinal",
      "defined_paths",
      ...columns(spec.fields).map((column) => column.name),
    ];
    const jsonNames = new Set(
      columns(spec.fields)
        .filter((column) => column.kind === "j")
        .map((column) => column.name),
    );
    const upserts = tables[spec.table].filter(
      (row) =>
        !previous.has(row.id) ||
        names.some(
          (name) =>
            JSON.stringify(row[name]) !==
            JSON.stringify(previous.get(row.id)![name]),
        ),
    );
    // Batch per table to avoid one network round trip per member/report.
    for (let offset = 0; offset < upserts.length; offset += 150) {
      const batch = upserts.slice(offset, offset + 150);
      const values: unknown[] = [];
      const tuples = batch.map(
        (row) =>
          "(" +
          [
            guildId,
            ...names.map((name) =>
              jsonNames.has(name) && row[name] !== null
                ? JSON.stringify(row[name])
                : row[name],
            ),
          ]
            .map((value) => {
              values.push(value);
              return `$${values.length}`;
            })
            .join(",") +
          ")",
      );
      await sql.query(
        `INSERT INTO ${spec.table} (guild_id,${names.map(quoted).join(",")}) VALUES ${tuples.join(",")} ON CONFLICT(guild_id,id) DO UPDATE SET ${names
          .slice(1)
          .map((name) => `${quoted(name)}=EXCLUDED.${quoted(name)}`)
          .join(",")}`,
        values,
      );
    }
    const deleted = oldRows
      .filter((row) => !tables[spec.table].some((next) => next.id === row.id))
      .map((row) => row.id);
    if (deleted.length)
      await sql.query(
        `DELETE FROM ${spec.table} WHERE guild_id=$1 AND id=ANY($2::text[])`,
        [guildId, deleted],
      );
  }
}

export async function insertRelationalGuild(
  sql: Sql,
  state: GuildState,
  legacyHash?: string,
  ownerId?: string,
  revision = 0,
) {
  const guildId = randomUUID();
  await sql.query(
    "INSERT INTO guilds(id,owner_id,legacy_token_hash,revision,defined_paths) VALUES($1,$2,$3,$4,$5)",
    [guildId, ownerId ?? null, legacyHash ?? null, revision, []],
  );
  await persistGuildRows(sql, guildId, state);
  return guildId;
}
