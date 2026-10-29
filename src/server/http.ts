import { NextRequest, NextResponse } from 'next/server';
import { getDatabase, type Database } from './db';
import { GameError, GameService } from './game/service';
import { requireSession, sessionCookie, sessionMaxAge, startSession } from './game/session';

function id(value: string) {
  const parsed = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(parsed) || parsed <= 0 || parsed > 2147483647) throw new GameError(400, 'Invalid resource ID.');
  return parsed;
}
function dayParameter(request: NextRequest) {
  const value = request.nextUrl.searchParams.get('day');
  if (value === null) return undefined;
  return id(value);
}
export async function handleApi(request: NextRequest, segments: string[], database?: Database) {
  const headers = { 'Cache-Control': 'private, no-store' };
  try {
    if (request.method !== 'GET') {
      const origin = request.headers.get('origin');
      // Browser writes must originate from this app. Non-browser API clients may omit Origin.
      const expected = process.env.APP_ORIGIN ?? request.nextUrl.origin;
      if ((origin && origin !== expected) || request.headers.get('sec-fetch-site') === 'cross-site') throw new GameError(403, 'Cross-origin writes are not allowed.');
    }
    const db = database ?? await getDatabase();
    const game = new GameService(db);
    const token = request.cookies.get(sessionCookie)?.value;
    const route = segments.join('/');
    if (route === 'game/session' && request.method === 'POST') {
      const session = await startSession(db, token);
      const response = NextResponse.json(await game.snapshot(session.playerId), { headers });
      response.cookies.set(sessionCookie, session.token, {
        httpOnly: true, sameSite: 'lax', secure: new URL(process.env.APP_ORIGIN ?? request.nextUrl.origin).protocol === 'https:', path: '/', maxAge: sessionMaxAge,
      });
      return response;
    }
    const playerId = await requireSession(db, token);
    let result: unknown;
    if (route === 'game' && request.method === 'GET') result = await game.snapshot(playerId);
    else if (segments[0] === 'players' && segments.length === 2 && request.method === 'GET') {
      if (id(segments[1]) !== playerId) throw new GameError(404, 'Player not found.');
      result = { ...await game.getPlayer(playerId), companyOfferings: [], contracts: [] };
    } else if (segments[0] === 'players' && segments.length === 4 && segments[2] === 'company-offerings' && segments[3] === 'generate' && request.method === 'POST') {
      if (id(segments[1]) !== playerId) throw new GameError(404, 'Player not found.');
      result = await game.generateCompanyOfferings(playerId);
    } else if (route === 'company-offerings' && request.method === 'GET') {
      result = (await game.listOfferings(playerId)).map(({ id, companyName, tier, industry }) => ({ id, companyName, tier, industry }));
    } else if (segments[0] === 'company-offerings' && segments.length === 2 && request.method === 'GET') {
      result = await game.offeringDetail(playerId, id(segments[1]));
    } else if (segments[0] === 'company-offerings' && segments.length === 3 && segments[2] === 'take-contract' && request.method === 'POST') {
      result = await game.takeContract(playerId, id(segments[1]));
    } else if (segments[0] === 'contracts' && segments.length === 4 && segments[2] === 'attendance' && segments[3] === 'generate-day' && request.method === 'POST') {
      result = await game.generateAttendanceDay(playerId, id(segments[1]), dayParameter(request));
    } else if (segments[0] === 'contracts' && segments.length === 3 && segments[2] === 'attendance' && request.method === 'GET') {
      result = await game.getAttendance(playerId, id(segments[1]), dayParameter(request));
    } else if (segments[0] === 'contracts' && segments.length === 4 && segments[2] === 'payroll' && segments[3] === 'preview' && request.method === 'GET') {
      result = await game.previewPayroll(playerId, id(segments[1]), dayParameter(request));
    } else if (segments[0] === 'attendance-records' && segments.length === 3 && segments[2] === 'review' && request.method === 'POST') {
      if (!request.headers.get('content-type')?.includes('application/json')) throw new GameError(415, 'Expected application/json.');
      const text = await request.text();
      if (Buffer.byteLength(text) > 16384) throw new GameError(413, 'Review payload is too large.');
      let body: unknown;
      try { body = JSON.parse(text); } catch { throw new GameError(400, 'Invalid JSON body.'); }
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new GameError(400, 'Invalid review request.');
      const payload = body as Record<string, unknown>;
      const status = payload.reviewStatus ?? payload.ReviewStatus;
      const notes = payload.notes ?? payload.Notes ?? '';
      if (typeof status !== 'string' || typeof notes !== 'string' || notes.length > 2000) throw new GameError(400, 'Invalid review request.');
      result = await game.reviewAttendance(playerId, id(segments[1]), status, notes);
    } else throw new GameError(404, 'Endpoint not found.');
    return NextResponse.json(result, { headers });
  } catch (error) {
    if (error instanceof GameError) return NextResponse.json({ error: error.message }, { status: error.status, headers });
    console.error('TinyHRIS API error:', error);
    return NextResponse.json({ error: 'The game server could not complete this action.' }, { status: 500, headers });
  }
}
