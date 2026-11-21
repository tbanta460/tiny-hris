import { monsterSkillDescription } from "./monsterSkillEffects";
import type { AdventurerJob, BattleStats } from "@/Types/guild";
import type {
  MonsterDefinition,
  MonsterDisposition,
  MonsterFamily,
  MonsterSkill,
  MonsterTier,
  MonsterWorldEffect,
} from "@/Types/monster";

export const monsterTierLabels: Record<MonsterTier, string> = {
  1: "Minor",
  2: "Moderate",
  3: "Major",
  4: "Severe",
  5: "Calamity",
};
export const monsterTierDescriptions: Record<MonsterTier, string> = {
  1: "Basic threats for novice adventurers.",
  2: "A prepared novice team and suitable roles are recommended.",
  3: "Trained members and specialized preparation are needed.",
  4: "A major threat requiring an experienced team.",
  5: "An exceptional threat with far-reaching consequences.",
};
const stats = (
  hp: number,
  attack: number,
  defense: number,
  magic: number,
  resistance: number,
  speed: number,
): BattleStats => ({ hp, attack, defense, magic, resistance, speed });
const boost = (
  id: string,
  name: string,
  stat: keyof BattleStats,
  percent: number,
  when: "always" | "outnumbering" = "always",
): MonsterSkill => ({
  id,
  name,
  description: `${stat[0].toUpperCase() + stat.slice(1)} +${percent}% ${when === "outnumbering" ? "while monsters outnumber the team" : "throughout the encounter"}.`,
  effects: [{ kind: "stat-percent", stat, percent, when }],
});
const pressure = (
  id: string,
  name: string,
  job: AdventurerJob,
  points = 1,
): MonsterSkill => ({
  id,
  name,
  description: `Adds ${points} points of encounter pressure. ${job === "Archer" ? "An" : "A"} ${job} counters this pressure.`,
  effects: [
    {
      kind: "pressure",
      points,
      when: "always",
      counter: { job, mitigation: 1 },
    },
  ],
});
const poison = (id: string, name: string, percent = 2): MonsterSkill => ({
  id,
  name,
  description: `Poison removes ${percent}% maximum HP per round. A Priest reduces the dose by 60%.`,
  effects: [
    {
      kind: "poison",
      percent,
      when: "always",
      counter: { job: "Priest", mitigation: 0.6 },
    },
  ],
});
const impair = (
  id: string,
  name: string,
  stat: "speed" | "attack",
  percent: number,
): MonsterSkill => ({
  id,
  name,
  description: `Reduces the party’s ${stat} by ${Math.abs(percent)}% for this encounter. A Priest halves the reduction.`,
  effects: [
    {
      kind: "party-stat-percent",
      stat,
      percent,
      when: "always",
      counter: { job: "Priest", mitigation: 0.5 },
    },
  ],
});
const disruption = (
  id: string,
  target: MonsterWorldEffect["target"],
  percent: number,
): MonsterWorldEffect => ({
  id,
  name: "Site disruption",
  trigger: "while-active",
  target,
  affectedNeeds:
    target === "farmland" || target === "food-store"
      ? ["food", "livelihood"]
      : target === "trade-route"
        ? ["access", "livelihood"]
        : ["safety", "livelihood"],
  conditions: [
    "active-threat",
    target === "food-store"
      ? "food-stored"
      : target === "farmland"
        ? "productive-farmland"
        : target === "trade-route"
          ? "caravan-uses-route"
          : "workers-exposed",
  ],
  impact:
    target === "food-store"
      ? { kind: "storage-loss", resource: "food", percent }
      : target === "farmland"
        ? { kind: "production-loss", resource: "food", percent }
        : target === "trade-route"
          ? { kind: "delivery-loss", cargo: "all", percent }
          : { kind: "work-disruption", percent },
  description: `Potentially reduces the affected site’s capacity by ${percent}% while occupied. Settlement-wide effects depend on the site, reserves, and active event.`,
});
const exposure = (
  id: string,
  target: "water-source" | "herb-site",
  severity: number,
): MonsterWorldEffect => ({
  id,
  name: "Contamination exposure",
  trigger: "while-active",
  target,
  affectedNeeds: ["health", "food"],
  conditions: [
    "active-threat",
    target === "water-source" ? "water-used-by-residents" : "workers-exposed",
  ],
  impact: { kind: "exposure", hazard: "disease", severity },
  description:
    "Exposure requires people to use this water or enter the affected site. It does not automatically cause an outbreak across the region.",
});
type Spec = {
  id: string;
  name: string;
  tier: MonsterTier;
  family: MonsterFamily;
  stats: BattleStats;
  habitats: string[];
  habitatDescription?: string;
  behavior: string;
  weakness: string;
  skills: MonsterSkill[];
  element?: MonsterDefinition["element"];
  grouping?: MonsterDefinition["grouping"];
  disposition?: MonsterDisposition;
  distance?: number;
  flying?: boolean;
  remains?: "corpse" | "crystal";
  hazard?: number;
  effects?: MonsterWorldEffect[];
  traits?: string[];
};
function define(spec: Spec): MonsterDefinition {
  const disposition = spec.disposition ?? "Aggressive";
  const remains = spec.remains ?? "corpse";
  return {
    id: spec.id,
    name: spec.name,
    tier: spec.tier,
    family: spec.family,
    prototype: true,
    role: spec.behavior,
    element: spec.element ?? "Neutral",
    grouping: spec.grouping ?? "Solitary",
    habitats: spec.habitats,
    ...(spec.habitatDescription
      ? { habitatDescription: spec.habitatDescription }
      : {}),
    traits: spec.traits ?? [spec.family, disposition],
    behavior: spec.behavior,
    combat: {
      movement: spec.flying ? "flying" : "ground",
      distance: spec.distance ?? 0,
    },
    temperament: {
      disposition,
      aggression: {
        Passive: 10,
        Defensive: 30,
        Territorial: 55,
        Aggressive: 80,
      }[disposition],
      motivation:
        disposition === "Passive"
          ? "Food and an undisturbed migration route"
          : disposition === "Defensive"
            ? "Protecting its nest or guarded site"
            : disposition === "Territorial"
              ? "Defending its habitat"
              : "Hunting or raiding nearby targets",
      approach: spec.behavior,
      retreatBelowHpPercent:
        spec.family === "Construct" || spec.family === "Undead" ? 0 : 25,
    },
    remains,
    aftermath: {
      cleanup:
        remains === "crystal"
          ? "Recover the core crystal and clear any hazardous debris."
          : spec.hazard
            ? "Handle and bury the contaminated remains with protective support. Keep them away from water sources."
            : "Remove and bury the remains so the site can be used safely.",
      ...(spec.hazard
        ? {
            hazard: {
              kind: "disease" as const,
              delayDays: 3,
              severity: spec.hazard,
            },
          }
        : {}),
    },
    skills: spec.skills.map((skill) => ({
      ...skill,
      description: monsterSkillDescription(skill),
    })),
    worldEffects: spec.effects ?? [],
    weakness: spec.weakness,
    stats: spec.stats,
  };
}

