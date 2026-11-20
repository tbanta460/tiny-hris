import {
  randomBytes,
  randomUUID,
  createHash,
  scrypt as deriveKey,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import type { Sql, Database } from "./db";
import { createGuildStart } from "./guild/seed";
import { normalizeWorld } from "./guild/world";
import { seedFromString } from "@/Data/monsterAttack";
import { insertRelationalGuild } from "./guild/relational";

const scrypt = promisify(deriveKey);
export const sessionCookie = "guild-session";
export const sessionMaxAge = 30 * 86400;
export const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");
export type Account = {
  id: string;
  username: string;
  role: "player" | "admin";
};
export class AuthError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt$${salt}$${key.toString("hex")}`;
}
export async function verifyPassword(password: string, encoded: string) {
  const [algorithm, salt, hex] = encoded.split("$");
  if (algorithm !== "scrypt" || !salt || !hex || !/^[a-f0-9]{128}$/.test(hex))
    return false;
  const actual = (await scrypt(password, salt, 64)) as Buffer;
  return timingSafeEqual(actual, Buffer.from(hex, "hex"));
}
export async function ensureAdmin(sql: Sql) {
  const username = process.env.GUILD_ADMIN_USERNAME?.trim().toLowerCase();
  const password = process.env.GUILD_ADMIN_PASSWORD;
  if (!username || !password) return;
  const [existing] = await sql.query<{ id: string }>(
    "SELECT id FROM accounts WHERE username=$1",
    [username],
  );
  if (!existing)
    await sql.query(
      "INSERT INTO accounts(id,username,password_hash,role) VALUES($1,$2,$3,$4) ON CONFLICT(username) DO NOTHING",
      [randomUUID(), username, await hashPassword(password), "admin"],
    );
}
export async function findAccount(
  sql: Sql,
  token: string | undefined,
): Promise<Account | undefined> {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return undefined;
  const [account] = await sql.query<Account>(
    "SELECT a.id,a.username,a.role FROM accounts a JOIN account_sessions s ON s.account_id=a.id WHERE s.token_hash=$1 AND s.expires_at>now()",
    [hashToken(token)],
  );
  return account;
}
export async function requireAccount(sql: Sql, token: string | undefined) {
  const account = await findAccount(sql, token);
  if (!account) throw new AuthError(401, "Please sign in first.");
  return account;
}
export async function ensureOwnedGuild(
  sql: Sql,
  accountId: string,
  legacyToken?: string,
) {
  // One account can initialize a guild from several tabs without duplication.
  await sql.query("SELECT id FROM accounts WHERE id=$1 FOR UPDATE", [
    accountId,
  ]);
  const [existing] = await sql.query<{ id: string }>(
    "SELECT id FROM guilds WHERE owner_id=$1",
    [accountId],
  );
  if (existing) return existing.id;
  if (legacyToken && /^[a-f0-9]{64}$/.test(legacyToken)) {
    const [claimed] = await sql.query<{ id: string }>(
      "UPDATE guilds SET owner_id=$1,legacy_token_hash=NULL WHERE legacy_token_hash=$2 AND owner_id IS NULL RETURNING id",
      [accountId, hashToken(legacyToken)],
    );
    if (claimed) return claimed.id;
  }
  const seed = seedFromString(accountId);
  const state = normalizeWorld(createGuildStart(seed), seed);
  return insertRelationalGuild(sql, state, undefined, accountId);
}
export function credentials(input: unknown) {
  if (!input || typeof input !== "object")
    throw new AuthError(400, "Username and password are required.");
  const { username, password } = input as Record<string, unknown>;
  if (
    typeof username !== "string" ||
    !/^[a-zA-Z0-9_]{3,32}$/.test(username.trim()) ||
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 128
  )
    throw new AuthError(
      400,
      "Username must be 3–32 letters, numbers, or underscores. Password must contain at least 8 characters.",
    );
  return { username: username.trim().toLowerCase(), password };
}
async function limitAuth(db: Database, username: string, operation: string) {
  const bucket = hashToken(`${operation}:${username}`);
  const [row] = await db.query<{ attempts: number }>(
    `INSERT INTO auth_attempts(bucket,attempts,expires_at) VALUES($1,1,now()+interval '15 minutes') ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN auth_attempts.expires_at<now() THEN 1 ELSE auth_attempts.attempts+1 END,expires_at=CASE WHEN auth_attempts.expires_at<now() THEN now()+interval '15 minutes' ELSE auth_attempts.expires_at END RETURNING attempts`,
    [bucket],
  );
  if (row.attempts > 10)
    throw new AuthError(429, "Too many attempts. Try again in 15 minutes.");
}
export async function authenticate(
  db: Database,
  operation: "login" | "register",
  input: unknown,
  legacyToken?: string,
) {
  const { username, password } = credentials(input);
  await ensureAdmin(db);
  await limitAuth(db, username, operation);
  let account: Account;
  if (operation === "register") {
    if (
      username === "admin" ||
      username === process.env.GUILD_ADMIN_USERNAME?.toLowerCase()
    )
      throw new AuthError(409, "Username already taken.");
    const passwordHash = await hashPassword(password);
    try {
      account = await db.transaction(async (sql) => {
        const [created] = await sql.query<Account>(
          "INSERT INTO accounts(id,username,password_hash) VALUES($1,$2,$3) RETURNING id,username,role",
          [randomUUID(), username, passwordHash],
        );
        await ensureOwnedGuild(sql, created.id, legacyToken);
        return created;
      });
    } catch (error) {
      if ((error as { code?: string }).code === "23505")
        throw new AuthError(409, "Username already taken.");
      throw error;
    }
  } else {
    const [stored] = await db.query<Account & { password_hash: string }>(
      "SELECT id,username,role,password_hash FROM accounts WHERE username=$1",
      [username],
    );
    const valid = stored
      ? await verifyPassword(password, stored.password_hash)
      : (await scrypt(password, "missing-account-salt", 64), false);
    if (!stored || !valid)
      throw new AuthError(401, "Incorrect username or password.");
    account = { id: stored.id, username: stored.username, role: stored.role };
    await db.transaction((sql) =>
      ensureOwnedGuild(sql, account.id, legacyToken),
    );
  }
  const token = randomBytes(32).toString("hex");
  await db.query(
    "INSERT INTO account_sessions(token_hash,account_id,expires_at) VALUES($1,$2,$3)",
    [
      hashToken(token),
      account.id,
      new Date(Date.now() + sessionMaxAge * 1000).toISOString(),
    ],
  );
  await db.query("DELETE FROM auth_attempts WHERE bucket=$1", [
    hashToken(`${operation}:${username}`),
  ]);
  // Bound expired session and rate-limit bookkeeping without touching progress.
  await db.query("DELETE FROM account_sessions WHERE expires_at<now()");
  await db.query("DELETE FROM auth_attempts WHERE expires_at<now()");
  return { account, token };
}
