import { relationalSchema } from "./guildSchema";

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
];
