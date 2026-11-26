import { initializeMemberSkills } from "@/Data/memberSkills";
import { guildNameForDisplay } from "@/Data/branding";
import type { Sql } from "@/server/db";
import { entitySpecs, guildFields } from "@/server/db/guildSchema";
import {
  inflateGuild,
  unpackEntity,
  type GuildRows,
  type EntityRow,
} from "./relational";
import type { GuildResource, ResourceResponse, GuildCounts } from "@/Types/api";
import type { GuildState } from "@/Types/guild";

const tables: Record<Exclude<GuildResource, "summary">, string[]> = {
  stories: ["guild_stories"],
  members: ["guild_members", "guild_training", "guild_skill_studies"],
  requests: ["guild_requests"],
  expeditions: ["guild_expeditions", "guild_expedition_members"],
  world: [
    "guild_regions",
    "guild_sites",
    "guild_incidents",
    "guild_remains",
    "guild_attacks",
    "guild_outbreaks",
    "guild_outbreak_sources",
    "guild_forest_zones",
    "guild_habitat_populations",
    "guild_fires",
    "guild_migrations",
    "guild_stories",
    "guild_records",
  ],
  institutions: ["guild_institutions", "guild_records"],
  equipment: [
    "guild_equipment",
    "guild_loot",
    "guild_loot_members",
    "guild_loot_items",
  ],
  recruitment: [
    "guild_applicants",
    "guild_candidate_profiles",
    "guild_cohorts",
    "guild_records",
  ],
  dungeon: [
    "guild_dungeon_runs",
    "guild_dungeon_members",
    "guild_dungeon_drops",
    "guild_dungeon_logs",
    "guild_records",
  ],
  reports: ["guild_reports", "guild_report_members"],
};
const fields: Record<
  Exclude<GuildResource, "summary">,
  (keyof GuildState)[]
> = {
  stories: ["stories"],
  members: ["members"],
  requests: ["requests"],
  expeditions: ["expeditions"],
  world: [
    "world",
    "eventSystem",
    "forests",
    "epidemics",
    "stories",
    "storyStarted",
  ],
  institutions: ["institutions", "institutionRelations"],
  equipment: ["equipment", "loot"],
  recruitment: ["applicants", "academyGraduation"],
  dungeon: ["dungeon"],
  reports: ["reports"],
};
export function isGuildResource(value: string): value is GuildResource {
  return value === "summary" || value in tables;
}
export async function guildSummary(
  sql: Sql,
  guildId: string,
): Promise<ResourceResponse> {
  const [guild] = await sql.query<EntityRow & { revision: number }>(
    "SELECT * FROM guilds WHERE id=$1",
    [guildId],
  );
  if (!guild) throw new Error("Guild not found");
  const [counts] = await sql.query<GuildCounts>(
    `SELECT
    (SELECT count(*)::int FROM guild_members WHERE guild_id=$1 AND "memberGroup"='member') AS members,
    (SELECT count(*)::int FROM guild_members WHERE guild_id=$1 AND "memberGroup"='member' AND status='ready' AND health>=70 AND fatigue<=80 AND injury IS NULL AND death IS NULL) AS ready,
    (SELECT count(*)::int FROM guild_members WHERE guild_id=$1 AND "memberGroup"='member' AND status!='dead' AND (injury IS NOT NULL OR health<70)) AS injured,
    (SELECT count(*)::int FROM guild_requests WHERE guild_id=$1 AND status='open' AND kind!='story') AS requests,
    (SELECT count(*)::int FROM guild_applicants WHERE guild_id=$1 AND offered) AS applicants,
    (SELECT count(*)::int FROM guild_expeditions WHERE guild_id=$1 AND status='active') AS expeditions,
    (SELECT count(*)::int FROM guild_dungeon_runs WHERE guild_id=$1 AND phase!='completed') AS "dungeonRuns",
    (SELECT count(*)::int FROM guild_reports WHERE guild_id=$1 AND unread) AS unread`,
    [guildId],
  );
  return {
    guildId,
    revision: guild.revision,
    data: {
      ...(unpackEntity(guild, guildFields) as Partial<GuildState>),
      guildName: guildNameForDisplay(guild.guildName as string | undefined),
    },
    counts,
  };
}

