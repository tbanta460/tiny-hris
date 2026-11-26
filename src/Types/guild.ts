import type {
  CombatCapabilities,
  EquipmentCombat,
  MissionPlan,
} from "./mission";
import type { EpidemicSystem, EpidemicAction } from "./epidemic";
import type { GuildEventSystem, AttackTier } from "./monsterAttack";
import type { DungeonState } from "./dungeon";
import type { ForestSystem } from "./forest";
import type { SkillLoadout, SkillStudy } from "./skills";

export type AdventurerJob = "Warrior" | "Archer" | "Mage" | "Priest";
export type AdventurerStatus =
  | "ready"
  | "expedition"
  | "academy"
  | "treatment"
  | "rest"
  | "dead";
export type Attribute =
  | "strength"
  | "agility"
  | "vitality"
  | "intelligence"
  | "willpower"
  | "perception";
export interface Adventurer {
  /** Version 2 uses the small-attribute, 100-HP starting scale. */
  statScale?: 2;
  startingQuality?: "ordinary" | "promising" | "excellent";
  id: string;
  name: string;
  age: number;
  job: AdventurerJob;
  rank: number;
  level: number;
  origin: string;
  bio: string;
  ambition: string;
  traits: string[];
  skills: string[];
  skillSystemVersion?: 1;
  equippedSkills?: SkillLoadout;
  skillStudy?: SkillStudy;
  status: AdventurerStatus;
  activity: string;
  availableDay?: number;
  mood: number;
  fatigue: number;
  trust: number;
  /** Consecutive ordinary assignments at least two ranks beneath this member. Events do not advance the count. */
  underRankAssignments?: number;
  health: number;
  xp: number;
  /** xp is retained as a compatibility alias for certification progress. */
  rankXp?: number;
  trainingRankXp?: number;
  levelXp?: number;
  gold?: number;
  training?: TrainingRecord;
  idleDays: number;
  injury?: string;
  death?: { day: number; requestId: string; cause: string };
  combat?: Partial<CombatCapabilities>;
  attributes: Record<Attribute, number>;
  accent: string;
}
export type RequestKind =
  | "story"
  | "hunt"
  | "escort"
  | "exploration"
  | "gathering"
  | "support";
export interface GuildRequest {
  balanceVersion?: 1;
  boardTemplateId?: string;
  suggestedTeamSize?: number;
  forestFireId?: string;
  forestMigrationId?: string;
  forestZoneId?: string;
  forestAction?: "suppress" | "intercept";
  id: string;
  title: string;
  kind: RequestKind;
  rank: string;
  location: string;
  issuer: string;
  institutionId?: string;
  description: string;
  briefing: string;
  reward: number;
  duration: number;
  workDays?: number;
  /** Compatibility with previously saved prototype requests. */
  workHours?: number;
  cost: number;
  recommended: number;
  partySize: number;
  traits: string[];
  postedDay: number;
  deadline?: number;
  status: "open" | "active" | "completed" | "expired";
  threatReduction: number;
  locationId?: string;
  encounter?: { monsterId: string; count: number };
  resolveIncidentIds?: string[];
  remainsId?: string;
  siteId?: string;
  eventId?: string;
  eventAction?: "hunt" | "relief";
  epidemicId?: string;
  epidemicAction?: EpidemicAction;
  eventPriority?: AttackTier;
  guildXpReward?: number;
  equipmentRewards?: { templateId: string; quantity?: number }[];
}
export interface Expedition {
  id: string;
  requestId: string;
  memberIds: string[];
  departedDay: number;
  returnDay: number;
  readiness: number;
  mission?: MissionPlan;
  missionResolvedDay?: number;
  casualtyIds?: string[];
  resolutionReason?: string;
  objectiveDay?: number;
  objectiveResolvedDay?: number;
  outcome?: "success" | "failure" | "cancelled";
  status: "active" | "completed";
}
export interface Institution {
  id: string;
  name: string;
  type: "academy" | "healing" | "forge";
  subtitle: string;
  description: string;
  relationship: number;
  partnership: boolean;
  capacity: number;
  price: number;
  duration: number;
  services: string[];
  accent: string;
}
export type EquipmentRarity =
  | "Common"
  | "Uncommon"
  | "Rare"
  | "Epic"
  | "Legendary"
  | "Mythic"
  | "Ethereal";
