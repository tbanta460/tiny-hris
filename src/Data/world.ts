import { profileFor, siteCapacity, siteKey } from "./monsterAttack";
import { forestPenalties, forestZones } from "./forests";
import type { AttackRegion } from "@/Types/monsterAttack";
import type { CommunityArea, GuildState, WorldState } from "@/Types/guild";

export const needLabels: Record<CommunityArea, string> = {
  food: "Food & Water",
  health: "Health",
  safety: "Safety",
  access: "Access & Distribution",
  livelihood: "Livelihood",
};
export const needKeys = Object.keys(needLabels) as CommunityArea[];
type Scores = Record<CommunityArea, number>;

export interface WorldLocation {
  id: string;
  name: string;
  kind: "capital" | "village" | "bridge" | "forest" | "road" | "river" | "site";
  description: string;
  population?: number;
  role: string;
  production: string[];
  dependencies: string[];
  strategic: string;
  sites: {
    id: string;
    name: string;
    purpose: string;
  }[];
  weights?: Scores;
  baseline?: Scores;
  connects?: string[];
  traffic?: number;
  alternative?: string;
  habitat?: string[];
  position: [number, number];
  initial: boolean;
}

export const worldLocations: WorldLocation[] = [
  {
    id: "aurelia",
    name: "Aurelia",
    kind: "capital",
    initial: true,
    position: [56, 40],
    description:
      "The capital of Valenwood valley, east of the West River and home to Silverbranch.",
    population: 12000,
    role: "Trade, defense, education, and healing hub",
    production: ["Equipment", "Remedies", "Trade services"],
    dependencies: ["Alderfall wheat", "West River water", "Willowmere Bridge"],
    strategic: "The West Gate regulates the capital’s main supply route.",
    weights: { food: 30, health: 75, safety: 70, access: 50, livelihood: 60 },
    baseline: { food: 92, health: 94, safety: 96, access: 94, livelihood: 94 },
    sites: [
      {
        id: "food-storehouse",
        name: "Aurelia Food Storehouse",
        purpose: "Capital food reserves",
      },
      {
        id: "guildhall",
        name: "Silverbranch Hall",
        purpose: "Guild management and incoming letters",
      },
      {
        id: "square",
        name: "Town Square",
        purpose: "Public gatherings and royal announcements",
      },
      {
        id: "market",
        name: "Aurelia Market",
        purpose: "Food and equipment trade",
      },
      {
        id: "alley",
        name: "Lantern Alley",
        purpose: "Dense housing and narrow streets",
      },
      {
        id: "west-gate",
        name: "West Gate",
        purpose: "Village supply entrance",
      },
      {
        id: "east-gate",
        name: "East Gate",
        purpose: "Route to the eastern district",
      },
      {
        id: "palace",
        name: "Palace District",
        purpose: "Government and garrison",
      },
      {
        id: "academy",
        name: "Solmere Academy",
        purpose: "Education and research",
      },
      {
        id: "healer",
        name: "Whitehaven Infirmary",
        purpose: "Care for residents and adventurers",
      },
    ],
  },
  {
    id: "alderfall",
    name: "Alderfall",
    kind: "village",
    initial: true,
    position: [29, 54],
    description:
      "A farming village beside Mistwood Forest, west of Aurelia. Channels from the West River irrigate wheat fields that supply the capital.",
    population: 900,
    role: "Staple food supplier",
    production: ["Wheat", "Livestock", "Vegetables"],
    dependencies: ["West River", "West Road"],
    strategic:
      "This small village’s harvest supplies much of the valley’s wheat.",
    weights: { food: 50, health: 10, safety: 10, access: 20, livelihood: 20 },
    baseline: { food: 95, health: 92, safety: 94, access: 92, livelihood: 92 },
    sites: [
      {
        id: "village-square",
        name: "Village Square",
        purpose: "Farmers’ meeting place and aid post",
      },
      {
        id: "west-fields",
        name: "Western Fields",
        purpose: "Wheat production",
      },
      { id: "granary", name: "Granary", purpose: "Food reserves" },
      { id: "well", name: "Village Well", purpose: "Household water" },
      {
        id: "village-gate",
        name: "Village Entrance",
        purpose: "Harvest shipments",
      },
    ],
  },
  {
    id: "willowmere",
    name: "Willowmere",
    kind: "village",
    initial: true,
    position: [39, 83],
    description:
      "A village on the West River’s western bank, south of Aurelia. Merchants follow the riverside road to Willowmere Bridge to reach the capital.",
    population: 1700,
    role: "River trade connection",
    production: ["Fish", "Timber", "Hauling services"],
    dependencies: ["Willowmere Bridge", "West River"],
    strategic: "The crossing regulates carts and deliveries between villages.",
    weights: { food: 20, health: 15, safety: 20, access: 30, livelihood: 20 },
    baseline: { food: 92, health: 93, safety: 95, access: 96, livelihood: 93 },
    sites: [
      {
        id: "fish-market",
        name: "Fish Market",
        purpose: "Food supply and river trade",
      },
      {
        id: "storehouse",
        name: "Willowmere Storehouse",
        purpose: "Village food reserves",
      },
      {
        id: "willow-square",
        name: "Village Square",
        purpose: "Small market and homes",
      },
      {
        id: "riverside",
        name: "Riverside Homes",
        purpose: "Homes of downstream residents",
      },
      {
        id: "water-intake",
        name: "Water Intake",
        purpose: "Community water supply",
      },
      {
        id: "watchpost",
        name: "Watchpost",
        purpose: "Crossing surveillance",
      },
    ],
  },
  {
    id: "bridge",
    name: "Willowmere Bridge",
    kind: "bridge",
    initial: true,
    position: [48, 64],
    description:
      "A bridge north of Willowmere connecting the western village road with Aurelia’s route on the West River’s eastern bank.",
    role: "Main crossing",
    production: [],
    dependencies: ["Willowmere Builders"],
    strategic: "Carries 70% of cart traffic on the Willowmere–Aurelia route.",
    connects: ["willowmere", "aurelia", "west-road", "river"],
    traffic: 70,
    alternative:
      "The Mistwood trail connects western villages; travel to Aurelia still requires the bridge.",
    sites: [],
  },
  {
    id: "mistwood",
    name: "Mistwood Forest",
    kind: "forest",
    initial: true,
    position: [14, 39],
    description:
      "Western woodland providing herbs and habitat for monster groups.",
    role: "Habitat and material source",
    production: ["Moonleaf", "Timber", "Game meat"],
    dependencies: ["Scout trail"],
    strategic: "Directly connected to Alderfall’s Western Fields.",
    connects: ["alderfall", "west-road"],
    habitat: ["thorn-wolf", "stone-boar", "spore-moth"],
    sites: [],
  },
  {
    id: "west-road",
    name: "West Road",
    kind: "road",
    initial: true,
    position: [41, 49],
    description:
      "A cart road from Alderfall’s granaries follows the western riverbank, crosses Willowmere Bridge, and reaches Aurelia’s West Gate.",
    role: "Food distribution",
    production: [],
    dependencies: ["Road safety"],
    strategic: "Carries 80% of Alderfall’s wheat shipments.",
    connects: ["alderfall", "bridge"],
    traffic: 80,
    alternative: "Forest-edge trail · limited traffic",
    habitat: ["goblin-scout", "thorn-wolf"],
    sites: [],
  },
  {
    id: "river",
    name: "West Riverbank",
    kind: "river",
    initial: true,
    position: [48.5, 78],
    description:
      "A water collection site on the eastern bank, south of the bridge. The West River rises in the northern mountains, passes west of Aurelia, and flows downstream toward Willowmere. A branch channel irrigates Alderfall.",
    role: "Water and irrigation",
    production: ["Water", "Fish"],
    dependencies: ["Upstream water quality"],
    strategic:
      "Upstream contamination can reach settlements drawing water downstream.",
    connects: ["alderfall", "aurelia", "willowmere"],
    habitat: ["marsh-slime"],
    sites: [],
  },
  {
    id: "emberfall",
    name: "Emberfall Mine",
    kind: "site",
    initial: true,
    position: [77, 49],
    description: "An ore mine supplying Ironroot Forge in Aurelia.",
    role: "Equipment materials",
    production: ["Iron ore"],
    dependencies: ["Safe mine entrance"],
    strategic: "The guild forge’s supplies depend on ore shipments.",
    connects: ["aurelia"],
    habitat: ["stone-boar"],
    sites: [],
  },
  {
    id: "silverdeep",
    name: "Silverdeep Rift",
    kind: "site",
    initial: true,
    position: [82, 73],
    description:
      "A ten-floor dungeon beneath Silverdeep’s ruins. Each floor houses monsters and a guardian.",
    role: "Dungeon exploration",
    production: ["Crystal"],
    dependencies: ["Scout trail"],
    strategic:
      "Defeat each boss to unlock the next floor. Found relics can be allocated to expedition members.",
    connects: ["aurelia"],
    habitat: ["ruin-golem"],
    sites: [],
  },
  {
    id: "northwatch",
    name: "Northwatch Tower",
    kind: "site",
    initial: false,
    position: [59, 15],
    description: "An old tower mentioned in the royal letter.",
    role: "Royal investigation site",
    production: [],
    dependencies: ["Northern road"],
    strategic: "Clues to the northern seal.",
    connects: ["aurelia"],
    habitat: ["ruin-golem"],
    sites: [],
  },
  {
    id: "eldergrove",
    name: "Eldergrove",
    kind: "village",
    initial: false,
    position: [84, 19],
    description:
      "A village beyond the northern route, home to the kingdom’s ancient archives.",
    population: 1300,
    role: "Archive village and medicinal crop supplier",
    production: ["Herbs", "Knowledge"],
    dependencies: ["North Road", "Equipment deliveries"],
    strategic: "Connection to the next region.",
    weights: { food: 15, health: 12, safety: 12, access: 15, livelihood: 15 },
    baseline: { food: 88, health: 92, safety: 89, access: 85, livelihood: 88 },
    connects: ["northwatch"],
    sites: [
      {
        id: "archives",
        name: "Eldergrove Archives",
        purpose: "Royal records and seal research",
      },
      {
        id: "herb-gardens",
        name: "Herb Garden",
        purpose: "Medicinal crop production",
      },
    ],
  },
];

