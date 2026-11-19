import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createDatabase } from '../src/server/db';
import { createGuildSave, getGuildSave, updateGuildSave } from '../src/server/guild/save';
import { createPlayer, GameService } from '../src/server/game/service';

// Scalar field inventory captured from the ten original C# models, including enum fields.
const entities: Record<string, string[]> = {
  Players: ['id','email','firstName','lastName','username','phoneNumber','agencyName','worldSeed','officeCash','energy','maxEnergy','mood','reputation','currentDay','currentMonth','currentYear','createdAt'],
  CompanyOfferings: ['id','playerId','companyId','offeringId','contractTitle','contractDescription','estimatedEmployeeCount','estimatedReward','durationDays','difficulty','generationSeed','companyName','industry','tier','offerDay','offerMonth','offerYear','isAccepted','isExpired','createdAt'],
  ClientContracts: ['id','contractId','playerId','durationDays','contractCashReward','heldCash','companyOfferingId','clientSatisfaction','endedAt','endAt','startAt','contractStatus'],
  ClientCompanies: ['id','companyId','companyName','industry','tier','clientContractId'],
  ContractEmployees: ['id','employeeId','fullName','phoneNumber','email','dateOfBirth','address','city','country','idCardNumber','basePay','clientContractId','mood','skillScore','discipline','energy','loyalty','trust','resentment','workLoad','attendanceRisk','joinDate','createdAt','maritalStatus','gender','skill','employeeStatus'],
  ContractQuests: ['id','questId','clientContractId','title','description','targetValue','currentValue','rulePayloadJson','progressPayloadJson','cashReward','isRequired','completedAt','failedAt','skippedAt','questCategory','questType','questStatus','ruleCode','evaluationTrigger'],
  AttendanceRecords: ['id','clientContractId','contractEmployeeId','contractDay','attendanceDate','scheduledStartTime','scheduledEndTime','clockInTime','clockOutTime','lateMinutes','earlyLeaveMinutes','notes','createdAt','status','reviewStatus'],
  PayrollComponents: ['id','clientContractId','componentId','payrollName','amount','isRequired','isActive','payrollType'],
  EmployeePayrolls: ['id','clientContractId','contractEmployeeId','contractDay','basePay','grossPay','totalDeduction','netPay'],
  EmployeePayrollComponents: ['id','employeePayrollId','payrollComponentId','amount','notes'],
};

test('all ten game models retain the complete C# scalar field structure', async () => {
  const db = await createDatabase(undefined, 'memory://');
  try {
    for (const [table, expected] of Object.entries(entities)) {
      const columns = await db.query<{ column_name: string }>('SELECT column_name FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2', ['public', table]);
      assert.deepEqual(columns.map((column) => column.column_name).sort(), [...expected].sort(), table);
    }
  } finally { await db.close(); }
});

test('save survives database close/reopen and migrations are repeatable', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'tinyhris-migration-test-'));
  const data = path.join(directory, 'postgres');
  try {
    const first = await createDatabase(undefined, data);
    const player = await createPlayer(first);
    const game = new GameService(first);
    const offerings = await game.generateCompanyOfferings(player.id);
    const taken = await game.takeContract(player.id, offerings[0].id);
    await game.generateAttendanceDay(player.id, taken.contract.id, 1);
    const expected = await game.snapshot(player.id);
    const guild = await createGuildSave(first, 'persistent-guild');
    const guildDay = await updateGuildSave(first, 'persistent-guild', guild.revision, ['nextDay']);
    assert.ok(guildDay?.ok);
    const expectedGuild = await getGuildSave(first, 'persistent-guild');
    await first.close();
    const second = await createDatabase(undefined, data);
    try {
      assert.deepEqual(await new GameService(second).snapshot(player.id), expected);
      assert.deepEqual(await getGuildSave(second, 'persistent-guild'), expectedGuild);
      const applied = await second.query<{ version: number }>('SELECT "version" FROM "SchemaMigrations" ORDER BY "version"');
      assert.deepEqual(applied.map(({ version }) => version), [1, 2, 3]);
    } finally { await second.close(); }
  } finally {
    // Only this exact test-created directory is removed; never a user-selected data path.
    await rm(directory, { recursive: true, force: true });
  }
});

test('browser database roles cannot read or change server-owned guild saves', async () => {
  const db = await createDatabase(undefined, 'memory://');
  try {
    await createGuildSave(db, 'private-guild');
    await db.query('CREATE ROLE browser_test');
    await db.query('GRANT USAGE ON SCHEMA public TO browser_test');
    await db.query('GRANT SELECT, INSERT, UPDATE, DELETE ON "GuildSaves" TO browser_test');
    await db.query('SET ROLE browser_test');
    assert.deepEqual(await db.query('SELECT * FROM "GuildSaves"'), []);
    assert.deepEqual(await db.query('UPDATE "GuildSaves" SET "revision" = 99 RETURNING *'), []);
    await assert.rejects(db.query('INSERT INTO "GuildSaves" ("tokenHash", "state") VALUES ($1, $2::jsonb)', ['forged', '{}']), { code: '42501' });
    await db.query('RESET ROLE');
    assert.equal((await getGuildSave(db, 'private-guild')).revision, 0);
    const unprotected = await db.query<{ tablename: string }>('SELECT tablename FROM pg_tables WHERE schemaname = $1 AND NOT rowsecurity', ['public']);
    assert.deepEqual(unprotected, []);
  } finally { await db.close(); }
});