export interface GuildEquipment {
  id: string;
  name: string;
  type: string;
  rarity: EquipmentRarity;
  condition: number;
  /** Legacy descriptive text. Display and calculations use combat effects. */
  bonus?: string;
  holderId?: string;
  ownerId?: string;
  slot?: "weapon" | "offhand" | "armor" | "accessory";
  price?: number;
  purchaseCost?: number;
  templateId?: string;
  lootId?: string;
  combat?: EquipmentCombat;
  lost?: boolean;
  job?: AdventurerJob;
}
export interface GuildReport {
  id: string;
  day: number;
  title: string;
  body: string;
  type: "expedition" | "academy" | "health" | "world" | "guild";
  gold?: number;
  memberIds?: string[];
  unread: boolean;
  areas?: CommunityArea[];
  arcId?: "western-river";
  chapterId?: string;
  locationIds?: string[];
  storyId?: "main" | "rowan";
  eventId?: string;
}
export type CommunityArea =
  | "food"
  | "health"
  | "safety"
  | "access"
  | "livelihood";
export type GuildNotice = { text: string; tone: "success" | "error" };
export interface Applicant {
  id: string;
  member: Adventurer;
  source: "Open applications" | "Academy recommendation";
  fee: number;
  motivation: string;
  recommendation?: {
    cohortId: string;
    institutionId: string;
    year: number;
    quality: "ordinary" | "promising" | "excellent";
    expiresDay: number;
  };
}
export interface AcademyGraduation {
  version: 1;
  announcements: Record<string, boolean>;
  cohorts: Record<
    string,
    {
      institutionId: string;
      year: number;
      relationship: number;
      issuedDay: number;
      startDay: number;
      expiresDay: number;
      candidates: Applicant[];
    }
  >;
}
export interface CommunityState {
  grainDays: number;
  reserveOpened: boolean;
}
export interface WesternArc {
  phase: "village" | "gate" | "recovery" | "resolved";
  riverDay: number | null;
  outbreakDay: number | null;
  outbreakLinked: boolean;
}

export interface GuildState {
  government?: import("./government").GovernmentState;
  /** Immutable roll seed; resets regenerate the original starting roster. */
  starterSeed?: number;
  starterPackage?: "ordinary" | "promising" | "excellent";
  forests?: ForestSystem;
  dungeon?: DungeonState;
  academyGraduation?: AcademyGraduation;
  institutionRelations?: InstitutionRelations;
  memberSystemVersion?: 1;
  loot?: EquipmentLoot[];
  simulationMode?: "foundation";
  legacyScenario?: boolean;
  eventSystem?: GuildEventSystem;
  epidemics?: EpidemicSystem;
  guildName: string;
  day: number;
  gold: number;
  publicTrust: number;
  regionalThreat: number;
  community: CommunityState;
  westernArc: WesternArc;
  storyStarted: Record<string, number>;
  world: WorldState;
  stories: Partial<Record<StoryId, StoryProgress>>;
  capacity: number;
  members: Adventurer[];
  requests: GuildRequest[];
  expeditions: Expedition[];
  institutions: Institution[];
  equipment: GuildEquipment[];
  applicants: Applicant[];
  reports: GuildReport[];
  lastSummaryDay: number | null;
}

export type TrainingProgram = "short" | "intensive" | "combined";
export interface TrainingSelection {
  program: TrainingProgram;
  attributes: Attribute[];
}
export interface TrainingRecord extends TrainingSelection {
  institutionId: string;
  startedDay: number;
  endDay: number;
  cost: number;
  baseCost?: number;
  baseDays?: number;
  gains: Partial<Record<Attribute, number>>;
  rankXp: number;
}
export interface InstitutionRelations {
  version: 1;
  settled: Record<string, boolean>;
  nextOfferDay: Record<string, number>;
  purchaseSerial: number;
}
export interface EquipmentLoot {
  id: string;
  expeditionId: string;
  title: string;
  memberIds: string[];
  itemIds: string[];
}

export type StoryId = "main" | "rowan" | "cael";
export interface StoryProgress {
  chapter: number;
  startedDay: number;
  complete: boolean;
}
export interface BattleStats {
  hp: number;
  attack: number;
  defense: number;
  magic: number;
  resistance: number;
  speed: number;
}
export type WorldIncident = {
  id: string;
  locationId: string;
  source: string;
  kind: "assault" | "poison" | "disease";
  severity: number;
  openedDay: number;
  resolvedDay?: number;
};
export interface MonsterRemains {
  /** Physical outcome at death, preserved across later catalog changes. */
  remainsType?: "corpse" | "crystal";
  id: string;
  monsterId: string;
  count: number;
  locationId: string;
  day: number;
  handledDay?: number;
  siteId?: string;
  waterRiskDay?: number;
}
export interface WorldState {
  distress?: Record<string, number>;
  version: 1;
  discovered: Record<string, number>;
  serviceAreas: string[];
  incidents: WorldIncident[];
  remains: MonsterRemains[];
  prosperity: Record<string, number>;
}
