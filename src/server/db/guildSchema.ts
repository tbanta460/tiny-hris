// Explicit SQL columns for mutable game entities. JSONB is limited to bounded
// descriptive/value objects (combat modifiers, narrative metadata), never a save.
export type EntitySpec = {
  table: string;
  fields: string;
  refs?: Record<string, string>;
};
export const entitySpecs: EntitySpec[] = [
  {
    table: "guild_members",
    fields:
      "statScale:n startingQuality:s name:s age:n job:s rank:n level:n origin:s bio:s ambition:s traits:j skills:j skillSystemVersion:n equippedSkills.active:j equippedSkills.passive:j status:s activity:s availableDay:n mood:n fatigue:n trust:n underRankAssignments:n health:n xp:n rankXp:n trainingRankXp:n levelXp:n gold:n idleDays:n injury:s death:j combat:j attributes.strength:n attributes.agility:n attributes.vitality:n attributes.intelligence:n attributes.willpower:n attributes.perception:n accent:s memberGroup:s",
  },
  {
    table: "guild_skill_studies",
    fields:
      "memberId:s institutionId:s focus:s pool:j seed:n startedDay:n endDay:n cost:n",
    refs: { memberId: "guild_members", institutionId: "guild_institutions" },
  },
  {
    table: "guild_institutions",
    fields:
      "name:s type:s subtitle:s description:s relationship:n partnership:b capacity:n price:n duration:n services:j accent:s",
  },
  {
    table: "guild_cohorts",
    fields:
      "institutionId:s year:n relationship:n issuedDay:n startDay:n expiresDay:n",
    refs: { institutionId: "guild_institutions" },
  },
  {
    table: "guild_applicants",
    fields:
      "memberId:s source:s fee:n motivation:s offered:b recommendation.cohortId:s recommendation.institutionId:s recommendation.year:n recommendation.quality:s recommendation.expiresDay:n",
    refs: {
      id: "guild_candidate_profiles",
      "recommendation.cohortId": "guild_cohorts",
      "recommendation.institutionId": "guild_institutions",
    },
  },
  {
    table: "guild_training",
    fields:
      "memberId:s institutionId:s program:s attributes:j startedDay:n endDay:n cost:n baseCost:n baseDays:n gains:j rankXp:n",
    refs: { memberId: "guild_members", institutionId: "guild_institutions" },
  },
  {
    table: "guild_requests",
    fields:
      "balanceVersion:n boardTemplateId:s suggestedTeamSize:n title:s kind:s rank:s location:s issuer:s institutionId:s description:s briefing:s reward:n duration:n workDays:n workHours:n cost:n recommended:n partySize:n traits:j postedDay:n deadline:n status:s threatReduction:n locationId:s encounter.monsterId:s encounter.count:n resolveIncidentIds:j remainsId:s siteId:s eventId:s eventAction:s epidemicId:s epidemicAction:s eventPriority:s guildXpReward:n equipmentRewards:j forestFireId:s forestMigrationId:s forestZoneId:s forestAction:s",
    refs: {
      institutionId: "guild_institutions",
      eventId: "guild_attacks",
      epidemicId: "guild_outbreaks",
      forestFireId: "guild_fires",
      forestMigrationId: "guild_migrations",
    },
  },
  {
    table: "guild_expeditions",
    fields:
      "requestId:s departedDay:n returnDay:n readiness:n mission.version:n mission.stance:s mission.tactics:s mission.skillUses:j mission.workDays:n mission.canComplete:b mission.likelySuccess:b mission.retreated:b mission.reason:s missionResolvedDay:n resolutionReason:s objectiveDay:n objectiveResolvedDay:n outcome:s status:s casualtiesRecorded:b",
    refs: { requestId: "guild_requests" },
  },
  {
    table: "guild_expedition_members",
    fields:
      "expeditionId:s memberId:s casualty:b risk.canReach:b risk.healthLoss:n risk.deathChance:n risk.critical:b",
    refs: { expeditionId: "guild_expeditions", memberId: "guild_members" },
  },
  { table: "guild_loot", fields: "expeditionId:s title:s" },
  {
    table: "guild_loot_members",
    fields: "lootId:s memberId:s",
    refs: { lootId: "guild_loot", memberId: "guild_members" },
  },
  {
    table: "guild_loot_items",
    fields: "lootId:s itemId:s",
    refs: { lootId: "guild_loot", itemId: "guild_equipment" },
  },
  {
    table: "guild_equipment",
    fields:
      "name:s type:s rarity:s condition:n bonus:s holderId:s ownerId:s slot:s price:n purchaseCost:n templateId:s lootId:s combat:j lost:b job:s",
    refs: {
      holderId: "guild_members",
      ownerId: "guild_members",
      lootId: "guild_loot",
    },
  },
  {
    table: "guild_reports",
    fields:
      "day:n title:s body:s type:s gold:n unread:b areas:j arcId:s chapterId:s locationIds:j storyId:s eventId:s membersRecorded:b",
  },
  {
    table: "guild_report_members",
    fields: "reportId:s memberId:s",
    refs: { reportId: "guild_reports", memberId: "guild_members" },
  },
  {
    table: "guild_regions",
    fields:
      "discoveredDay:n serviceArea:b prosperity:n stock:n shortageDays:n foodScore:n distressPressure:n",
  },
  { table: "guild_sites", fields: "damage:n occupiedBy:s clearedDay:n" },
  {
    table: "guild_incidents",
    fields: "locationId:s source:s kind:s severity:n openedDay:n resolvedDay:n",
  },
  {
    table: "guild_remains",
    fields:
      "remainsType:s monsterId:s count:n locationId:s day:n handledDay:n siteId:s waterRiskDay:n",
  },
  {
    table: "guild_attacks",
    fields:
      "migrationId:s migrantCount:n monsterId:s kind:s effectGroup:s regionId:s tier:s startDay:n path:j stage:n nextSpreadDay:n status:s forced:b resolvedDay:n",
  },
  {
    table: "guild_attack_schedule",
    fields:
      "seasonKey:s effectGroup:s regionId:s siteId:s tier:s plannedDay:n windowStart:n windowEnd:n status:s attackId:s reason:s",
    refs: { attackId: "guild_attacks" },
  },
  {
    table: "guild_outbreaks",
    fields:
      "regionId:s transmission:s tier:s startDay:n status:s identified:b contamination:n illness:n waterUntil:n careUntil:n resolvedDay:n",
  },
  {
    table: "guild_outbreak_sources",
    fields: "outbreakId:s kind:s siteId:s remainsId:s contained:b",
    refs: { outbreakId: "guild_outbreaks" },
  },
  {
    table: "guild_outbreak_schedule",
    fields:
      "seasonKey:s effectGroup:s regionId:s tier:s plannedDay:n windowStart:n windowEnd:n status:s epidemicId:s reason:s",
    refs: { epidemicId: "guild_outbreaks" },
  },
  { table: "guild_forest_zones", fields: "dryness:n damage:n" },
  {
    table: "guild_habitat_populations",
    fields: "zoneId:s monsterId:s population:n",
    refs: { zoneId: "guild_forest_zones" },
  },
  {
    table: "guild_fires",
    fields:
      "zoneId:s initialTier:s intensity:n pressure:n startDay:n graceUntil:n status:s forced:b adminStopped:b handledDay:n extinguishedDay:n resolvedDay:n migrationId:s",
    refs: { zoneId: "guild_forest_zones" },
  },
  {
    table: "guild_migrations",
    fields:
      "fireId:s zoneId:s monsterId:s count:n regionId:s siteId:s departureDay:n arrivalDay:n status:s attackId:s resolvedDay:n",
    refs: {
      fireId: "guild_fires",
      zoneId: "guild_forest_zones",
      attackId: "guild_attacks",
    },
  },
  {
    table: "guild_fire_schedule",
    fields:
      "zoneId:s seasonKey:s tier:s plannedDay:n windowEnd:n status:s fireId:s reason:s",
    refs: { zoneId: "guild_forest_zones", fireId: "guild_fires" },
  },
  {
    table: "guild_dungeon_runs",
    fields:
      "balanceVersion:n goal:s plannedDays:n explorationDays:n pendingLevelXp:n pendingRankXp:n floor:n stance:s options:j phaseWorkDays:j departedDay:n nextActionDay:n returnDay:n returnTravelDays:n phase:s outcome:s coins:n encountersWon:n firstClear:b settledDay:n",
  },
  {
    table: "guild_dungeon_members",
    fields: "runId:s memberId:s",
    refs: { runId: "guild_dungeon_runs", memberId: "guild_members" },
  },
  {
    table: "guild_dungeon_drops",
    fields:
      "runId:s name:s type:s rarity:s condition:n bonus:s holderId:s ownerId:s slot:s price:n purchaseCost:n templateId:s lootId:s combat:j lost:b job:s",
    refs: { runId: "guild_dungeon_runs" },
  },
  {
    table: "guild_dungeon_logs",
    fields: "runId:s day:n text:s",
    refs: { runId: "guild_dungeon_runs" },
  },
  { table: "guild_records", fields: "category:s recordKey:s value:j" },
];
entitySpecs.push({
  table: "guild_candidate_profiles",
  fields: entitySpecs[0].fields + " profileMemberId:s",
});
entitySpecs.push({
  table: "guild_stories",
  fields: "chapter:n startedDay:n complete:b",
});
entitySpecs.push({ table: "guild_events", fields: "eventType:s" });
entitySpecs.find((spec) => spec.table === "guild_requests")!.refs!.eventId =
  "guild_events";
