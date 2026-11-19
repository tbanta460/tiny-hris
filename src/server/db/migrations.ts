// The ten game entities and relationships mirror the C# EF Core model.
// Lower-camel column names also match the existing HTTP JSON contract.
export const migrations = [{ version: 1, sql: `
CREATE TABLE "Players" (
 "id" SERIAL PRIMARY KEY, "email" TEXT NOT NULL DEFAULT '', "firstName" TEXT NOT NULL DEFAULT '',
 "lastName" TEXT NOT NULL DEFAULT '', "username" TEXT NOT NULL DEFAULT '', "phoneNumber" TEXT NOT NULL DEFAULT '',
 "agencyName" TEXT NOT NULL DEFAULT '', "worldSeed" INTEGER NOT NULL, "officeCash" INTEGER NOT NULL DEFAULT 0,
 "energy" INTEGER NOT NULL DEFAULT 100, "maxEnergy" INTEGER NOT NULL DEFAULT 100, "mood" INTEGER NOT NULL DEFAULT 100,
 "reputation" INTEGER NOT NULL DEFAULT 0, "currentDay" INTEGER NOT NULL DEFAULT 1,
 "currentMonth" INTEGER NOT NULL DEFAULT 1, "currentYear" INTEGER NOT NULL DEFAULT 2026,
 "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE "CompanyOfferings" (
 "id" SERIAL PRIMARY KEY, "playerId" INTEGER NOT NULL REFERENCES "Players"("id") ON DELETE CASCADE,
 "companyId" TEXT NOT NULL, "offeringId" TEXT NOT NULL, "contractTitle" TEXT NOT NULL,
 "contractDescription" TEXT NOT NULL, "estimatedEmployeeCount" INTEGER NOT NULL, "estimatedReward" INTEGER NOT NULL,
 "durationDays" INTEGER NOT NULL, "difficulty" INTEGER NOT NULL, "generationSeed" INTEGER NOT NULL,
 "companyName" TEXT NOT NULL, "industry" TEXT NOT NULL, "tier" INTEGER NOT NULL,
 "offerDay" INTEGER NOT NULL, "offerMonth" INTEGER NOT NULL, "offerYear" INTEGER NOT NULL,
 "isAccepted" BOOLEAN NOT NULL DEFAULT false, "isExpired" BOOLEAN NOT NULL DEFAULT false,
 "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
 UNIQUE ("playerId", "offerDay", "offerMonth", "offerYear", "companyId")
);
CREATE TABLE "ClientContracts" (
 "id" SERIAL PRIMARY KEY, "contractId" TEXT NOT NULL UNIQUE,
 "playerId" INTEGER NOT NULL REFERENCES "Players"("id") ON DELETE CASCADE,
 "companyOfferingId" INTEGER NOT NULL UNIQUE REFERENCES "CompanyOfferings"("id") ON DELETE CASCADE,
 "durationDays" INTEGER NOT NULL, "contractCashReward" INTEGER NOT NULL, "heldCash" INTEGER NOT NULL,
 "contractStatus" INTEGER NOT NULL DEFAULT 0, "clientSatisfaction" INTEGER NOT NULL DEFAULT 50,
 "endedAt" TIMESTAMPTZ, "endAt" TIMESTAMPTZ NOT NULL, "startAt" TIMESTAMPTZ NOT NULL
);
CREATE TABLE "ClientCompanies" (
 "id" SERIAL PRIMARY KEY, "companyId" TEXT NOT NULL, "companyName" TEXT NOT NULL,
 "industry" TEXT NOT NULL, "tier" INTEGER NOT NULL,
 "clientContractId" INTEGER NOT NULL UNIQUE REFERENCES "ClientContracts"("id") ON DELETE CASCADE
);
CREATE TABLE "ContractEmployees" (
 "id" SERIAL PRIMARY KEY, "employeeId" TEXT NOT NULL, "fullName" TEXT NOT NULL,
 "phoneNumber" TEXT NOT NULL DEFAULT '', "email" TEXT NOT NULL DEFAULT '', "dateOfBirth" TIMESTAMPTZ,
 "address" TEXT NOT NULL DEFAULT '', "city" TEXT NOT NULL DEFAULT '', "country" TEXT NOT NULL DEFAULT '',
 "idCardNumber" TEXT NOT NULL DEFAULT '', "maritalStatus" INTEGER NOT NULL DEFAULT 0,
 "gender" INTEGER NOT NULL DEFAULT 1, "basePay" INTEGER NOT NULL,
 "clientContractId" INTEGER NOT NULL REFERENCES "ClientContracts"("id") ON DELETE CASCADE,
 "mood" INTEGER NOT NULL DEFAULT 50, "skill" INTEGER NOT NULL, "skillScore" INTEGER NOT NULL DEFAULT 50,
 "discipline" INTEGER NOT NULL DEFAULT 50, "energy" INTEGER NOT NULL DEFAULT 50,
 "loyalty" INTEGER NOT NULL DEFAULT 50, "trust" INTEGER NOT NULL DEFAULT 50,
 "resentment" INTEGER NOT NULL DEFAULT 50, "workLoad" INTEGER NOT NULL DEFAULT 50,
 "attendanceRisk" INTEGER NOT NULL DEFAULT 50, "employeeStatus" INTEGER NOT NULL DEFAULT 0,
 "joinDate" TIMESTAMPTZ NOT NULL, "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
 UNIQUE ("clientContractId", "employeeId")
);
CREATE TABLE "ContractQuests" (
 "id" SERIAL PRIMARY KEY, "questId" TEXT NOT NULL,
 "clientContractId" INTEGER NOT NULL REFERENCES "ClientContracts"("id") ON DELETE CASCADE,
 "questCategory" INTEGER NOT NULL, "questType" INTEGER NOT NULL, "questStatus" INTEGER NOT NULL DEFAULT 1,
 "ruleCode" INTEGER NOT NULL, "evaluationTrigger" INTEGER NOT NULL,
 "title" TEXT NOT NULL, "description" TEXT NOT NULL, "targetValue" INTEGER NOT NULL,
 "currentValue" INTEGER NOT NULL DEFAULT 0, "rulePayloadJson" TEXT NOT NULL DEFAULT '{}',
 "progressPayloadJson" TEXT NOT NULL DEFAULT '{}', "cashReward" INTEGER NOT NULL, "isRequired" BOOLEAN NOT NULL,
 "completedAt" TIMESTAMPTZ, "failedAt" TIMESTAMPTZ, "skippedAt" TIMESTAMPTZ,
 UNIQUE ("clientContractId", "questId")
);
CREATE TABLE "AttendanceRecords" (
 "id" SERIAL PRIMARY KEY,
 "clientContractId" INTEGER NOT NULL REFERENCES "ClientContracts"("id") ON DELETE CASCADE,
 "contractEmployeeId" INTEGER NOT NULL REFERENCES "ContractEmployees"("id") ON DELETE CASCADE,
 "contractDay" INTEGER NOT NULL, "attendanceDate" TIMESTAMPTZ NOT NULL,
 "scheduledStartTime" TIME NOT NULL, "scheduledEndTime" TIME NOT NULL,
 "clockInTime" TIME, "clockOutTime" TIME, "status" INTEGER NOT NULL DEFAULT 0,
 "lateMinutes" INTEGER NOT NULL DEFAULT 0, "earlyLeaveMinutes" INTEGER NOT NULL DEFAULT 0,
 "reviewStatus" INTEGER NOT NULL DEFAULT 0, "notes" TEXT NOT NULL DEFAULT '',
 "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
 UNIQUE ("clientContractId", "contractEmployeeId", "contractDay")
);
CREATE TABLE "PayrollComponents" (
 "id" SERIAL PRIMARY KEY,
 "clientContractId" INTEGER NOT NULL REFERENCES "ClientContracts"("id") ON DELETE CASCADE,
 "componentId" TEXT NOT NULL, "payrollType" INTEGER NOT NULL, "payrollName" TEXT NOT NULL,
 "amount" INTEGER NOT NULL, "isRequired" BOOLEAN NOT NULL, "isActive" BOOLEAN NOT NULL DEFAULT true,
 UNIQUE ("clientContractId", "componentId")
);
CREATE TABLE "EmployeePayrolls" (
 "id" SERIAL PRIMARY KEY,
 "clientContractId" INTEGER NOT NULL REFERENCES "ClientContracts"("id") ON DELETE CASCADE,
 "contractEmployeeId" INTEGER NOT NULL REFERENCES "ContractEmployees"("id") ON DELETE CASCADE,
 "contractDay" INTEGER NOT NULL, "basePay" INTEGER NOT NULL,
 "grossPay" INTEGER NOT NULL, "totalDeduction" INTEGER NOT NULL, "netPay" INTEGER NOT NULL
);
CREATE TABLE "EmployeePayrollComponents" (
 "id" SERIAL PRIMARY KEY,
 "employeePayrollId" INTEGER NOT NULL REFERENCES "EmployeePayrolls"("id") ON DELETE CASCADE,
 "payrollComponentId" INTEGER NOT NULL REFERENCES "PayrollComponents"("id") ON DELETE CASCADE,
 "amount" INTEGER NOT NULL, "notes" TEXT NOT NULL DEFAULT ''
);
CREATE INDEX ON "ClientContracts" ("playerId");
CREATE UNIQUE INDEX "one_active_contract_per_player" ON "ClientContracts" ("playerId") WHERE "contractStatus" = 1;
CREATE INDEX ON "AttendanceRecords" ("clientContractId", "contractDay");
CREATE INDEX ON "EmployeePayrolls" ("clientContractId", "contractDay");
-- Session metadata is separate from the unchanged game entities.
CREATE TABLE "PlayerSessions" (
 "tokenHash" TEXT PRIMARY KEY, "playerId" INTEGER NOT NULL REFERENCES "Players"("id") ON DELETE CASCADE,
 "expiresAt" TIMESTAMPTZ NOT NULL
);
` }, { version: 2, sql: `
CREATE TABLE "GuildSaves" (
  "tokenHash" TEXT PRIMARY KEY,
  "state" JSONB NOT NULL,
  "revision" INTEGER NOT NULL DEFAULT 0
);
` }, { version: 3, sql: `
-- All game access goes through the Next.js server using its PostgreSQL role.
-- No browser/Data API policies: publishable keys must not expose player saves.
ALTER TABLE "Players" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CompanyOfferings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ClientContracts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ClientCompanies" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ContractEmployees" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ContractQuests" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AttendanceRecords" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PayrollComponents" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "EmployeePayrolls" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "EmployeePayrollComponents" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PlayerSessions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "GuildSaves" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SchemaMigrations" ENABLE ROW LEVEL SECURITY;
` }];