export const locationKinds = {
  capital: "Capital",
  village: "Village",
  bridge: "Bridge",
  forest: "Forest",
  road: "Road",
  river: "River",
  site: "Special site",
};
export const locationById = (id: string) =>
  worldLocations.find((entry) => entry.id === id);
export function initialWorld(day: number): WorldState {
  return {
    version: 1,
    discovered: Object.fromEntries(
      worldLocations
        .filter((entry) => entry.initial)
        .map((entry) => [entry.id, day]),
    ),
    serviceAreas: ["aurelia", "alderfall", "willowmere"],
    incidents: [],
    remains: [],
    prosperity: { aurelia: 90, alderfall: 84, willowmere: 86, eldergrove: 82 },
  };
}
const clamp = (value: number) => Math.max(0, Math.min(100, value));
const complete = (state: GuildState, id: string) =>
  state.requests.some(
    (request) => request.id === id && request.status === "completed",
  );

export function localScores(
  state: GuildState,
  id: string,
  ignoreDistress = false,
): Scores | null {
  const place = locationById(id);
  if (!place?.baseline) return null;
  const scores = { ...place.baseline };
  if (state.simulationMode !== "foundation") {
    const bridgeFixed = complete(state, "willowmere-bridge");
    if (id === "alderfall") {
      scores.food = Math.min(scores.food, state.community.grainDays * 10);
      if (state.community.grainDays === 0) {
        scores.health -= 22;
        scores.livelihood -= 25;
      }
      if (state.westernArc.phase === "village") {
        scores.safety -= 35;
        scores.livelihood -= 28;
      }
    }
    if (id === "aurelia") {
      if (state.westernArc.phase === "gate") {
        scores.safety -= 28;
        scores.access -= 30;
        scores.health -= 8;
      }
      if (state.community.grainDays < 3) scores.food -= 12;
      if (!complete(state, "mine")) scores.livelihood -= 15;
    }
    if (
      state.westernArc.riverDay !== null &&
      ["aurelia", "willowmere"].includes(id)
    )
      scores.food -= id === "willowmere" ? 32 : 14;
    if (id === "willowmere" && state.westernArc.outbreakDay !== null)
      scores.health -= state.westernArc.outbreakLinked ? 35 : 18;
    if (!bridgeFixed && id === "willowmere") {
      scores.access -= 45;
      scores.livelihood -= 15;
    }
    if (!bridgeFixed && id === "aurelia") scores.access -= 12;
  }
  if (state.eventSystem && profileFor(id)) {
    const system = state.eventSystem;
    const profile = profileFor(id)!;
    const sites = Object.entries(system.sites)
      .filter(([key]) => key.startsWith(id + "/"))
      .map(([, site]) => site);
    const occupied = sites.filter((site) => site.occupiedBy).length;
    const damage =
      sites.reduce((sum, site) => sum + site.damage, 0) /
      Math.max(place.sites.length, 1);
    const supplies = system.supplies[id as AttackRegion];
    scores.food = Math.min(scores.food, supplies.foodScore);
    scores.safety -= occupied * 15 + damage * 0.3;
    scores.access -=
      (1 - siteCapacity(system.sites[siteKey(id, profile.accessSite)])) * 65;
    scores.health -= supplies.shortageDays * 5;
    scores.livelihood -=
      occupied * 8 + damage * 0.4 + supplies.shortageDays * 3;
  }
  for (const outbreak of state.epidemics?.outbreaks ?? []) {
    if (outbreak.regionId !== id || outbreak.status === "resolved") continue;
    const exposed = outbreak.waterUntil < state.day;
    scores.health -=
      outbreak.illness * 0.75 + (exposed ? outbreak.contamination * 0.1 : 0);
    scores.food -= exposed ? outbreak.contamination * 0.2 : 0;
    scores.access -= outbreak.illness * 0.2;
    scores.livelihood -= outbreak.illness * 0.45;
  }
  const forestImpact = forestPenalties(state, id);
  scores.health -= forestImpact.health;
  scores.access -= forestImpact.access;
  scores.livelihood -= forestImpact.livelihood;
  for (const incident of state.eventSystem ? [] : state.world.incidents) {
    if (incident.locationId !== id || incident.resolvedDay !== undefined)
      continue;
    if (incident.kind === "assault") {
      scores.safety -= incident.severity;
      scores.health -= incident.severity * 0.25;
      scores.livelihood -= incident.severity * 0.5;
      if (place.weights && place.weights.access >= 15)
        scores.access -= incident.severity * 0.6;
    } else {
      scores.health -= incident.severity;
      if (incident.kind === "poison") scores.food -= incident.severity * 0.6;
    }
  }
  if (!ignoreDistress) {
    const pressure = state.world.distress?.[id] ?? 0;
    scores.food -= pressure * 0.4;
    scores.health -= pressure * 0.5;
    scores.safety -= pressure;
    scores.access -= pressure * 0.9;
    scores.livelihood -= pressure;
  }
  return Object.fromEntries(
    needKeys.map((key) => [key, Math.round(clamp(scores[key]) * 10) / 10]),
  ) as Scores;
}

