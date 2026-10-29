import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDatabase, insert } from '../src/server/db';
import { GameError, GameService, createPlayer } from '../src/server/game/service';
import { DotNetRandom, createSeed } from '../src/server/procedural/random';
import { generateAttendance, generateEmployees, generateOfferings } from '../src/server/procedural/generators';
import { calculatePayroll } from '../src/server/game/payroll';
import { AttendanceReviewStatus, AttendanceStatus, PayrollComponentType, QuestCategory, QuestStatus, type ContractQuest, type PayrollComponent } from '../src/server/game/models';
import { startSession, requireSession } from '../src/server/game/session';
import { handleApi } from '../src/server/http';
import { NextRequest } from 'next/server';

test('seeded RNG matches known System.Random(1) output', () => {
  const random = new DotNetRandom(1);
  assert.deepEqual([random.next(), random.next(), random.next()], [534011718, 237820880, 1002897798]);
  assert.equal(createSeed('hello', 1), createSeed('hello', 1));
  assert.notEqual(createSeed('hello', 1), createSeed('hello', 2));
});

test('RNG compatibility fixtures captured from System.Random across signed seed boundaries', () => {
  const fixtures: [number, number[]][] = [
    [0, [1559595546, 1755192844, 1649316166, 1198642031]],
    [42, [1434747710, 302596119, 269548474, 1122627734]],
    [12345, [143337951, 150666398, 1663795458, 1097663221]],
    [-1, [534011718, 237820880, 1002897798, 1657007234]],
    [-123456789, [1091672793, 381850644, 1335622286, 865414785]],
    [2147483647, [1559595546, 1755192844, 1649316172, 1198642031]],
    [-2147483648, [1559595546, 1755192844, 1649316172, 1198642031]],
  ];
  for (const [seed, expected] of fixtures) {
    const random = new DotNetRandom(seed);
    assert.deepEqual(Array.from({ length: 4 }, () => random.next()), expected, `Seed ${seed}`);
  }
});

test('persistent game flow, ownership, atomic duplicates, review and payroll parity', async () => {
  const db = await createDatabase(undefined, 'memory://');
  try {
    const player = await createPlayer(db);
    const other = await createPlayer(db);
    const game = new GameService(db);
    const [first, repeated] = await Promise.all([game.generateCompanyOfferings(player.id), game.generateCompanyOfferings(player.id)]);
    assert.equal(first.length, 3);
    assert.deepEqual(first, repeated);
    const fixed = new Date('2026-06-10T12:00:00Z');
    const procedural = generateOfferings({ ...player, worldSeed: 12345 }, 3, fixed);
    assert.deepEqual(procedural, generateOfferings({ ...player, worldSeed: 12345 }, 3, fixed));
    const accepted = await Promise.allSettled(first.slice(0, 2).map((offering) => game.takeContract(player.id, offering.id)));
    assert.equal(accepted.filter((result) => result.status === 'fulfilled').length, 1);
    const success = accepted.find((result) => result.status === 'fulfilled');
    assert.ok(success && success.status === 'fulfilled');
    const { contract } = success.value;
    const offering = first.find((entry) => entry.id === contract.companyOfferingId)!;
    let snapshot = await game.snapshot(player.id);
    assert.equal(snapshot.employees.length, offering.estimatedEmployeeCount);
    assert.equal(snapshot.quests.filter((quest) => quest.questType === 0).length, 2);
    assert.deepEqual(generateEmployees(contract, offering, fixed), generateEmployees(contract, offering, fixed));
    await assert.rejects(game.takeContract(player.id, offering.id), /already accepted/);
    await assert.rejects(game.offeringDetail(other.id, offering.id), /not found/);
    await assert.rejects(game.getAttendance(other.id, contract.id), /not found/);
    await assert.rejects(game.generateAttendanceDay(player.id, contract.id, 0), /outside/);
    await assert.rejects(game.generateAttendanceDay(player.id, contract.id, contract.durationDays + 1), /outside/);
    await assert.rejects(game.previewPayroll(player.id, contract.id, 1), /Attendance must be generated/);
    const generated = await Promise.allSettled([game.generateAttendanceDay(player.id, contract.id, 1), game.generateAttendanceDay(player.id, contract.id, 1)]);
    assert.equal(generated.filter((result) => result.status === 'fulfilled').length, 1);
    const records = await game.getAttendance(player.id, contract.id, 1);
    assert.equal(records.length, snapshot.employees.length);
    assert.deepEqual(generateAttendance(contract, snapshot.employees, 1, fixed), generateAttendance(contract, snapshot.employees, 1, fixed));
    const quest = await insert<ContractQuest>(db, 'ContractQuests', {
      clientContractId: contract.id, questId: 'test-review-quest', questCategory: QuestCategory.Attendance,
      questType: 0, questStatus: QuestStatus.InProgress, ruleCode: 11, evaluationTrigger: 4,
      title: 'Review attendance', description: '', targetValue: 1, currentValue: 0,
      rulePayloadJson: '{}', progressPayloadJson: '{}', cashReward: 100, isRequired: true,
      completedAt: null, failedAt: null, skippedAt: null,
    });
    await assert.rejects(game.reviewAttendance(other.id, records[0].id, 'Approved', ''), /not found/);
    await assert.rejects(game.reviewAttendance(player.id, records[0].id, 'NotReviewed', ''), /cannot be/);
    await assert.rejects(game.reviewAttendance(player.id, records[0].id, '999', ''), /Invalid/);
    const reviews = await Promise.allSettled([game.reviewAttendance(player.id, records[0].id, 'approved', 'Reviewed'), game.reviewAttendance(player.id, records[0].id, 'Rejected', 'Duplicate')]);
    assert.equal(reviews.filter((result) => result.status === 'fulfilled').length, 1);
    snapshot = await new GameService(db).snapshot(player.id);
    const completed = snapshot.quests.find((entry) => entry.id === quest.id)!;
    assert.equal(completed.currentValue, 1);
    assert.equal(completed.questStatus, QuestStatus.Completed);
    assert.ok(completed.completedAt);
    assert.equal(snapshot.attendance.find((entry) => entry.id === records[0].id)?.reviewStatus, AttendanceReviewStatus.Approved);
    await game.reviewAttendance(player.id, records[1].id, 'NeedsCorrection', 'Check time');
    assert.equal((await game.snapshot(player.id)).quests.find((entry) => entry.id === quest.id)?.currentValue, 1);
    const preview = await game.previewPayroll(player.id, contract.id, 1);
    assert.equal(preview.length, snapshot.employees.length);
    for (const row of preview) assert.equal(row.netPay, row.grossPay - row.totalDeduction);
    assert.equal((await db.query<{ count: number }>('SELECT count(*)::int AS count FROM "EmployeePayrolls"'))[0].count, 0);
    const sample = snapshot.employees[0];
    const component = (id: number, type: number, amount: number): PayrollComponent => ({
      id, clientContractId: contract.id, componentId: `test-${id}`, payrollName: 'Test', payrollType: type, amount, isRequired: true, isActive: true,
    });
    const components = [component(1, PayrollComponentType.Additional, 100), component(2, PayrollComponentType.Deduction, 50), component(3, PayrollComponentType.Seasonal, 25)];
    const record = { ...records[0], contractEmployeeId: sample.id, status: AttendanceStatus.Late, lateMinutes: 18 };
    const [late] = calculatePayroll(contract, [sample], components, [record], 1);
    assert.equal(late.netPay, sample.basePay + 100 + 25 - 50);
    const [present] = calculatePayroll(contract, [sample], components, [{ ...record, status: AttendanceStatus.Present }], 1);
    assert.equal(present.totalDeduction, 0);
    assert.equal((await game.getPlayer(player.id)).officeCash, 5000);
  } finally { await db.close(); }
});

