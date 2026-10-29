import { randomInt } from 'node:crypto';
import { insert, type Database, type Sql } from '../db';
import { generateAttendance, generateEmployees, generateOfferings, generatePayrollComponents, generateQuests } from '../procedural/generators';
import { calculatePayroll } from './payroll';
import {
  AttendanceReviewStatus, ContractStatus, QuestCategory, QuestStatus,
  type AttendanceRecord, type AttendanceView, type ClientCompany, type ClientContract,
  type CompanyOffering, type ContractEmployee, type ContractQuest, type GameSnapshot,
  type PayrollComponent, type Player,
} from './models';

export class GameError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export const contractDay = (contract: ClientContract, now = new Date()) =>
  Math.floor((Date.parse(now.toISOString().slice(0, 10)) - Date.parse(contract.startAt.slice(0, 10))) / 86400000) + 1;
export function validDay(day: number, duration: number) {
  if (!Number.isInteger(day) || day <= 0 || day > duration) throw new GameError(400, 'Contract day is outside contract duration.');
  return day;
}
export async function createPlayer(sql: Sql) {
  return insert<Player>(sql, 'Players', {
    email: 'player@tinyhris.test', firstName: 'Tiny', lastName: 'Player', username: 'tinyplayer',
    phoneNumber: '081200000000', agencyName: 'Tiny HR Agency', worldSeed: randomInt(1, 2147483647),
    officeCash: 5000, energy: 100, maxEnergy: 100, mood: 100, reputation: 0,
    currentDay: 1, currentMonth: 1, currentYear: 2026, createdAt: new Date().toISOString(),
  });
}
async function playerRow(sql: Sql, playerId: number, lock = false) {
  const [player] = await sql.query<Player>(`SELECT * FROM "Players" WHERE "id" = $1${lock ? ' FOR UPDATE' : ''}`, [playerId]);
  if (!player) throw new GameError(404, 'Player not found.');
  return player;
}
async function ownedContract(sql: Sql, playerId: number, id: number) {
  const [contract] = await sql.query<ClientContract>('SELECT * FROM "ClientContracts" WHERE "id" = $1 AND "playerId" = $2', [id, playerId]);
  if (!contract) throw new GameError(404, 'Contract not found.');
  return contract;
}
async function records(sql: Sql, id: number, day?: number) {
  return sql.query<AttendanceView>(`
    SELECT a.*, json_build_object('id', e."id", 'employeeId', e."employeeId", 'fullName', e."fullName") AS employee
    FROM "AttendanceRecords" a JOIN "ContractEmployees" e ON e."id" = a."contractEmployeeId"
    WHERE a."clientContractId" = $1 ${day === undefined ? '' : 'AND a."contractDay" = $2'}
    ORDER BY a."contractDay", e."fullName"`, day === undefined ? [id] : [id, day]);
}

