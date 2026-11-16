import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "@/server/db";
import { hashToken, sessionMaxAge } from "@/server/game/session";
import { parseGuildMutation } from "@/server/guild/commands";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "@/server/guild/save";

export const runtime = "nodejs";
import { guildDebugEnabled } from "@/server/guild/debug";

const cookie = "silverbranch-session";
const headers = { "Cache-Control": "private, no-store" };

function tokenHash(request: NextRequest) {
  const token = request.cookies.get(cookie)?.value;
  return token && /^[a-f0-9]{64}$/.test(token) ? hashToken(token) : null;
}

export async function GET(request: NextRequest) {
  const db = await getDatabase();
  const hash = tokenHash(request);
  const existing = hash ? await getGuildSave(db, hash) : null;
  if (existing)
    return NextResponse.json(
      { ...existing, adminEnabled: guildDebugEnabled() },
      { headers },
    );

  const token = randomBytes(32).toString("hex");
  const save = await createGuildSave(db, hashToken(token));
  const response = NextResponse.json(
    { ...save, adminEnabled: guildDebugEnabled() },
    { headers },
  );
  response.cookies.set(cookie, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessionMaxAge,
  });
  return response;
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (
    request.headers.get("sec-fetch-site") === "cross-site" ||
    (origin &&
      origin !== request.nextUrl.origin &&
      origin !== `https://${host}` &&
      origin !== `http://${host}`)
  ) {
    return NextResponse.json(
      { error: "Asal permintaan tidak cocok." },
      { status: 403, headers },
    );
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return NextResponse.json(
      { error: "Format permintaan harus JSON." },
      { status: 415, headers },
    );
  }
  const hash = tokenHash(request);
  if (!hash)
    return NextResponse.json(
      { error: "Muat simpanan guild terlebih dahulu." },
      { status: 401, headers },
    );
  const parsed = parseGuildMutation(await request.json().catch(() => null));
  if (!parsed)
    return NextResponse.json(
      { error: "Tindakan guild tidak valid." },
      { status: 400, headers },
    );

  const { revision, command } = parsed;
  const result = await updateGuildSave(
    await getDatabase(),
    hash,
    revision,
    command,
    { allowDebug: guildDebugEnabled() },
  );
  if (!result)
    return NextResponse.json(
      { error: "Simpanan guild tidak ditemukan." },
      { status: 401, headers },
    );
  return NextResponse.json(
    { ...result, adminEnabled: guildDebugEnabled() },
    {
      status: "conflict" in result ? 409 : result.ok ? 200 : 422,
      headers,
    },
  );
}