export const monsters: MonsterDefinition[] = [
  define({
    id: "granary-rat",
    name: "Granary Rat",
    tier: 1,
    family: "Beast",
    stats: stats(20, 4, 1, 0, 1, 7),
    habitats: ["aurelia", "alderfall", "willowmere"],
    grouping: "Pack",
    behavior: "Gnaws stored grain and retreats into granary walls.",
    weakness:
      "Low defenses; even novice physical attackers can defeat a small group.",
    skills: [
      boost("rat-swarm", "Swarming Bites", "attack", 15, "outnumbering"),
    ],
    effects: [disruption("rat-grain", "food-store", 10)],
  }),
  define({
    id: "skeleton",
    name: "Skeleton",
    tier: 1,
    family: "Undead",
    stats: stats(35, 6, 4, 0, 1, 4),
    habitats: ["northwatch", "silverdeep"],
    grouping: "Small group",
    behavior: "Patrols abandoned chambers and attacks intruders.",
    weakness: "Slow and poorly protected against magic.",
    skills: [boost("bone-guard", "Bone Guard", "defense", 15)],
  }),
  define({
    id: "duskfang-bat",
    name: "Duskfang Bat",
    tier: 1,
    family: "Beast",
    stats: stats(22, 5, 1, 0, 2, 12),
    habitats: ["emberfall", "silverdeep"],
    grouping: "Pack",
    flying: true,
    distance: 25,
    behavior: "Swoops from dark ceilings and circles outside melee reach.",
    weakness:
      "Archers can reach its flight path. Ordinary melee attacks cannot.",
    skills: [boost("dusk-wing", "Erratic Flight", "speed", 20)],
  }),
  define({
    id: "briarthorn-rabbit",
    name: "Briarthorn Rabbit",
    tier: 1,
    family: "Beast",
    stats: stats(24, 5, 2, 0, 1, 11),
    habitats: ["mistwood", "alderfall"],
    grouping: "Small group",
    disposition: "Defensive",
    behavior:
      "Digs field burrows, eats roots, and makes short defensive charges.",
    weakness:
      "Low health and light defenses; avoid chasing large groups alone.",
    skills: [boost("briar-leap", "Briar Leap", "speed", 20)],
    effects: [disruption("rabbit-roots", "farmland", 10)],
  }),
  define({
    id: "thorn-wolf",
    name: "Thorn Wolf",
    tier: 2,
    family: "Beast",
    stats: stats(70, 12, 5, 0, 4, 16),
    habitats: ["mistwood", "west-road"],
    grouping: "Pack",
    behavior: "Tracks prey and attacks exposed flanks along forest roads.",
    weakness: "Physical defense and ranged scouting help against packs.",
    skills: [
      boost("pack-bite", "Pack Bite", "attack", 15, "outnumbering"),
      pressure("flank", "Flanking Rush", "Archer"),
    ],
    effects: [disruption("wolf-caravan", "trade-route", 25)],
  }),
  define({
    id: "stone-boar",
    name: "Stone Boar",
    tier: 2,
    family: "Beast",
    stats: stats(110, 16, 12, 0, 4, 6),
    habitats: ["mistwood", "alderfall", "emberfall"],
    grouping: "Small group",
    element: "Earth",
    disposition: "Territorial",
    behavior: "Charges intruders and damages fields and mine approaches.",
    weakness: "Slow and vulnerable to magic; bring support for toxic exposure.",
    skills: [
      boost("stone-hide", "Stone Hide", "defense", 15),
      pressure("toxic-bile", "Toxic Bile", "Priest"),
    ],
    hazard: 12,
    effects: [
      disruption("boar-fields", "farmland", 35),
      disruption("boar-worksite", "worksite", 20),
    ],
  }),
  define({
    id: "goblin-scout",
    name: "Goblin Scout",
    tier: 2,
    family: "Humanoid",
    stats: stats(55, 9, 4, 0, 4, 13),
    habitats: ["west-road", "mistwood"],
    grouping: "Pack",
    distance: 28,
    behavior: "Uses traps and distant shots to raid poorly guarded caravans.",
    weakness:
      "Forest Tracking counters traps; ranged attacks can reach its firing position.",
    skills: [
      pressure("rope-trap", "Rope Trap", "Archer"),
      boost("quick-escape", "Quick Escape", "speed", 10),
    ],
    effects: [disruption("goblin-supply", "trade-route", 35)],
  }),
  define({
    id: "marsh-slime",
    name: "Marsh Slime",
    tier: 2,
    family: "Ooze",
    stats: stats(60, 3, 18, 10, 2, 3),
    habitats: ["river"],
    grouping: "Pack",
    element: "Water",
    disposition: "Territorial",
    remains: "crystal",
    behavior:
      "Colonizes still water and clings to creatures disturbing its pool.",
    weakness: "High physical defense but low magic resistance.",
    skills: [
      boost("flexible-body", "Flexible Body", "defense", 10),
      pressure("thick-mucus", "Thick Mucus", "Mage"),
    ],
    effects: [exposure("slime-water", "water-source", 10)],
  }),
  define({
    id: "spore-moth",
    name: "Mireveil Moth",
    tier: 2,
    family: "Beast",
    stats: stats(36, 3, 2, 10, 6, 15),
    habitats: ["mistwood", "river"],
    grouping: "Pack",
    element: "Wind",
    disposition: "Defensive",
    flying: true,
    distance: 18,
    hazard: 10,
    behavior:
      "Nests in damp woodland and releases spore clouds from its wings when disturbed.",
    weakness:
      "Mage attacks reach the colony; Cleanse reduces spore poisoning. Corpses require cleanup.",
    skills: [
      poison("spore-cloud", "Mireveil Spores", 2),
      boost("swarm-wings", "Swarm Wings", "magic", 10, "outnumbering"),
    ],
    effects: [exposure("moth-spores", "herb-site", 8)],
  }),
  define({
    id: "harpy",
    name: "Harpy",
    tier: 2,
    family: "Humanoid",
    stats: stats(70, 11, 4, 5, 5, 18),
    habitats: ["emberfall", "northwatch"],
    grouping: "Small group",
    element: "Wind",
    flying: true,
    distance: 30,
    behavior: "Ambushes caravans from cliffs and circles above melee fighters.",
    weakness:
      "An Archer can reach its high flight path; a Mage’s normal range is insufficient.",
    skills: [impair("harpy-screech", "Disorienting Screech", "attack", -10)],
    effects: [disruption("harpy-road", "trade-route", 25)],
  }),
  define({
    id: "mimic",
    name: "Mimic",
    tier: 2,
    family: "Aberration",
    stats: stats(100, 15, 10, 3, 4, 4),
    habitats: ["silverdeep", "northwatch"],
    remains: "crystal",
    disposition: "Territorial",
    behavior:
      "Waits disguised as a chest and strikes parties that approach its chamber.",
    weakness:
      "Scouting reduces ambush pressure; it cannot follow forest migrations.",
    skills: [
      boost("mimic-maw", "Ravenous Maw", "attack", 15),
      pressure("false-chest", "False Chest", "Archer"),
    ],
  }),
  define({
    id: "grave-ghoul",
    name: "Grave Ghoul",
    tier: 2,
    family: "Undead",
    stats: stats(85, 13, 5, 3, 6, 10),
    habitats: ["northwatch", "silverdeep"],
    element: "Dark",
    grouping: "Small group",
    hazard: 14,
    behavior:
      "Feeds on abandoned bodies and attacks intruders near its feeding grounds.",
    weakness: "Physical protection and Cleanse reduce claw and poison damage.",
    skills: [poison("ghoul-claw", "Septic Claws", 2)],
    effects: [exposure("ghoul-ground", "water-source", 10)],
  }),
  define({
    id: "orc",
    name: "Orc",
    tier: 2,
    family: "Humanoid",
    stats: stats(95, 15, 8, 0, 4, 8),
    habitats: ["mistwood", "west-road", "emberfall"],
    grouping: "Small group",
    behavior: "Uses weapons and coordinated charges to raid supply routes.",
    weakness:
      "A durable front line and ranged support help handle coordinated attacks.",
    skills: [
      boost("orc-charge", "Warband Charge", "attack", 15, "outnumbering"),
    ],
    effects: [disruption("orc-route", "trade-route", 30)],
  }),
  define({
    id: "dunestinger-scorpion",
    name: "Dunestinger Scorpion",
    tier: 2,
    family: "Beast",
    stats: stats(80, 11, 10, 0, 3, 7),
    habitats: ["emberfall", "northwatch"],
    element: "Earth",
    disposition: "Territorial",
    behavior:
      "Burrows under dry ground, then attacks with armored claws and a venomous tail.",
    weakness: "Magic bypasses its shell; a Priest reduces venom damage.",
    skills: [poison("dune-venom", "Dunestinger Venom", 3)],
  }),
  define({
    id: "miregulp-toad",
    name: "Miregulp Toad",
    tier: 2,
    family: "Beast",
    stats: stats(100, 10, 5, 5, 4, 4),
    habitats: ["river", "mistwood"],
    element: "Water",
    disposition: "Territorial",
    behavior:
      "Waits beside wetlands and lashes approaching travelers with its tongue.",
    weakness:
      "Shield Wall counters tongue pressure; its slow movement favors ranged teams.",
    skills: [pressure("mire-tongue", "Grasping Tongue", "Warrior", 2)],
    effects: [disruption("toad-crossing", "trade-route", 15)],
  }),
  define({
    id: "basilisk",
    name: "Basilisk",
    tier: 3,
    family: "Beast",
    stats: stats(170, 22, 15, 18, 12, 10),
    habitats: ["emberfall", "silverdeep"],
    element: "Earth",
    disposition: "Territorial",
    hazard: 16,
    behavior:
      "Guards rocky passages with venom and a gaze that slows approaching enemies.",
    weakness:
      "Cleanse reduces venom; Sanctuary and Unbroken Faith mitigate gaze effects. Its gaze slows the party for the encounter; it does not permanently petrify members.",
    skills: [
      poison("basilisk-venom", "Basilisk Venom", 3),
      impair("basilisk-gaze", "Petrifying Gaze", "speed", -35),
    ],
  }),
  define({
    id: "ruin-golem",
    name: "Ruin Golem",
    tier: 3,
    family: "Construct",
    stats: stats(240, 26, 30, 12, 7, 3),
    habitats: ["silverdeep", "northwatch"],
    element: "Earth",
    disposition: "Defensive",
    remains: "crystal",
    behavior:
      "Activates when intruders cross the boundary of a sealed chamber.",
    weakness:
      "Slow, heavily armored, and less resistant to magic. Forest Tracking counters exposed-core pressure.",
    skills: [
      boost("stone-slam", "Stone Slam", "attack", 10),
      pressure("arcane-core", "Arcane Core", "Archer", 2),
    ],
    effects: [disruption("golem-site", "worksite", 60)],
  }),
  define({
    id: "living-armor",
    name: "Living Armor",
    tier: 3,
    family: "Construct",
    stats: stats(180, 23, 28, 15, 12, 7),
    habitats: ["silverdeep", "northwatch"],
    element: "Arcane",
    disposition: "Defensive",
    remains: "crystal",
    behavior:
      "An empty suit of armor animated by a mana core, guarding abandoned halls.",
    weakness:
      "Magic is more effective than physical attacks against the armor shell.",
    skills: [
      boost("armor-shell", "Hollow Bulwark", "defense", 15),
      boost("armor-core", "Mana Edge", "magic", 10),
    ],
  }),
  define({
    id: "wyvern",
    habitatDescription: "High cliffs and mountain nests beyond Northwatch.",
    name: "Wyvern",
    tier: 4,
    family: "Dragon",
    stats: stats(850, 62, 35, 18, 28, 32),
    habitats: ["northwatch"],
    grouping: "Solitary",
    disposition: "Territorial",
    flying: true,
    distance: 35,
    behavior:
      "A large aerial predator that dives from mountain nests to seize prey.",
    weakness:
      "An experienced ranged team is needed; ordinary melee attacks cannot reach its flight path.",
    skills: [
      boost("wyvern-dive", "Predator Dive", "attack", 20),
      poison("wyvern-tail", "Venomous Tail", 3),
    ],
    effects: [disruption("wyvern-road", "trade-route", 65)],
  }),
  define({
    id: "white-dune-whale",
    habitatDescription: "Deep, loose-soil basins beyond the northern ruins.",
    name: "White Dune Whale",
    tier: 4,
    family: "Beast",
    stats: stats(1600, 58, 40, 0, 22, 4),
    habitats: ["northwatch"],
    element: "Earth",
    disposition: "Passive",
    behavior:
      "A pale land whale that moves through deep loose soil along ancient migration routes.",
    weakness:
      "Usually passive. Observe or divert its route when possible; fighting its massive body demands an experienced team.",
    skills: [
      boost("whale-tremor", "Earth Tremor", "attack", 15),
      boost("whale-hide", "Colossal Hide", "defense", 15),
    ],
    effects: [
      disruption("whale-route", "trade-route", 70),
      disruption("whale-mine", "worksite", 65),
    ],
    traits: ["Land-dwelling", "Seasonal migrant", "Usually passive"],
  }),
  define({
    id: "death-knight",
    name: "Death Knight",
    tier: 4,
    family: "Undead",
    stats: stats(780, 58, 42, 48, 35, 22),
    habitats: ["northwatch", "silverdeep"],
    element: "Dark",
    remains: "crystal",
    behavior:
      "An undead knight wielding cursed steel and magic, leading lesser undead into battle.",
    weakness:
      "A balanced veteran team needs both Defense and Resistance. Sanctuary mitigates dread; Undead Bane improves damage against undead.",
    skills: [
      boost("death-blade", "Cursed Blade", "magic", 15),
      impair("death-dread", "Dread Aura", "attack", -20),
    ],
  }),
  define({
    id: "ember-dragon",
    habitatDescription: "Remote mountain ranges beyond Northwatch.",
    name: "Ember Dragon",
    tier: 5,
    family: "Dragon",
    stats: stats(4200, 180, 85, 150, 75, 50),
    habitats: ["northwatch"],
    element: "Fire",
    disposition: "Territorial",
    flying: true,
    distance: 40,
    behavior:
      "An ancient fire dragon whose hunting territory can encompass entire valleys.",
    weakness:
      "A calamity-class opponent for highly developed teams. Requires reliable long-range attacks, strong defenses, and healing.",
    skills: [
      boost("dragon-breath", "Ember Breath", "magic", 20),
      boost("dragon-scale", "Ancient Scales", "defense", 20),
      impair("dragon-roar", "Calamity Roar", "attack", -20),
    ],
    effects: [
      disruption("dragon-fields", "farmland", 80),
      disruption("dragon-road", "trade-route", 85),
    ],
  }),
];
