import { regionalScores } from "@/Data/world";
import { Cross, Pickaxe, Shield, Signpost, Wheat } from "lucide-react";
import { requestPriority, type CommunityPriority } from "@/Data/community";
import type { GuildState } from "@/Types/guild";

export const communityAreas = {
  food: {
    label: "Pangan & Air",
    icon: Wheat,
    x: 35,
    y: 61,
    place: "Alderfall",
  },
  health: {
    label: "Kesehatan",
    icon: Cross,
    x: 74,
    y: 71,
    place: "Whitehaven",
  },
  safety: {
    label: "Keamanan",
    icon: Shield,
    x: 28,
    y: 32,
    place: "Willowmere",
  },
  access: {
    label: "Akses & Distribusi",
    icon: Signpost,
    x: 53,
    y: 55,
    place: "Jalur Dagang",
  },
  livelihood: {
    label: "Penghidupan",
    icon: Pickaxe,
    x: 72,
    y: 32,
    place: "Emberfall",
  },
} as const;

export type Area = keyof typeof communityAreas;

type CommunityCase = {
  priority: CommunityPriority | null;
  trend: string;
  condition: string;
  requestIds: string[];
};

export function readCommunityCases(
  state: GuildState,
): Record<Area, CommunityCase> {
  if (state.simulationMode === "foundation") {
    const scores = regionalScores(state);
    const current = (area: Area): CommunityCase => ({
      priority: null,
      trend: scores[area] >= 75 ? "Stabil" : "Perlu ditinjau",
      condition:
        scores[area] >= 75
          ? "Kondisi wilayah normal"
          : "Periksa kabar wilayah dan penugasan terkait",
      requestIds: [],
    });
    return {
      food: current("food"),
      health: current("health"),
      safety: current("safety"),
      access: current("access"),
      livelihood: current("livelihood"),
    };
  }
  const { grainDays } = state.community;
  const { phase, riverDay, outbreakDay, outbreakLinked } = state.westernArc;
  const done = (id: string) =>
    state.requests.some(
      (request) => request.id === id && request.status === "completed",
    );
  const bridgeOpen = done("willowmere-bridge");
  const mineOpen = done("mine");
  const supplied = done("herbs");
  const replanted = done("alderfall-replant");
  const foodJob = state.requests.find(
    (request) => request.id === "alderfall-fields",
  );
  return {
    food: {
      priority:
        riverDay !== null
          ? 3
          : replanted && grainDays >= 7
            ? null
            : foodJob
              ? requestPriority(foodJob, state)
              : 2,
      trend:
        riverDay !== null
          ? "Air tercemar"
          : grainDays === 0
            ? "Cadangan habis"
            : replanted
              ? "Memulih"
              : "Pangan terbatas",
      condition: `Cadangan gandum ${grainDays} hari${riverDay === null ? "" : " · Sungai Barat tercemar"}`,
      requestIds: [
        "alderfall-fields",
        "alderfall-replant",
        "alderfall-relief",
        "caravan",
        "west-river",
      ],
    },
    health: {
      priority:
        outbreakDay !== null && outbreakLinked
          ? 3
          : outbreakDay !== null || grainDays === 0
            ? 2
            : supplied
              ? null
              : 1,
      trend:
        outbreakDay !== null
          ? outbreakLinked
            ? "Wabah memburuk"
            : "Demam rawa"
          : grainDays === 0
            ? "Risiko gizi"
            : supplied
              ? "Terkendali"
              : "Bantuan berjalan",
      condition:
        outbreakDay !== null
          ? "Tabib menangani warga hilir"
          : grainDays === 0
            ? "Warga Alderfall kekurangan pangan"
            : supplied
              ? "Moonleaf tersedia"
              : "Moonleaf terbatas",
      requestIds: [
        "herbs",
        "west-outbreak",
        "west-river-outbreak",
        "west-river",
        ...(grainDays === 0 ? ["alderfall-relief"] : []),
      ],
    },
    safety: {
      priority:
        phase === "gate" ? 3 : phase === "village" || !bridgeOpen ? 2 : null,
      trend:
        phase === "gate"
          ? "Gerbang terancam"
          : phase === "village"
            ? "Ladang diserang"
            : bridgeOpen
              ? "Stabil"
              : "Terganggu",
      condition:
        phase === "gate"
          ? "Gerbang Barat ditutup"
          : phase === "village"
            ? "Kawanan masih di Alderfall"
            : bridgeOpen
              ? "Penyeberangan aman"
              : "Jembatan Willowmere tertutup",
      requestIds: ["alderfall-fields", "west-gate", "willowmere-bridge"],
    },
    access: {
      priority: phase === "gate" ? 3 : bridgeOpen ? null : 2,
      trend:
        phase === "gate"
          ? "Rute ibu kota ditutup"
          : bridgeOpen
            ? "Lintasan dibuka"
            : "Terganggu",
      condition:
        phase === "gate"
          ? "Gerobak dialihkan dari gerbang barat"
          : bridgeOpen
            ? "Lintasan Willowmere dibuka"
            : "Karavan memutar lewat hutan",
      requestIds: [
        "caravan",
        "alderfall-relief",
        "willowmere-bridge",
        "west-gate",
      ],
    },
    livelihood: {
      priority: mineOpen ? null : 2,
      trend: mineOpen ? "Pulih" : "Terganggu",
      condition: mineOpen ? "Pintu tambang aman" : "Pekerja belum bisa masuk",
      requestIds: ["mine"],
    },
  };
}
