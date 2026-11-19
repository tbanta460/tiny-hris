import type { Sql } from "./index";
import {
  insertRelationalGuild,
  inflateGuild,
  loadGuildRows,
} from "@/server/guild/relational";
import { normalizeWorld } from "@/server/guild/world";
import { seedFromString } from "@/Data/monsterAttack";
import type { GuildState } from "@/Types/guild";

export const legacyTables = [
  "EmployeePayrollComponents",
  "EmployeePayrolls",
  "AttendanceRecords",
  "PayrollComponents",
  "ContractQuests",
  "ContractEmployees",
  "ClientCompanies",
  "ClientContracts",
  "CompanyOfferings",
  "PlayerSessions",
  "Players",
];
export async function migrateLegacyGuilds(sql: Sql) {
  const [old] = await sql.query<{ name: string | null }>(
    "SELECT to_regclass($1)::text AS name",
    ['public."GuildSaves"'],
  );
  if (old.name) {
    const saves = await sql.query<{
      tokenHash: string;
      state: GuildState;
      revision: number;
    }>('SELECT * FROM "GuildSaves"');
    for (const save of saves) {
      const normalized = normalizeWorld(
        save.state,
        seedFromString(save.tokenHash),
      );
      const id = await insertRelationalGuild(
        sql,
        normalized,
        save.tokenHash,
        undefined,
        save.revision,
      );
      const restored = normalizeWorld(
        inflateGuild(await loadGuildRows(sql, id)),
        seedFromString(save.tokenHash),
      );
      const canonical = (value: unknown): unknown =>
        Array.isArray(value)
          ? value.map(canonical)
          : value && typeof value === "object"
            ? Object.fromEntries(
                Object.entries(value as Record<string, unknown>)
                  .filter(([, entry]) => entry !== undefined)
                  .sort(([a], [b]) => a.localeCompare(b))
                  .map(([key, entry]) => [key, canonical(entry)]),
              )
            : value;
      if (
        JSON.stringify(canonical(restored)) !==
        JSON.stringify(canonical(normalized))
      )
        throw new Error(
          "Legacy guild round-trip verification failed; migration rolled back without deleting the old save.",
        );
    }
    await sql.query('DROP TABLE "GuildSaves"');
  }
  const existing = await sql.query<{ tablename: string }>(
    "SELECT tablename FROM pg_tables WHERE schemaname=$1",
    ["public"],
  );
  const names = new Set(existing.map((row) => row.tablename));
  const populated: string[] = [];
  for (const table of legacyTables.filter((name) => names.has(name))) {
    const [{ count }] = await sql.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM "${table}"`,
    );
    if (count > 0) populated.push(table);
  }
  // A nonempty legacy system stays intact, including its FK dependencies.
  if (populated.length) {
    console.warn(
      "HRIS tables retained because they contain data:",
      populated.join(", "),
    );
    return;
  }
  for (const table of legacyTables.filter((name) => names.has(name)))
    await sql.query(`DROP TABLE "${table}"`);
}