for (const name of ["guild_attacks", "guild_outbreaks", "guild_fires"]) {
  const spec = entitySpecs.find((spec) => spec.table === name)!;
  spec.refs = { ...spec.refs, id: "guild_events" };
}

export const guildFields =
  "starterSeed:n starterPackage:s guildName:s day:n gold:n publicTrust:n regionalThreat:n capacity:n lastSummaryDay:n simulationMode:s legacyScenario:b memberSystemVersion:n community.grainDays:n community.reserveOpened:b westernArc.phase:s westernArc.riverDay:n westernArc.outbreakDay:n westernArc.outbreakLinked:b world.version:n eventSystem.version:n eventSystem.seed:n eventSystem.serial:n eventSystem.schedulingEnabled:b eventSystem.guildXp:n epidemics.version:n epidemics.seed:n epidemics.serial:n epidemics.lastDay:n forests.version:n forests.seed:n forests.serial:n forests.lastDay:n forests.dryDays:n forests.weather:s dungeon.version:n dungeon.serial:n academyGraduation.version:n institutionRelations.version:n institutionRelations.purchaseSerial:n government.phase:s government.criticalDays:n government.lastDay:n government.warningDay:n government.takeoverDay:n government.closedDay:n";
export function columns(fields: string) {
  return fields.split(" ").map((field) => {
    const [path, kind] = field.split(":");
    return { path, name: path.replaceAll(".", "_"), kind };
  });
}
const sqlType: Record<string, string> = {
  s: "TEXT",
  n: "DOUBLE PRECISION",
  b: "BOOLEAN",
  j: "JSONB",
};
export const quoted = (name: string) => '"' + name.replaceAll('"', '""') + '"';
export const columnSql = (fields: string) =>
  columns(fields)
    .map(({ name, kind }) => `${quoted(name)} ${sqlType[kind]}`)
    .join(",\n");

