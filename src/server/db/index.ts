import { migrateQuestBalance } from "./questBalanceUpgrade";
import { Pool, type QueryResultRow } from "pg";
import { PGlite } from "@electric-sql/pglite";
import path from "node:path";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { migrations } from "./migrations";
import { postgresPoolConfig } from "./config";
import { migrateLegacyGuilds } from "./upgrade";
import { seedCatalog } from "./catalog";
import { migrateLocalBoard } from "./localBoardUpgrade";
import { migrateEnglishText } from "./englishUpgrade";

export interface Sql {
  query<T extends object>(text: string, values?: unknown[]): Promise<T[]>;
}
export interface Database extends Sql {
  transaction<T>(work: (sql: Sql) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}
// Normalize both drivers to the same JSON-facing model (pg returns Date objects).
function rows<T>(value: unknown): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
export async function createDatabase(
  url?: string,
  directory?: string,
): Promise<Database> {
  let db: Database;
  if (url) {
    const pool = new Pool(postgresPoolConfig(url, process.env.DATABASE_SSL_CA));
    db = {
      query: async <T extends object>(text: string, values: unknown[] = []) =>
        rows<T[]>((await pool.query<T & QueryResultRow>(text, values)).rows),
      transaction: async (work) => {
        const client = await pool.connect();
        try {
          await client.query("BEGIN");
          const result = await work({
            query: async <T extends object>(
              text: string,
              values: unknown[] = [],
            ) =>
              rows<T[]>(
                (await client.query<T & QueryResultRow>(text, values)).rows,
              ),
          });
          await client.query("COMMIT");
          return result;
        } catch (error) {
          await client.query("ROLLBACK");
          throw error;
        } finally {
          client.release();
        }
      },
      close: () => pool.end(),
    };
  } else {
    const location = directory ?? path.join(process.cwd(), ".data", "postgres");
    if (location !== "memory://") {
      const target = location.startsWith("file://")
        ? fileURLToPath(location)
        : path.resolve(/* turbopackIgnore: true */ location);
      await mkdir(/* turbopackIgnore: true */ path.dirname(target), {
        recursive: true,
      });
    }
    const local = await PGlite.create(location);
    db = {
      query: async <T extends object>(text: string, values: unknown[] = []) =>
        rows<T[]>((await local.query<T>(text, values)).rows),
      transaction: (work) =>
        local.transaction((tx) =>
          work({
            query: async <T extends object>(
              text: string,
              values: unknown[] = [],
            ) => rows<T[]>((await tx.query<T>(text, values)).rows),
          }),
        ),
      close: () => local.close(),
    };
  }
  try {
    await db.transaction(async (sql) => {
      // Serialize migration runners across PostgreSQL processes as well as local connections.
      await sql.query("SELECT pg_advisory_xact_lock(714230)");
      await sql.query(
        'CREATE TABLE IF NOT EXISTS "SchemaMigrations" ("version" INTEGER PRIMARY KEY)',
      );
      const applied = await sql.query<{ version: number }>(
        'SELECT "version" FROM "SchemaMigrations"',
      );
      for (const migration of migrations) {
        if (!applied.some((item) => item.version === migration.version)) {
          // A migration contains multiple statements and no user input. Both drivers support simple queries.
          for (const statement of migration.sql
            .split(";")
            .map((part) => part.trim())
            .filter(Boolean)) {
            await sql.query(statement);
          }
          if (migration.version === 11) await migrateQuestBalance(sql);
          if (migration.version === 10) await migrateLocalBoard(sql);
          if (migration.version === 4) {
            await seedCatalog(sql);
            await migrateLegacyGuilds(sql);
          }
          if (migration.version === 5) await seedCatalog(sql);
          if (migration.version === 13) await seedCatalog(sql, true);
          if (migration.version === 8 || migration.version === 9)
            await seedCatalog(sql, true);
          if (migration.version === 7) {
            await seedCatalog(sql, true);
            for (const [column, target] of [
              ["memberId", "guild_members"],
              ["institutionId", "guild_institutions"],
            ]) {
              const name = `guild_skill_studies_${column}_fk`.toLowerCase();
              const existing = await sql.query(
                "SELECT 1 FROM pg_constraint WHERE conname=$1 AND conrelid='guild_skill_studies'::regclass",
                [name],
              );
              if (!existing.length)
                await sql.query(
                  `ALTER TABLE guild_skill_studies ADD CONSTRAINT ${name} FOREIGN KEY(guild_id,"${column}") REFERENCES ${target}(guild_id,id) DEFERRABLE INITIALLY DEFERRED`,
                );
            }
          }
          if (migration.version === 6) {
            await seedCatalog(sql, true);
            await migrateEnglishText(sql);
          }
          await sql.query('INSERT INTO "SchemaMigrations" VALUES ($1)', [
            migration.version,
          ]);
        }
      }
    });
  } catch (error) {
    // A failed migration must not leave pool connections or a local file lock open.
    await db.close().catch(() => undefined);
    throw error;
  }
  return db;
}
const cache = globalThis as typeof globalThis & {
  guildDatabase?: Promise<Database>;
  guildDatabaseVersion?: number;
};
export function getDatabase() {
  const version = migrations.at(-1)!.version;
  const previous =
    cache.guildDatabaseVersion !== version ? cache.guildDatabase : undefined;
  if (!cache.guildDatabase || previous) {
    if (
      process.env.NODE_ENV === "production" &&
      !process.env.DATABASE_URL &&
      process.env.ALLOW_LOCAL_DATABASE !== "true"
    ) {
      throw new Error("Set DATABASE_URL to PostgreSQL for production.");
    }
    cache.guildDatabaseVersion = version;
    const opening = (async () => {
      if (previous) await (await previous.catch(() => undefined))?.close();
      return createDatabase(
        process.env.DATABASE_URL,
        process.env.PGLITE_DATA_DIR,
      );
    })();
    cache.guildDatabase = opening;
    opening.catch(() => {
      if (cache.guildDatabase === opening) cache.guildDatabase = undefined;
    });
  }
  return cache.guildDatabase;
}
