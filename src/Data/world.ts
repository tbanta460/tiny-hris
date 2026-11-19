import { profileFor, siteCapacity, siteKey } from "./monsterAttack";
import { forestPenalties, forestZones } from "./forests";
import type { AttackRegion } from "@/Types/monsterAttack";
import type { CommunityArea, GuildState, WorldState } from "@/Types/guild";

export const needLabels: Record<CommunityArea, string> = {
  food: "Pangan & Air",
  health: "Kesehatan",
  safety: "Keamanan",
  access: "Akses & Distribusi",
  livelihood: "Penghidupan",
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
      "Ibu kota lembah Valenwood di sisi timur Sungai Barat, tempat berdirinya Silverbranch.",
    population: 12000,
    role: "Pusat perdagangan, pertahanan, pendidikan, dan penyembuhan",
    production: ["Peralatan", "Ramuan", "Jasa perdagangan"],
    dependencies: [
      "Gandum Alderfall",
      "Air Sungai Barat",
      "Jembatan Willowmere",
    ],
    strategic: "Gerbang Barat mengatur arus pasokan utama menuju ibu kota.",
    weights: { food: 30, health: 75, safety: 70, access: 50, livelihood: 60 },
    baseline: { food: 92, health: 94, safety: 96, access: 94, livelihood: 94 },
    sites: [
      {
        id: "food-storehouse",
        name: "Gudang Pangan Aurelia",
        purpose: "Penyimpanan cadangan pangan ibu kota",
      },
      {
        id: "guildhall",
        name: "Balai Silverbranch",
        purpose: "Pengelolaan guild dan penerimaan surat",
      },
      {
        id: "square",
        name: "Alun-alun",
        purpose: "Pertemuan warga dan pengumuman kerajaan",
      },
      {
        id: "market",
        name: "Pasar Aurelia",
        purpose: "Perdagangan pangan dan perlengkapan",
      },
      {
        id: "alley",
        name: "Gang Lentera",
        purpose: "Permukiman padat dan jalan kecil",
      },
      {
        id: "west-gate",
        name: "Gerbang Barat",
        purpose: "Pintu pasokan dari desa",
      },
      {
        id: "east-gate",
        name: "Gerbang Timur",
        purpose: "Jalur ke kawasan timur",
      },
      {
        id: "palace",
        name: "Kawasan Istana",
        purpose: "Pemerintahan dan garnisun",
      },
      {
        id: "academy",
        name: "Akademi Solmere",
        purpose: "Pendidikan dan penelitian",
      },
      {
        id: "healer",
        name: "Balai Whitehaven",
        purpose: "Perawatan warga dan petualang",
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
      "Desa lumbung di tepi Hutan Mistwood, sebelah barat Aurelia. Saluran dari Sungai Barat mengairi ladang gandum yang menyuplai ibu kota.",
    population: 900,
    role: "Pemasok pangan pokok",
    production: ["Gandum", "Ternak", "Sayuran"],
    dependencies: ["Sungai Barat", "Jalan Barat"],
    strategic:
      "Panen desa kecil ini menopang sebagian besar pasokan gandum lembah.",
    weights: { food: 50, health: 10, safety: 10, access: 20, livelihood: 20 },
    baseline: { food: 95, health: 92, safety: 94, access: 92, livelihood: 92 },
    sites: [
      {
        id: "village-square",
        name: "Pusat Desa",
        purpose: "Pertemuan petani dan pos bantuan",
      },
      { id: "west-fields", name: "Ladang Barat", purpose: "Produksi gandum" },
      { id: "granary", name: "Lumbung", purpose: "Cadangan pangan" },
      { id: "well", name: "Sumur Desa", purpose: "Air rumah tangga" },
      {
        id: "village-gate",
        name: "Jalan Masuk",
        purpose: "Pengiriman hasil panen",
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
      "Desa di tepi barat Sungai Barat, sebelah selatan Aurelia. Pedagang mengikuti jalan tepian menuju Jembatan Willowmere untuk menyeberang ke ibu kota.",
    population: 1700,
    role: "Penghubung perdagangan sungai",
    production: ["Ikan", "Kayu", "Jasa angkut"],
    dependencies: ["Jembatan Willowmere", "Sungai Barat"],
    strategic: "Penyeberangan mengatur arus gerobak dan pengiriman antardesa.",
    weights: { food: 20, health: 15, safety: 20, access: 30, livelihood: 20 },
    baseline: { food: 92, health: 93, safety: 95, access: 96, livelihood: 93 },
    sites: [
      {
        id: "fish-market",
        name: "Pasar Ikan",
        purpose: "Pasokan pangan dan perdagangan hasil sungai",
      },
      {
        id: "storehouse",
        name: "Gudang Willowmere",
        purpose: "Cadangan pangan desa",
      },
      {
        id: "willow-square",
        name: "Pusat Desa",
        purpose: "Pasar kecil dan rumah penduduk",
      },
      {
        id: "riverside",
        name: "Permukiman Tepi Sungai",
        purpose: "Tempat tinggal warga hilir",
      },
      {
        id: "water-intake",
        name: "Tempat Pengambilan Air",
        purpose: "Pasokan air warga",
      },
      {
        id: "watchpost",
        name: "Pos Penjaga",
        purpose: "Pengawasan penyeberangan",
      },
    ],
  },
  {
    id: "bridge",
    name: "Jembatan Willowmere",
    kind: "bridge",
    initial: true,
    position: [48, 64],
    description:
      "Jembatan di utara Willowmere yang menghubungkan jalan desa di tepi barat dengan jalur Aurelia di tepi timur Sungai Barat.",
    role: "Penyeberangan utama",
    production: [],
    dependencies: ["Tukang Willowmere"],
    strategic: "Menyalurkan 70% arus gerobak pada rute Willowmere–Aurelia.",
    connects: ["willowmere", "aurelia", "west-road", "river"],
    traffic: 70,
    alternative:
      "Jalur Hutan Mistwood menghubungkan desa-desa di sisi barat; perjalanan ke Aurelia tetap memerlukan jembatan.",
    sites: [],
  },
  {
    id: "mistwood",
    name: "Hutan Mistwood",
    kind: "forest",
    initial: true,
    position: [14, 39],
    description: "Hutan Barat, sumber herba dan tempat hidup kawanan monster.",
    role: "Habitat dan sumber bahan",
    production: ["Moonleaf", "Kayu", "Hasil buruan"],
    dependencies: ["Jalur pengintai"],
    strategic: "Terhubung langsung ke Ladang Barat Alderfall.",
    connects: ["alderfall", "west-road"],
    habitat: ["thorn-wolf", "stone-boar", "spore-moth"],
    sites: [],
  },
  {
    id: "west-road",
    name: "Jalan Barat",
    kind: "road",
    initial: true,
    position: [41, 49],
    description:
      "Jalan gerobak dari lumbung Alderfall menyusuri sisi barat sungai, lalu melewati Jembatan Willowmere menuju Gerbang Barat Aurelia.",
    role: "Distribusi pangan",
    production: [],
    dependencies: ["Keamanan sepanjang jalan"],
    strategic: "Membawa 80% kiriman gandum Alderfall.",
    connects: ["alderfall", "bridge"],
    traffic: 80,
    alternative: "Jalur tepi hutan · arus terbatas",
    habitat: ["goblin-scout", "thorn-wolf"],
    sites: [],
  },
  {
    id: "river",
    name: "Tepian Sungai Barat",
    kind: "river",
    initial: true,
    position: [48.5, 78],
    description:
      "Tempat pengambilan air di tepi timur sungai, di selatan jembatan. Sungai Barat berhulu di pegunungan utara, mengalir di barat Aurelia, lalu menuju Willowmere di hilir. Saluran cabangnya mengairi Alderfall.",
    role: "Air dan irigasi",
    production: ["Air", "Ikan"],
    dependencies: ["Kebersihan hulu"],
    strategic:
      "Pencemaran hulu dapat mencapai permukiman yang mengambil air di hilir.",
    connects: ["alderfall", "aurelia", "willowmere"],
    habitat: ["marsh-slime"],
    sites: [],
  },
  {
    id: "emberfall",
    name: "Tambang Emberfall",
    kind: "site",
    initial: true,
    position: [77, 49],
    description: "Tambang bijih yang menyuplai bengkel Ironroot di Aurelia.",
    role: "Bahan perlengkapan",
    production: ["Bijih besi"],
    dependencies: ["Pintu tambang yang aman"],
    strategic: "Pasokan bengkel guild bergantung pada pengiriman bijih.",
    connects: ["aurelia"],
    habitat: ["stone-boar"],
    sites: [],
  },
  {
    id: "silverdeep",
    name: "Celah Silverdeep",
    kind: "site",
    initial: true,
    position: [82, 73],
    description:
      "Dungeon sepuluh lantai di bawah reruntuhan Silverdeep. Setiap lantai dijaga monster dan seorang penjaga.",
    role: "Eksplorasi dungeon",
    production: ["Kristal"],
    dependencies: ["Jalur pengintai"],
    strategic:
      "Kalahkan bos untuk membuka lantai berikutnya. Relik yang ditemukan dapat dibagikan kepada anggota ekspedisi.",
    connects: ["aurelia"],
    habitat: ["ruin-golem"],
    sites: [],
  },
  {
    id: "northwatch",
    name: "Menara Northwatch",
    kind: "site",
    initial: false,
    position: [59, 15],
    description: "Menara tua yang disebut dalam surat kerajaan.",
    role: "Lokasi penyelidikan kerajaan",
    production: [],
    dependencies: ["Jalan utara"],
    strategic: "Petunjuk segel utara.",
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
      "Desa di balik jalur utara, tempat arsip lama kerajaan disimpan.",
    population: 1300,
    role: "Desa arsip dan penghasil tanaman obat",
    production: ["Herba", "Pengetahuan"],
    dependencies: ["Jalan Utara", "Kiriman peralatan"],
    strategic: "Penghubung menuju wilayah berikutnya.",
    weights: { food: 15, health: 12, safety: 12, access: 15, livelihood: 15 },
    baseline: { food: 88, health: 92, safety: 89, access: 85, livelihood: 88 },
    connects: ["northwatch"],
    sites: [
      {
        id: "archives",
        name: "Arsip Eldergrove",
        purpose: "Catatan kerajaan dan penelitian segel",
      },
      {
        id: "herb-gardens",
        name: "Kebun Herba",
        purpose: "Produksi tanaman obat",
      },
    ],
  },
];

export const locationKinds = {
  capital: "Ibu kota",
  village: "Desa",
  bridge: "Jembatan",
  forest: "Hutan",
  road: "Jalan",
  river: "Sungai",
  site: "Lokasi khusus",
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

export function localScores(state: GuildState, id: string): Scores | null {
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
      return "Aktivitas di hutan sekitar dibatasi. Jalur bantuan pemadaman tetap tersedia.";
    if (state.forests.zones[zone.id].damage > 0)
      return "Akses dan hasil hutan sekitar masih dalam pemulihan.";
  }
  if (state.simulationMode === "foundation")
    return id === "river"
      ? "Titik pengambilan air dapat diakses"
      : "Jalur dan lokasi dapat diakses";
  if (id === "bridge")
    return complete(state, "willowmere-bridge")
      ? "Lintasan sementara dibuka"
      : "Rusak · gerobak harus memutar";
  if (id === "river")
    return state.westernArc.riverDay === null
      ? "Sumber air dapat digunakan"
      : "Tercemar · pengambilan air dibatasi";
  if (id === "west-road")
    return state.westernArc.phase === "gate"
      ? "Gerbang ditutup · distribusi terganggu"
      : "Rute distribusi terbuka";
  if (id === "emberfall")
    return complete(state, "mine")
      ? "Pekerja kembali masuk"
      : "Pintu tambang terhalang monster";
  return "Dapat dijangkau";
}
