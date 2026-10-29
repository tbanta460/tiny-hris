import { createHash, randomBytes } from 'node:crypto';
import type { Database } from '../db';
import { createPlayer, GameError } from './service';

export const sessionCookie = 'tinyhris-session';
export const sessionMaxAge = 365 * 86400;
export function hashToken(token: string) { return createHash('sha256').update(token).digest('hex'); }
export async function findSession(db: Database, token?: string) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const [session] = await db.query<{ playerId: number }>('SELECT "playerId" FROM "PlayerSessions" WHERE "tokenHash" = $1 AND "expiresAt" > now()', [hashToken(token)]);
  return session?.playerId ?? null;
}
export async function requireSession(db: Database, token?: string) {
  const playerId = await findSession(db, token);
  if (playerId === null) throw new GameError(401, 'Start a game session first.');
  return playerId;
}
export async function startSession(db: Database, existingToken?: string) {
  const existing = await findSession(db, existingToken);
  if (existing !== null) return { playerId: existing, token: existingToken! };
  const token = randomBytes(32).toString('hex');
  const playerId = await db.transaction(async (sql) => {
    const player = await createPlayer(sql);
    await sql.query('INSERT INTO "PlayerSessions" ("tokenHash", "playerId", "expiresAt") VALUES ($1, $2, $3)',
      [hashToken(token), player.id, new Date(Date.now() + sessionMaxAge * 1000).toISOString()]);
    return player.id;
  });
  return { playerId, token };
}
