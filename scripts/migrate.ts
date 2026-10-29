import { loadEnvConfig } from '@next/env';
import { getDatabase } from '../src/server/db';

async function main() {
  loadEnvConfig(process.cwd());
  const db = await getDatabase();
  console.log('TinyHRIS database migrations are up to date.');
  await db.close();
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
