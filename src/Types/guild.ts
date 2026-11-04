export type AdventurerJob = "Warrior" | "Archer" | "Mage" | "Priest";
export type AdventurerStatus =
  | "ready"
  | "expedition"
  | "academy"
  | "treatment"
  | "rest";
export type Attribute =
  | "strength"
  | "agility"
  | "vitality"
  | "intelligence"
  | "willpower"
  | "perception";
export interface Adventurer {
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
  status: AdventurerStatus;
  activity: string;
  availableDay?: number;
  mood: number;
  fatigue: number;
  trust: number;
  health: number;
  xp: number;
  idleDays: number;
  injury?: string;
  attributes: Record<Attribute, number>;
  accent: string;
}
export type RequestKind =
  | "story"
  | "hunt"
  | "escort"
  | "exploration"
  | "gathering";
export interface GuildRequest {
  id: string;
  title: string;
  kind: RequestKind;
  rank: string;
  location: string;
  issuer: string;
  description: string;
  briefing: string;
  reward: number;
  duration: number;
  cost: number;
  recommended: number;
  partySize: number;
  traits: string[];
  postedDay: number;
  deadline?: number;
  status: "open" | "active" | "completed" | "expired";
  threatReduction: number;
}
export interface Expedition {
  id: string;
  requestId: string;
  memberIds: string[];
  departedDay: number;
  returnDay: number;
  readiness: number;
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
export interface GuildEquipment {
  id: string;
  name: string;
  type: string;
  rarity: "Umum" | "Unggul" | "Langka";
  condition: number;
  bonus: string;
  holderId?: string;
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
  source: "Pendaftaran umum" | "Rekomendasi akademi";
  fee: number;
  motivation: string;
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
  guildName: string;
  day: number;
  gold: number;
  publicTrust: number;
  regionalThreat: number;
  community: CommunityState;
  westernArc: WesternArc;
  storyStarted: Record<string, number>;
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
