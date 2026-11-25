import { columnSql, entitySpecs, relationalSchema } from "./guildSchema";

// Versions 1-3 belonged to the retired HRIS/single-document save.
// Existing databases keep their history; fresh installs create only guild tables.
export const migrations = [
  { version: 4, sql: relationalSchema },
  {
    version: 5,
    sql: `
      ALTER TABLE guilds ADD COLUMN IF NOT EXISTS "starterSeed" DOUBLE PRECISION;
      ALTER TABLE guilds ADD COLUMN IF NOT EXISTS "starterPackage" TEXT;
      ALTER TABLE guild_members ADD COLUMN IF NOT EXISTS "statScale" DOUBLE PRECISION;
      ALTER TABLE guild_members ADD COLUMN IF NOT EXISTS "startingQuality" TEXT;
      ALTER TABLE guild_candidate_profiles ADD COLUMN IF NOT EXISTS "statScale" DOUBLE PRECISION;
      ALTER TABLE guild_candidate_profiles ADD COLUMN IF NOT EXISTS "startingQuality" TEXT;
    `,
  },
  {
    version: 6,
    sql: `
      ALTER TABLE catalog_monsters ADD COLUMN IF NOT EXISTS tier SMALLINT NOT NULL DEFAULT 1 CHECK(tier BETWEEN 1 AND 5);
      ALTER TABLE catalog_monsters ADD COLUMN IF NOT EXISTS family TEXT NOT NULL DEFAULT 'Beast';
      ALTER TABLE catalog_monsters ADD COLUMN IF NOT EXISTS disposition TEXT NOT NULL DEFAULT 'Aggressive';
      CREATE INDEX IF NOT EXISTS catalog_monsters_tier_family ON catalog_monsters(tier,family);
      ALTER TABLE guild_remains ADD COLUMN IF NOT EXISTS "remainsType" TEXT;
      UPDATE guild_remains SET "remainsType"=CASE WHEN "monsterId"='spore-moth' THEN 'crystal' ELSE (SELECT definition->>'remains' FROM catalog_monsters WHERE id="monsterId") END,defined_paths=defined_paths||ARRAY['remainsType'] WHERE "remainsType" IS NULL;
    `,
  },
  {
    version: 7,
    sql: `
    ${["guild_members", "guild_candidate_profiles"]
      .map(
        (table) => `
      ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS "skillSystemVersion" DOUBLE PRECISION;
      ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS "equippedSkills_active" JSONB;
      ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS "equippedSkills_passive" JSONB;
    `,
      )
      .join("")}
    CREATE TABLE IF NOT EXISTS guild_skill_studies (
      guild_id UUID NOT NULL REFERENCES guilds(id) ON DELETE CASCADE,
      id TEXT NOT NULL, ordinal DOUBLE PRECISION NOT NULL, defined_paths TEXT[] NOT NULL,
      ${columnSql(entitySpecs.find((s) => s.table === "guild_skill_studies")!.fields)}, PRIMARY KEY(guild_id,id)
    );
    CREATE INDEX IF NOT EXISTS guild_skill_studies_member ON guild_skill_studies(guild_id,"memberId");
    ALTER TABLE guild_skill_studies ENABLE ROW LEVEL SECURITY;
  `,
  },
  {
    version: 8,
    sql: `
    ALTER TABLE guild_expeditions ADD COLUMN IF NOT EXISTS "mission_tactics" TEXT;
    ALTER TABLE guild_expeditions ADD COLUMN IF NOT EXISTS "mission_skillUses" JSONB;
    ALTER TABLE guild_expeditions ADD COLUMN IF NOT EXISTS "mission_workDays" DOUBLE PRECISION;
    ALTER TABLE guild_dungeon_runs ADD COLUMN IF NOT EXISTS options JSONB;
    ALTER TABLE guild_dungeon_runs ADD COLUMN IF NOT EXISTS "phaseWorkDays" JSONB;
  `,
  },
  { version: 9, sql: "" },
  { version: 10, sql: "" },
  {
    version: 11,
    sql: `
    ALTER TABLE guild_requests ADD COLUMN IF NOT EXISTS "balanceVersion" DOUBLE PRECISION;
    ALTER TABLE guild_requests ADD COLUMN IF NOT EXISTS "boardTemplateId" TEXT;
    ALTER TABLE guild_requests ADD COLUMN IF NOT EXISTS "suggestedTeamSize" DOUBLE PRECISION;
    ALTER TABLE guild_regions ADD COLUMN IF NOT EXISTS "distressPressure" DOUBLE PRECISION;
    ALTER TABLE guild_dungeon_runs ADD COLUMN IF NOT EXISTS "balanceVersion" DOUBLE PRECISION;
    ALTER TABLE guilds ADD COLUMN IF NOT EXISTS "government_phase" TEXT;
    ALTER TABLE guilds ADD COLUMN IF NOT EXISTS "government_criticalDays" DOUBLE PRECISION;
    ALTER TABLE guilds ADD COLUMN IF NOT EXISTS "government_lastDay" DOUBLE PRECISION;
    ALTER TABLE guilds ADD COLUMN IF NOT EXISTS "government_warningDay" DOUBLE PRECISION;
    ALTER TABLE guilds ADD COLUMN IF NOT EXISTS "government_takeoverDay" DOUBLE PRECISION;
    ALTER TABLE guilds ADD COLUMN IF NOT EXISTS "government_closedDay" DOUBLE PRECISION;
  `,
  },
  {
    version: 12,
    sql: `
    ALTER TABLE guild_members ADD COLUMN IF NOT EXISTS "underRankAssignments" DOUBLE PRECISION;
    ALTER TABLE guild_candidate_profiles ADD COLUMN IF NOT EXISTS "underRankAssignments" DOUBLE PRECISION;
  `,
  },
  {
    version: 13,
    sql: `
      ALTER TABLE guild_dungeon_runs ADD COLUMN IF NOT EXISTS goal TEXT;
      ALTER TABLE guild_dungeon_runs ADD COLUMN IF NOT EXISTS "plannedDays" DOUBLE PRECISION;
      ALTER TABLE guild_dungeon_runs ADD COLUMN IF NOT EXISTS "explorationDays" DOUBLE PRECISION;
      ALTER TABLE guild_dungeon_runs ADD COLUMN IF NOT EXISTS "pendingLevelXp" DOUBLE PRECISION;
      ALTER TABLE guild_dungeon_runs ADD COLUMN IF NOT EXISTS "pendingRankXp" DOUBLE PRECISION;
      UPDATE guild_equipment SET rarity='Uncommon' WHERE rarity='Superior';
      UPDATE guild_dungeon_drops SET rarity='Uncommon' WHERE rarity='Superior';
    `,
  },
];
