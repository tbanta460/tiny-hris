import { englishPayload } from "./localization/english";
import { NextRequest, NextResponse } from "next/server";
import { getDatabase, type Database } from "./db";
import {
  authenticate,
  findAccount,
  requireAccount,
  AuthError,
  sessionCookie,
  sessionMaxAge,
  hashToken,
} from "./auth";
import { guildDebugEnabled } from "./guild/debug";
import { guildResource, isGuildResource } from "./guild/resources";
import { updateGuildSave } from "./guild/save";
import { parseGuildMutation } from "./guild/commands";
import { commandEndpoint } from "@/Types/apiRoutes";
import type { GuildResource } from "@/Types/api";

import { memberSkills } from "@/Data/memberSkills";
import { readMonsters } from "./catalogApi";

function json(value: unknown, init?: ResponseInit) {
  return NextResponse.json(englishPayload(value), init);
}

const headers = { "Cache-Control": "private, no-store" };
const allResources: GuildResource[] = [
  "summary",
  "members",
  "requests",
  "expeditions",
  "world",
  "institutions",
  "equipment",
  "recruitment",
  "dungeon",
  "stories",
  "reports",
];
async function body(request: NextRequest) {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    throw new AuthError(415, "Request content must be JSON.");
  if (Number(request.headers.get("content-length") ?? 0) > 16384)
    throw new AuthError(413, "Request too large.");
  const text = await request.text();
  if (Buffer.byteLength(text) > 16384)
    throw new AuthError(413, "Request too large.");
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new AuthError(400, "Invalid JSON.");
  }
}
function sameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const expected =
    process.env.APP_ORIGIN ??
    `${request.nextUrl.protocol}//${request.headers.get("host") ?? request.nextUrl.host}`;
  if (
    request.headers.get("sec-fetch-site") === "cross-site" ||
    (origin && origin !== expected)
  )
    throw new AuthError(403, "Request origin does not match.");
}
export async function handleGuildApi(
  request: NextRequest,
  segments: string[],
  database?: Database,
) {
  try {
    if (request.method !== "GET") sameOrigin(request);
    const db = database ?? (await getDatabase());
    const route = segments.join("/");
    const token = request.cookies.get(sessionCookie)?.value;
    if (route === "auth/me" && request.method === "GET") {
      const account = await findAccount(db, token);
      if (!account) throw new AuthError(401, "Please sign in first.");
      return json({ account }, { headers });
    }
    if (
      ["auth/login", "auth/register"].includes(route) &&
      request.method === "POST"
    ) {
      const result = await authenticate(
        db,
        route.endsWith("register") ? "register" : "login",
        await body(request),
        request.cookies.get("silverbranch-session")?.value,
      );
      const response = json(
        { account: result.account },
        { headers, status: route.endsWith("register") ? 201 : 200 },
      );
      response.cookies.set(sessionCookie, result.token, {
        httpOnly: true,
        sameSite: "lax",
        secure:
          new URL(process.env.APP_ORIGIN ?? request.nextUrl.origin).protocol ===
          "https:",
        path: "/",
        maxAge: sessionMaxAge,
      });
      response.cookies.delete("silverbranch-session");
      return response;
    }
    if (route === "auth/logout" && request.method === "POST") {
      if (token)
        await db.query("DELETE FROM account_sessions WHERE token_hash=$1", [
          hashToken(token),
        ]);
      const response = json({ ok: true }, { headers });
      response.cookies.delete(sessionCookie);
      return response;
    }
    const account = await requireAccount(db, token);
    const [guild] = await db.query<{ id: string }>(
      "SELECT id FROM guilds WHERE owner_id=$1",
      [account.id],
    );
    if (!guild)
      throw new AuthError(404, "Guild unavailable. Please sign in again.");
    const admin = account.role === "admin" && guildDebugEnabled();
    if (request.method === "GET" && route === "guild/day-preview") {
      const [{ day, phase }] = await db.query<{
        day: number;
        phase: string | null;
      }>('SELECT day,"government_phase" AS phase FROM guilds WHERE id=$1', [
        guild.id,
      ]);
      const due = await db.query(
        'SELECT id,name,status FROM guild_members WHERE guild_id=$1 AND "memberGroup"=\'member\' AND "availableDay"=$2',
        [guild.id, day + 1],
      );
      const [preview] = await db.query<{
        living: number;
        returningExpeditions: number;
        returningDungeon: number;
        untreated: boolean;
      }>(
        `SELECT (SELECT count(*)::int FROM guild_members WHERE guild_id=$1 AND "memberGroup"='member' AND status!='dead') AS living,(SELECT count(*)::int FROM guild_expeditions WHERE guild_id=$1 AND status='active' AND "returnDay"=$2) AS "returningExpeditions",(SELECT count(*)::int FROM guild_dungeon_runs WHERE guild_id=$1 AND phase='returning' AND "returnDay"=$2) AS "returningDungeon",EXISTS(SELECT 1 FROM guild_members WHERE guild_id=$1 AND "memberGroup"='member' AND injury IS NOT NULL AND status!='treatment') AS untreated`,
        [guild.id, day + 1],
      );
      const frozen = ["takeover", "stabilizing", "secured", "closed"].includes(
        phase ?? "",
      );
      return json(
        {
          ...preview,
          returningExpeditions: frozen ? 0 : preview.returningExpeditions,
          returningDungeon: frozen ? 0 : preview.returningDungeon,
          due: ["takeover", "stabilizing", "secured", "closed"].includes(
            phase ?? "",
          )
            ? []
            : due,
          upkeep: ["takeover", "stabilizing", "secured", "closed"].includes(
            phase ?? "",
          )
            ? 0
            : preview.living * 18,
        },
        { headers },
      );
    }
    if (
      request.method === "GET" &&
      segments[0] === "monsters" &&
      segments.length <= 2
    ) {
      return json({ data: await readMonsters(db, segments[1]) }, { headers });
    }
    if (request.method === "GET" && route === "skills")
      return json({ data: memberSkills }, { headers });
    if (request.method === "GET") {
      const parameters = new URLSearchParams(request.nextUrl.searchParams);
      let resource = segments[0];
      if (route === "guild/summary") resource = "summary";
      else if (resource === "members" && segments.length === 2)
        parameters.set("id", segments[1]);
      else if (resource === "requests" && segments.length === 2)
        parameters.set("id", segments[1]);
      else if (resource === "world" && segments.length === 2)
        parameters.set("locationId", segments[1]);
      else if (segments.length !== 1)
        throw new AuthError(404, "Endpoint not found.");
      if (!isGuildResource(resource))
        throw new AuthError(404, "Endpoint not found.");
      const result = await guildResource(
        db,
        guild.id,
        resource,
        parameters,
        admin && parameters.get("admin") === "true",
      );
      if (
        parameters.get("id") &&
        resource === "members" &&
        !result.data.members?.length
      )
        throw new AuthError(404, "Member not found.");
      return json({ ...result, adminEnabled: admin }, { headers });
    }
    if (request.method !== "POST")
      throw new AuthError(405, "Method not allowed.");
    const parsed = parseGuildMutation(await body(request));
    if (
      !parsed ||
      commandEndpoint(parsed.command) !==
        segments.map(encodeURIComponent).join("/")
    )
      throw new AuthError(400, "Action does not match this endpoint.");
    const result = await updateGuildSave(
      db,
      guild.id,
      parsed.revision,
      parsed.command,
      { allowDebug: admin },
    );
    if (!result) throw new AuthError(404, "Guild not found.");
    const conflict = "conflict" in result;
    // A game command can affect related domains. Invalidate active queries only;
    // unopened pages are fetched later. Never return the whole simulation state.
    const dependencies: Record<GuildResource, string[]> = {
      summary: [],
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
      stories: ["stories"],
      reports: ["reports"],
    };
    const changed: GuildResource[] = conflict
      ? allResources
      : result.ok
        ? allResources.filter(
            (resource) =>
              resource === "summary" ||
              dependencies[resource].some((field) =>
                (result.changedFields ?? []).includes(field),
              ),
          )
        : [];
    return json(
      {
        ok: result.ok,
        revision: result.revision,
        changed,
        notice: result.notice,
        ...(conflict ? { conflict: true } : {}),
        ...(!result.ok
          ? { error: result.notice?.text ?? "Action failed." }
          : {}),
      },
      { headers, status: conflict ? 409 : result.ok ? 200 : 422 },
    );
  } catch (error) {
    if (error instanceof AuthError)
      return json({ error: error.message }, { headers, status: error.status });
    console.error(
      "Guild API failed:",
      (error as { code?: string }).code ?? "unexpected error",
    );
    return json(
      { error: "The server could not complete this request." },
      { headers, status: 500 },
    );
  }
}