export class GameService {
  constructor(private readonly db: Database) {}
  getPlayer(playerId: number) { return playerRow(this.db, playerId); }
  async listOfferings(playerId: number) {
    return this.db.query<CompanyOffering>('SELECT * FROM "CompanyOfferings" WHERE "playerId" = $1 AND NOT "isExpired" ORDER BY "id"', [playerId]);
  }
  async generateCompanyOfferings(playerId: number) {
    return this.db.transaction(async (sql) => {
      const player = await playerRow(sql, playerId, true);
      const existing = await sql.query<CompanyOffering>(`SELECT * FROM "CompanyOfferings"
        WHERE "playerId" = $1 AND "offerDay" = $2 AND "offerMonth" = $3 AND "offerYear" = $4 AND NOT "isExpired" ORDER BY "id"`,
      [playerId, player.currentDay, player.currentMonth, player.currentYear]);
      if (existing.length) return existing;
      await sql.query('UPDATE "CompanyOfferings" SET "isExpired" = true WHERE "playerId" = $1 AND NOT "isAccepted" AND NOT "isExpired"', [playerId]);
      const result: CompanyOffering[] = [];
      for (const offering of generateOfferings(player)) result.push(await insert<CompanyOffering>(sql, 'CompanyOfferings', offering));
      return result;
    });
  }
  async takeContract(playerId: number, offeringId: number) {
    return this.db.transaction(async (sql) => {
      await playerRow(sql, playerId, true);
      const [offering] = await sql.query<CompanyOffering>('SELECT * FROM "CompanyOfferings" WHERE "id" = $1 AND "playerId" = $2', [offeringId, playerId]);
      if (!offering) throw new GameError(404, 'Offering not found.');
      if (offering.isExpired) throw new GameError(400, 'Offering is expired.');
      if (offering.isAccepted) throw new GameError(400, 'Offering already accepted.');
      const active = await sql.query<ClientContract>('SELECT * FROM "ClientContracts" WHERE "playerId" = $1 AND "contractStatus" = $2', [playerId, ContractStatus.Active]);
      if (active.length) throw new GameError(400, 'Player already has an active contract.');
      const now = new Date();
      const contract = await insert<ClientContract>(sql, 'ClientContracts', {
        contractId: `CTR-${offering.companyId}-${offering.id}`, playerId, companyOfferingId: offering.id,
        durationDays: offering.durationDays, contractCashReward: offering.estimatedReward, heldCash: offering.estimatedReward,
        contractStatus: ContractStatus.Active, clientSatisfaction: 50, startAt: now.toISOString(),
        endAt: new Date(now.getTime() + offering.durationDays * 86400000).toISOString(), endedAt: null,
      });
      const company = await insert<ClientCompany>(sql, 'ClientCompanies', {
        companyId: offering.companyId, companyName: offering.companyName, industry: offering.industry,
        tier: offering.tier, clientContractId: contract.id,
      });
      const employees = generateEmployees(contract, offering, now);
      for (const employee of employees) await insert<ContractEmployee>(sql, 'ContractEmployees', employee);
      const quests = generateQuests(contract, offering, employees);
      for (const quest of quests) await insert<ContractQuest>(sql, 'ContractQuests', quest);
      const components = generatePayrollComponents(contract, offering, quests);
      for (const component of components) await insert<PayrollComponent>(sql, 'PayrollComponents', component);
      await sql.query('UPDATE "CompanyOfferings" SET "isAccepted" = true WHERE "id" = $1', [offering.id]);
      return { contract, company, employeeCount: employees.length, questCount: quests.length, payrollComponentCount: components.length };
    });
  }
  async offeringDetail(playerId: number, offeringId: number) {
    const [offering] = await this.db.query<CompanyOffering>('SELECT * FROM "CompanyOfferings" WHERE "id" = $1 AND "playerId" = $2', [offeringId, playerId]);
    if (!offering) throw new GameError(404, 'Offering not found.');
    const [contract] = await this.db.query<ClientContract>('SELECT * FROM "ClientContracts" WHERE "companyOfferingId" = $1', [offeringId]);
    return {
      id: offering.id, companyId: offering.companyId, companyName: offering.companyName, industry: offering.industry, tier: offering.tier,
      payrollComponents: contract ? await this.db.query<PayrollComponent>('SELECT * FROM "PayrollComponents" WHERE "clientContractId" = $1 ORDER BY "id"', [contract.id]) : null,
      quests: contract ? await this.db.query<ContractQuest>('SELECT * FROM "ContractQuests" WHERE "clientContractId" = $1 ORDER BY "id"', [contract.id]) : null,
      employees: contract ? await this.db.query<ContractEmployee>('SELECT * FROM "ContractEmployees" WHERE "clientContractId" = $1 ORDER BY "id"', [contract.id]) : null,
      contractDetail: contract ?? null,
    };
  }
  async generateAttendanceDay(playerId: number, id: number, requestedDay?: number) {
    return this.db.transaction(async (sql) => {
      await playerRow(sql, playerId, true);
      const contract = await ownedContract(sql, playerId, id);
      if (contract.contractStatus !== ContractStatus.Active) throw new GameError(400, 'Contract is not active.');
      const day = validDay(requestedDay ?? contractDay(contract), contract.durationDays);
      const employees = await sql.query<ContractEmployee>('SELECT * FROM "ContractEmployees" WHERE "clientContractId" = $1 ORDER BY "id"', [id]);
      if (!employees.length) throw new GameError(400, 'Contract has no employees.');
      if ((await records(sql, id, day)).length) throw new GameError(400, 'Attendance for this contract day already generated.');
      for (const record of generateAttendance(contract, employees, day)) await insert<AttendanceRecord>(sql, 'AttendanceRecords', record);
      return records(sql, id, day);
    });
  }
  async getAttendance(playerId: number, id: number, day?: number) {
    const contract = await ownedContract(this.db, playerId, id);
    if (day !== undefined) validDay(day, contract.durationDays);
    return records(this.db, id, day);
  }
  async reviewAttendance(playerId: number, id: number, status: string, notes: string) {
    const name = Object.keys(AttendanceReviewStatus).find((key) => Number.isNaN(Number(key)) && key.toLowerCase() === status.toLowerCase());
    if (!name) throw new GameError(400, 'Invalid review status.');
    const reviewStatus = AttendanceReviewStatus[name as keyof typeof AttendanceReviewStatus];
    if (reviewStatus === AttendanceReviewStatus.NotReviewed) throw new GameError(400, 'Review status cannot be NotReviewed.');
    return this.db.transaction(async (sql) => {
      await playerRow(sql, playerId, true);
      const [record] = await sql.query<AttendanceRecord>(`SELECT a.* FROM "AttendanceRecords" a JOIN "ClientContracts" c ON c."id" = a."clientContractId"
        WHERE a."id" = $1 AND c."playerId" = $2`, [id, playerId]);
      if (!record) throw new GameError(404, 'Attendance record not found.');
      if (record.reviewStatus !== AttendanceReviewStatus.NotReviewed) throw new GameError(400, 'Attendance record already reviewed.');
      const [attendance] = await sql.query<AttendanceRecord>('UPDATE "AttendanceRecords" SET "reviewStatus" = $1, "notes" = $2 WHERE "id" = $3 RETURNING *', [reviewStatus, notes, id]);
      // Preserve QuestProgressService: any approved/rejected record advances every active attendance quest.
      if (reviewStatus === AttendanceReviewStatus.Approved || reviewStatus === AttendanceReviewStatus.Rejected) {
        await sql.query(`UPDATE "ContractQuests" SET
          "currentValue" = LEAST("targetValue", "currentValue" + 1),
          "questStatus" = CASE WHEN "currentValue" + 1 >= "targetValue" THEN $1 ELSE "questStatus" END,
          "completedAt" = CASE WHEN "currentValue" + 1 >= "targetValue" THEN now() ELSE "completedAt" END
          WHERE "clientContractId" = $2 AND "questStatus" = $3 AND "questCategory" = $4`,
        [QuestStatus.Completed, record.clientContractId, QuestStatus.InProgress, QuestCategory.Attendance]);
      }
      const quests = await sql.query<ContractQuest>('SELECT * FROM "ContractQuests" WHERE "clientContractId" = $1 ORDER BY "id"', [record.clientContractId]);
      return { attendance, quests };
    });
  }
  async previewPayroll(playerId: number, id: number, requestedDay?: number) {
    const contract = await ownedContract(this.db, playerId, id);
    const day = validDay(requestedDay ?? contractDay(contract), contract.durationDays);
    const attendance = await records(this.db, id, day);
    if (!attendance.length) throw new GameError(400, 'Attendance must be generated before payroll.');
    const employees = await this.db.query<ContractEmployee>('SELECT * FROM "ContractEmployees" WHERE "clientContractId" = $1 ORDER BY "id"', [id]);
    const components = await this.db.query<PayrollComponent>('SELECT * FROM "PayrollComponents" WHERE "clientContractId" = $1 ORDER BY "id"', [id]);
    return calculatePayroll(contract, employees, components, attendance, day);
  }
  async snapshot(playerId: number): Promise<GameSnapshot> {
    const player = await this.getPlayer(playerId);
    const offerings = await this.listOfferings(playerId);
    const [contract] = await this.db.query<ClientContract>('SELECT * FROM "ClientContracts" WHERE "playerId" = $1 AND "contractStatus" = $2 ORDER BY "id" LIMIT 1', [playerId, ContractStatus.Active]);
    if (!contract) return { player, offerings, contract: null, company: null, employees: [], quests: [], payrollComponents: [], attendance: [], payroll: [] };
    const [company] = await this.db.query<ClientCompany>('SELECT * FROM "ClientCompanies" WHERE "clientContractId" = $1', [contract.id]);
    const employees = await this.db.query<ContractEmployee>('SELECT * FROM "ContractEmployees" WHERE "clientContractId" = $1 ORDER BY "id"', [contract.id]);
    const quests = await this.db.query<ContractQuest>('SELECT * FROM "ContractQuests" WHERE "clientContractId" = $1 ORDER BY "id"', [contract.id]);
    const payrollComponents = await this.db.query<PayrollComponent>('SELECT * FROM "PayrollComponents" WHERE "clientContractId" = $1 ORDER BY "id"', [contract.id]);
    const attendance = await records(this.db, contract.id);
    const latestDay = Math.max(0, ...attendance.map((record) => record.contractDay));
    const payroll = latestDay ? calculatePayroll(contract, employees, payrollComponents, attendance.filter((record) => record.contractDay === latestDay), latestDay) : [];
    return { player, offerings, contract, company: company ?? null, employees, quests, payrollComponents, attendance, payroll };
  }
}
