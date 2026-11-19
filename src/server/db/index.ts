import { Pool, type QueryResultRow } from 'pg';
import { PGlite } from '@electric-sql/pglite';
import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { migrations } from './migrations';
import { postgresPoolConfig } from './config';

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
export async function createDatabase(url?: string, directory?: string): Promise<Database> {
  let db: Database;
  if (url) {
    const pool = new Pool(postgresPoolConfig(url, process.env.DATABASE_SSL_CA));
    db = {
      query: async <T extends object>(text: string, values: unknown[] = []) =>
        rows<T[]>((await pool.query<T & QueryResultRow>(text, values)).rows),
      transaction: async (work) => {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          const result = await work({ query: async <T extends object>(text: string, values: unknown[] = []) =>
            rows<T[]>((await client.query<T & QueryResultRow>(text, values)).rows) });
          await client.query('COMMIT');
          return result;
        } catch (error) {
          await client.query('ROLLBACK');
          throw error;
        } finally { client.release(); }
      },
      close: () => pool.end(),
    };
  } else {
    const location = directory ?? path.join(process.cwd(), '.data', 'postgres');
    if (location !== 'memory://') {
      const target = location.startsWith('file://') ? fileURLToPath(location) : path.resolve(/* turbopackIgnore: true */ location);
      await mkdir(/* turbopackIgnore: true */ path.dirname(target), { recursive: true });
    }
    const local = await PGlite.create(location);
    db = {
      query: async <T extends object>(text: string, values: unknown[] = []) =>
        rows<T[]>((await local.query<T>(text, values)).rows),
      transaction: (work) => local.transaction((tx) => work({
        query: async <T extends object>(text: string, values: unknown[] = []) =>
          rows<T[]>((await tx.query<T>(text, values)).rows),
      })),
      close: () => local.close(),
    };
  }
  try {
    await db.transaction(async (sql) => {
    // Serialize migration runners across PostgreSQL processes as well as local connections.
    await sql.query('SELECT pg_advisory_xact_lock(714230)');
    await sql.query('CREATE TABLE IF NOT EXISTS "SchemaMigrations" ("version" INTEGER PRIMARY KEY)');
    const applied = await sql.query<{ version: number }>('SELECT "version" FROM "SchemaMigrations"');
    for (const migration of migrations) {
      if (!applied.some((item) => item.version === migration.version)) {
        // A migration contains multiple statements and no user input. Both drivers support simple queries.
        for (const statement of migration.sql.split(';').map((part) => part.trim()).filter(Boolean)) {
          await sql.query(statement);
        }
        await sql.query('INSERT INTO "SchemaMigrations" VALUES ($1)', [migration.version]);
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
const cache = globalThis as typeof globalThis & { tinyHrisDatabase?: Promise<Database> };
export function getDatabase() {
  if (!cache.tinyHrisDatabase) {
    if (process.env.NODE_ENV === 'production' && !process.env.DATABASE_URL && process.env.ALLOW_LOCAL_DATABASE !== 'true') {
      throw new Error('Set DATABASE_URL to PostgreSQL for production.');
    }
    cache.tinyHrisDatabase = createDatabase(process.env.DATABASE_URL, process.env.PGLITE_DATA_DIR);
    cache.tinyHrisDatabase.catch(() => { cache.tinyHrisDatabase = undefined; });
  }
  return cache.tinyHrisDatabase;
}
export type Table = 'Players' | 'CompanyOfferings' | 'ClientContracts' | 'ClientCompanies' |
  'ContractEmployees' | 'ContractQuests' | 'AttendanceRecords' | 'PayrollComponents' |
  'EmployeePayrolls' | 'EmployeePayrollComponents';
export async function insert<T extends { id: number }>(sql: Sql, table: Table, entity: Omit<T, 'id'>): Promise<T> {
  // Table and columns come only from internal model constructors, never from HTTP payloads.
  const entries = Object.entries(entity);
  const fields = entries.map(([key]) => `"${key}"`).join(', ');
  const placeholders = entries.map((_, index) => `$${index + 1}`).join(', ');
  const result = await sql.query<T>(`INSERT INTO "${table}" (${fields}) VALUES (${placeholders}) RETURNING *`, entries.map(([, value]) => value));
  return result[0];
}