export async function guildResource(
  sql: Sql,
  guildId: string,
  resource: GuildResource,
  params: URLSearchParams,
  admin = false,
): Promise<ResourceResponse> {
  if (resource === "summary") return guildSummary(sql, guildId);
  const [guild] = await sql.query<EntityRow & { revision: number }>(
    "SELECT * FROM guilds WHERE id=$1",
    [guildId],
  );
  if (!guild) throw new Error("Guild not found");
  const rows: GuildRows = { guilds: [guild] };
  for (const spec of entitySpecs) rows[spec.table] = [];
  const page = Math.max(1, Math.min(100000, Number(params.get("page")) || 1));
  const size = resource === "reports" ? 25 : 50;
  const memberId = params.get("memberId");
  const detail = params.get("id");
  let total: number | undefined;
  for (const table of tables[resource]) {
    const values: unknown[] = [guildId];
    let where = "guild_id=$1";
    let suffix = "ORDER BY ordinal,id";
    if (table === "guild_members") {
      where += " AND \"memberGroup\"='member'";
      if (detail) {
        values.push(detail);
        where += " AND id=$2";
      } else {
        suffix += ` LIMIT ${size} OFFSET ${(page - 1) * size}`;
      }
    }
    if (table === "guild_members" && !detail) {
      const status = params.get("status");
      if (status === "fallen") where += " AND status='dead'";
      else if (status === "care")
        where +=
          " AND status!='dead' AND (injury IS NOT NULL OR status='treatment')";
      else if (status && status !== "all") {
        values.push(status);
        where += ` AND status=$${values.length}`;
      } else where += " AND status!='dead'";
      const job = params.get("job");
      if (job && job !== "all") {
        values.push(job);
        where += ` AND job=$${values.length}`;
      }
      const search = params.get("search");
      if (search) {
        values.push("%" + search + "%");
        where += ` AND name ILIKE $${values.length}`;
      }
    }
    if (["guild_training", "guild_skill_studies"].includes(table) && detail) {
      values.push(detail);
      where += ' AND "memberId"=$2';
    }
    if (table === "guild_requests") {
      if (detail) {
        values.push(detail);
        where += " AND id=$2";
      } else {
        const status = params.get("status");
        if (status && status !== "all") {
          values.push(status);
          where += ` AND status=$${values.length}`;
        } else if (!status) where += " AND status IN ('open','active')";
        suffix += ` LIMIT ${size} OFFSET ${(page - 1) * size}`;
      }
    }
    if (table === "guild_requests" && !detail) {
      for (const [parameter, column] of [
        ["event", "eventId"],
        ["institution", "institutionId"],
        ["rank", "rank"],
      ]) {
        const value = params.get(parameter);
        if (value) {
          values.push(value);
          where += ` AND "${column}"=$${values.length}`;
        }
      }
      const search = params.get("search");
      if (search) {
        values.push("%" + search + "%");
        where += ` AND (title ILIKE $${values.length} OR location ILIKE $${values.length})`;
      }
    }
    if (
      [
        "guild_attacks",
        "guild_outbreaks",
        "guild_fires",
        "guild_migrations",
      ].includes(table)
    ) {
      where +=
        " AND (status!='resolved' OR ordinal IN (SELECT ordinal FROM " +
        table +
        " WHERE guild_id=$1 ORDER BY ordinal DESC LIMIT 20))";
    }
    if (table === "guild_expeditions") {
      suffix = `ORDER BY CASE WHEN status='active' THEN 0 ELSE 1 END, "departedDay" DESC LIMIT 50 OFFSET ${(page - 1) * 50}`;
    }
    if (table === "guild_expedition_members") {
      values.push(rows.guild_expeditions.map((row) => row.id));
      where += ' AND "expeditionId"=ANY($2::text[])';
    }
    if (table === "guild_dungeon_runs") {
      suffix = `ORDER BY CASE WHEN phase!='completed' THEN 0 ELSE 1 END, "departedDay" DESC LIMIT 20 OFFSET ${(page - 1) * 20}`;
    }
    if (
      [
        "guild_dungeon_members",
        "guild_dungeon_logs",
        "guild_dungeon_drops",
      ].includes(table)
    ) {
      values.push(rows.guild_dungeon_runs.map((row) => row.id));
      where += ' AND "runId"=ANY($2::text[])';
    }
    if (table === "guild_equipment" && memberId) {
      values.push(memberId);
      where += ' AND ("ownerId"=$2 OR "holderId"=$2)';
    }
    if (table === "guild_reports") {
      if (memberId) {
        values.push(memberId);
        where +=
          ' AND id IN (SELECT "reportId" FROM guild_report_members WHERE guild_id=$1 AND "memberId"=$2)';
      }
      const filter = params.get("type");
      if (filter === "story") {
        where += ' AND "chapterId" IS NOT NULL';
      } else if (filter && filter !== "all") {
        values.push(filter);
        where += ` AND type=$${values.length}`;
      }
      if (params.get("day")) {
        values.push(Number(params.get("day")));
        where += ` AND day=$${values.length}`;
      }
      const [{ count }] = await sql.query<{ count: number }>(
        `SELECT count(*)::int AS count FROM guild_reports WHERE ${where}`,
        values,
      );
      total = count;
      suffix += ` LIMIT ${size} OFFSET ${(page - 1) * size}`;
    }
    if (table === "guild_report_members") {
      values.push(rows.guild_reports.map((row) => row.id));
      where += ' AND "reportId"=ANY($2::text[])';
    }
    if (table === "guild_applicants") where += " AND offered";
    if (table === "guild_candidate_profiles")
      where +=
        " AND id IN (SELECT id FROM guild_applicants WHERE guild_id=$1 AND offered)";
    if (table === "guild_records") {
      const categories =
        resource === "world"
          ? ["storyStarted", "serviceAreaOrder"]
          : resource === "institutions"
            ? ["nextOfferDay", "settled"]
            : resource === "dungeon"
              ? ["clearedFloors"]
              : ["announcements"];
      values.push(categories);
      where += " AND category=ANY($2::text[])";
    }
    rows[table] = await sql.query<EntityRow>(
      `SELECT * FROM ${table} WHERE ${where} ${suffix}`,
      values,
    );
  }
  // Join only the links needed for the returned report page.
  if (resource === "reports")
    rows.guild_report_members = rows.guild_report_members.filter((link) =>
      rows.guild_reports.some((report) => report.id === link.reportId),
    );
  if (resource === "world" && admin) {
    for (const table of [
      "guild_attack_schedule",
      "guild_outbreak_schedule",
      "guild_fire_schedule",
    ])
      rows[table] = await sql.query<EntityRow>(
        `SELECT * FROM ${table} WHERE guild_id=$1 AND status IN ('scheduled','active') ORDER BY ordinal`,
        [guildId],
      );
  }
  const state = inflateGuild(rows);
  state.members = state.members.map((member) =>
    initializeMemberSkills(member, state.starterSeed ?? 1),
  );
  state.applicants = state.applicants.map((applicant) => ({
    ...applicant,
    member: initializeMemberSkills(applicant.member, state.starterSeed ?? 1),
  }));
  const data: Partial<GuildState> = {};
  for (const field of fields[resource])
    Object.assign(data, { [field]: state[field] });
  const primary =
    resource === "members"
      ? rows.guild_members
      : resource === "requests"
        ? rows.guild_requests
        : resource === "reports"
          ? rows.guild_reports
          : undefined;
  let statusCounts: Record<string, number> | undefined;
  if (resource === "requests" && !detail) {
    const values: unknown[] = [guildId];
    let where = "guild_id=$1 AND kind!='story'";
    for (const [parameter, column] of [
      ["event", "eventId"],
      ["institution", "institutionId"],
      ["rank", "rank"],
    ]) {
      const value = params.get(parameter);
      if (value) {
        values.push(value);
        where += ` AND "${column}"=$${values.length}`;
      }
    }
    const counts = await sql.query<{ status: string; count: number }>(
      `SELECT status,count(*)::int AS count FROM guild_requests WHERE ${where} GROUP BY status`,
      values,
    );
    statusCounts = Object.fromEntries(
      counts.map((row) => [row.status, row.count]),
    );
    statusCounts.all = counts.reduce((sum, row) => sum + row.count, 0);
  }
  return {
    guildId,
    revision: guild.revision,
    data,
    ...(statusCounts ? { statusCounts } : {}),
    ...(primary
      ? {
          page,
          hasMore:
            total === undefined ? primary.length === size : page * size < total,
          total,
        }
      : {}),
  };
}