export function regionalScores(state: GuildState): Scores {
  const covered = worldLocations.filter(
    (entry) => entry.weights && state.world.serviceAreas.includes(entry.id),
  );
  return Object.fromEntries(
    needKeys.map((key) => {
      const total = covered.reduce(
        (sum, place) => sum + place.weights![key],
        0,
      );
      const value = covered.reduce(
        (sum, place) =>
          sum + localScores(state, place.id)![key] * place.weights![key],
        0,
      );
      return [key, total ? Math.round((value / total) * 10) / 10 : 0];
    }),
  ) as Scores;
}

export function prosperity(state: GuildState, id: string) {
  return state.world.prosperity[id] ?? null;
}

export function infrastructureState(state: GuildState, id: string) {
  const zone = forestZones.find((zone) => zone.locationId === id);
  if (zone && state.forests) {
    const active = state.forests.fires.find(
      (fire) =>
        fire.zoneId === zone.id &&
        ["burning", "contained"].includes(fire.status),
    );
    if (active)
      return "Nearby forest activities are restricted. Firefighting assistance routes remain open.";
    if (state.forests.zones[zone.id].damage > 0)
      return "Nearby forest access and production are still recovering.";
  }
  if (state.simulationMode === "foundation")
    return id === "river"
      ? "Water collection site accessible"
      : "Routes and sites accessible";
  if (id === "bridge")
    return complete(state, "willowmere-bridge")
      ? "Temporary crossing open"
      : "Damaged · carts must detour";
  if (id === "river")
    return state.westernArc.riverDay === null
      ? "Water source usable"
      : "Contaminated · water collection restricted";
  if (id === "west-road")
    return state.westernArc.phase === "gate"
      ? "Gate closed · distribution disrupted"
      : "Distribution route open";
  if (id === "emberfall")
    return complete(state, "mine")
      ? "Workers returning"
      : "Mine entrance blocked by monsters";
  return "Accessible";
}