test('HTTP sessions, request validation and isolation between browsers', async () => {
  const db = await createDatabase(undefined, 'memory://');
  const request = (path: string, method = 'GET', cookie?: string, body?: unknown, origin = 'http://localhost:3000') => new NextRequest(`http://localhost:3000/api/${path}`, {
    method, headers: { ...(cookie ? { cookie } : {}), ...(method !== 'GET' ? { origin, 'Content-Type': 'application/json' } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  try {
    const call = (path: string, method = 'GET', cookie?: string, body?: unknown) => handleApi(request(path, method, cookie, body), path.split('/'), db);
    assert.equal((await call('game')).status, 401);
    const started = await call('game/session', 'POST');
    assert.equal(started.status, 200);
    const cookie = started.headers.get('set-cookie')!.split(';')[0];
    assert.match(started.headers.get('set-cookie')!, /HttpOnly/);
    const state = await started.json();
    assert.equal((await call(`players/${state.player.id}`, 'GET', cookie)).status, 200);
    assert.equal((await call(`players/${state.player.id + 1}`, 'GET', cookie)).status, 404);
    const repeated = await call('game/session', 'POST', cookie);
    assert.equal((await repeated.json()).player.id, state.player.id);
    const generated = await call(`players/${state.player.id}/company-offerings/generate`, 'POST', cookie);
    assert.equal(generated.status, 200);
    const [offering] = await generated.json();
    assert.equal((await call(`company-offerings/${offering.id}/take-contract`, 'POST', cookie)).status, 200);
    const updated = await (await call('game', 'GET', cookie)).json();
    assert.equal((await call(`contracts/${updated.contract.id}/attendance/generate-day?day=0`, 'POST', cookie)).status, 404);
    const invalidDay = await handleApi(request(`contracts/${updated.contract.id}/attendance/generate-day?day=0`, 'POST', cookie), ['contracts', String(updated.contract.id), 'attendance', 'generate-day'], db);
    assert.equal(invalidDay.status, 400);
    const second = await startSession(db);
    assert.notEqual(second.playerId, state.player.id);
    await assert.rejects(requireSession(db, 'invalid'), (error: unknown) => error instanceof GameError && error.status === 401);
    const foreignOrigin = await handleApi(request('game/session', 'POST', undefined, undefined, 'https://evil.example'), ['game', 'session'], db);
    assert.equal(foreignOrigin.status, 403);
    const snapshot = await new GameService(db).snapshot(second.playerId);
    assert.equal(snapshot.contract, null);
    assert.equal(snapshot.offerings.length, 0);
  } finally { await db.close(); }
});
