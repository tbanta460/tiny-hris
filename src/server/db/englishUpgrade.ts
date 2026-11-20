import type { Sql } from "./index";
import { columns, entitySpecs, quoted } from "./guildSchema";
import { englishPayload } from "../localization/english";

/** One-time text/enum upgrade. IDs, numbers, dates, ownership and revisions stay intact. */
export async function migrateEnglishText(sql: Sql) {
  for (const spec of entitySpecs) {
    const fields = columns(spec.fields).filter(
      (column) =>
        (column.kind === "s" &&
          !column.path.endsWith("Id") &&
          column.path !== "id") ||
        (column.kind === "j" &&
          ["traits", "services", "skills"].includes(column.path)),
    );
    if (!fields.length) continue;
    let offset = 0;
    for (;;) {
      const rows = await sql.query<Record<string, unknown>>(
        `SELECT guild_id,id,${fields.map((field) => quoted(field.name)).join(",")} FROM ${spec.table} ORDER BY guild_id,id LIMIT 250 OFFSET $1`,
        [offset],
      );
      if (!rows.length) break;
      const changed = rows
        .map((row) => ({ before: row, after: englishPayload(row) }))
        .filter(
          (row) => JSON.stringify(row.before) !== JSON.stringify(row.after),
        );
      if (changed.length) {
        const assignments = fields
          .map(
            (field) =>
              `${quoted(field.name)}=${field.kind === "j" ? `patch.payload->${"'" + field.name + "'"}` : `patch.payload->>${"'" + field.name + "'"}`}`,
          )
          .join(",");
        await sql.query(
          `UPDATE ${spec.table} target SET ${assignments} FROM (SELECT value AS payload FROM jsonb_array_elements($1::jsonb)) patch WHERE target.guild_id=(patch.payload->>'guild_id')::uuid AND target.id=patch.payload->>'id'`,
          [JSON.stringify(changed.map((row) => row.after))],
        );
      }
      offset += rows.length;
      if (rows.length < 250) break;
    }
  }
}
