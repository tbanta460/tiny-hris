import type { Sql } from "./index";
import { columns, entitySpecs, quoted } from "./guildSchema";
import {
  flattenGuild,
  inflateGuild,
  type EntityRow,
} from "../guild/relational";
import { upgradeLocalRequests } from "@/Data/localRequests";

/** Only board rows change. Existing journeys, balances, history and revisions stay intact. */
export async function migrateLocalBoard(sql: Sql) {
  const spec = entitySpecs.find((s) => s.table === "guild_requests")!;
  const fields = columns(spec.fields);
  const names = [
    "id",
    "ordinal",
    "defined_paths",
    ...fields.map((f) => f.name),
  ];
  const jsonNames = new Set(
    fields.filter((f) => f.kind === "j").map((f) => f.name),
  );
  const guilds = await sql.query<EntityRow>(
    'SELECT * FROM guilds WHERE "simulationMode"=$1 ORDER BY id FOR UPDATE',
    ["foundation"],
  );
  for (const guild of guilds) {
    const existing = await sql.query<EntityRow>(
      "SELECT * FROM guild_requests WHERE guild_id=$1 ORDER BY ordinal,id",
      [guild.id],
    );
    const institutions = await sql.query<EntityRow>(
      "SELECT * FROM guild_institutions WHERE guild_id=$1 ORDER BY ordinal,id",
      [guild.id],
    );
    const state = inflateGuild({
      guilds: [guild],
      guild_requests: existing,
      guild_institutions: institutions,
    });
    state.requests = upgradeLocalRequests(
      state.requests,
      state.day,
      state.institutions,
    );
    const after = flattenGuild(state).guild_requests;
    let ordinal = Math.max(-1, ...existing.map((r) => r.ordinal)) + 1;
    for (const row of after) {
      const before = existing.find((r) => r.id === row.id);
      row.ordinal = before?.ordinal ?? ordinal++;
      if (
        before &&
        names.every(
          (name) => JSON.stringify(before[name]) === JSON.stringify(row[name]),
        )
      )
        continue;
      const values = [
        guild.id,
        ...names.map((name) =>
          jsonNames.has(name) && row[name] !== null
            ? JSON.stringify(row[name])
            : row[name],
        ),
      ];
      await sql.query(
        `INSERT INTO guild_requests (guild_id,${names.map(quoted).join(",")}) VALUES (${values.map((_, i) => `$${i + 1}`).join(",")}) ON CONFLICT(guild_id,id) DO UPDATE SET ${names
          .slice(1)
          .map((name) => `${quoted(name)}=EXCLUDED.${quoted(name)}`)
          .join(",")}`,
        values,
      );
    }
  }
}