export const relationalSchema = `
CREATE TABLE IF NOT EXISTS catalog_locations (id TEXT PRIMARY KEY,name TEXT NOT NULL,kind TEXT NOT NULL,population INTEGER,definition JSONB NOT NULL);
CREATE TABLE IF NOT EXISTS catalog_sites (id TEXT PRIMARY KEY,location_id TEXT NOT NULL REFERENCES catalog_locations(id),name TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS catalog_monsters (id TEXT PRIMARY KEY,name TEXT NOT NULL,element TEXT NOT NULL,hp DOUBLE PRECISION NOT NULL,attack DOUBLE PRECISION NOT NULL,defense DOUBLE PRECISION NOT NULL,magic DOUBLE PRECISION NOT NULL,resistance DOUBLE PRECISION NOT NULL,speed DOUBLE PRECISION NOT NULL,definition JSONB NOT NULL);
CREATE TABLE IF NOT EXISTS catalog_monster_skills (monster_id TEXT NOT NULL REFERENCES catalog_monsters(id),id TEXT NOT NULL,name TEXT NOT NULL,description TEXT NOT NULL,effects JSONB NOT NULL,PRIMARY KEY(monster_id,id));
CREATE TABLE IF NOT EXISTS catalog_monster_habitats (monster_id TEXT NOT NULL REFERENCES catalog_monsters(id),location_id TEXT NOT NULL REFERENCES catalog_locations(id),PRIMARY KEY(monster_id,location_id));
CREATE TABLE IF NOT EXISTS catalog_forest_zones (id TEXT PRIMARY KEY,location_id TEXT NOT NULL REFERENCES catalog_locations(id),name TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS catalog_equipment (id TEXT PRIMARY KEY,name TEXT NOT NULL,slot TEXT NOT NULL,rarity TEXT NOT NULL,price DOUBLE PRECISION NOT NULL,modifiers JSONB NOT NULL);
CREATE TABLE IF NOT EXISTS accounts (
 id UUID PRIMARY KEY, username TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
 role TEXT NOT NULL DEFAULT 'player' CHECK (role IN ('player','admin')), created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS account_sessions (
 token_hash TEXT PRIMARY KEY, account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 expires_at TIMESTAMPTZ NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS account_sessions_account ON account_sessions(account_id);
CREATE TABLE IF NOT EXISTS auth_attempts (bucket TEXT PRIMARY KEY, attempts INTEGER NOT NULL, expires_at TIMESTAMPTZ NOT NULL);
CREATE TABLE IF NOT EXISTS guilds (
 id UUID PRIMARY KEY, owner_id UUID UNIQUE REFERENCES accounts(id), legacy_token_hash TEXT UNIQUE,
 revision INTEGER NOT NULL DEFAULT 0, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 defined_paths TEXT[] NOT NULL, ${columnSql(guildFields)}
);
${entitySpecs
  .map(
    (spec) => `CREATE TABLE IF NOT EXISTS ${spec.table} (
 guild_id UUID NOT NULL REFERENCES guilds(id) ON DELETE CASCADE, id TEXT NOT NULL,
 ordinal DOUBLE PRECISION NOT NULL, defined_paths TEXT[] NOT NULL,
 ${columnSql(spec.fields)}, PRIMARY KEY(guild_id,id)
);
CREATE INDEX IF NOT EXISTS ${spec.table}_ordering ON ${spec.table}(guild_id,ordinal);`,
  )
  .join("\n")}
${entitySpecs.flatMap((spec) => Object.entries(spec.refs ?? {}).map(([field, target]) => `ALTER TABLE ${spec.table} ADD CONSTRAINT ${spec.table}_${field.replaceAll(".", "_")}_fk FOREIGN KEY (guild_id,${quoted(field.replaceAll(".", "_"))}) REFERENCES ${target}(guild_id,id) DEFERRABLE INITIALLY DEFERRED;`)).join("\n")}
ALTER TABLE guild_regions ADD CONSTRAINT guild_regions_location_fk FOREIGN KEY(id) REFERENCES catalog_locations(id);
ALTER TABLE guild_sites ADD CONSTRAINT guild_sites_location_fk FOREIGN KEY(id) REFERENCES catalog_sites(id);
ALTER TABLE guild_forest_zones ADD CONSTRAINT guild_forest_zones_catalog_fk FOREIGN KEY(id) REFERENCES catalog_forest_zones(id);
${["guild_habitat_populations", "guild_migrations", "guild_remains"].map((table) => `ALTER TABLE ${table} ADD CONSTRAINT ${table}_monster_fk FOREIGN KEY("monsterId") REFERENCES catalog_monsters(id);`).join("\n")}
CREATE INDEX IF NOT EXISTS guild_members_status ON guild_members(guild_id,status);
CREATE INDEX IF NOT EXISTS guild_requests_status ON guild_requests(guild_id,status);
CREATE INDEX IF NOT EXISTS guild_reports_day ON guild_reports(guild_id,day DESC);
CREATE INDEX IF NOT EXISTS guild_equipment_owner ON guild_equipment(guild_id,"ownerId");
CREATE INDEX IF NOT EXISTS guild_report_members_member ON guild_report_members(guild_id,"memberId","reportId");
CREATE INDEX IF NOT EXISTS account_sessions_expiry ON account_sessions(expires_at);
CREATE INDEX IF NOT EXISTS auth_attempts_expiry ON auth_attempts(expires_at);
${["SchemaMigrations", "catalog_locations", "catalog_sites", "catalog_monsters", "catalog_monster_skills", "catalog_monster_habitats", "catalog_forest_zones", "catalog_equipment", "accounts", "account_sessions", "auth_attempts", "guilds", ...entitySpecs.map((spec) => spec.table)].map((table) => `ALTER TABLE ${quoted(table)} ENABLE ROW LEVEL SECURITY;`).join("\n")}
`;
