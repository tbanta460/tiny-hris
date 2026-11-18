import type { GuildRequest, GuildState, Institution } from "@/Types/guild";
import { isEventWork } from "./memberProgression";

export const relationTiers = [
  { min: 0, max: 24, label: "Renggang", pricePercent: 130, extraDays: 2 },
  { min: 25, max: 49, label: "Kurang baik", pricePercent: 115, extraDays: 1 },
  { min: 50, max: 74, label: "Netral", pricePercent: 100, extraDays: 0 },
  { min: 75, max: 100, label: "Baik", pricePercent: 85, extraDays: -1 },
] as const;
export const relationTier = (value: number) =>
  relationTiers.find((tier) => Math.max(0, Math.min(100, value)) <= tier.max)!;
export function institutionQuote(
  institution: Institution,
  baseCost = institution.price,
  baseDays = institution.duration,
) {
  const tier = relationTier(institution.relationship);
  return {
    baseCost,
    baseDays,
    cost: Math.ceil((baseCost * tier.pricePercent) / 100),
    days: Math.max(1, baseDays + tier.extraDays),
    tier,
  };
}
export function requestInstitution(
  state: Pick<GuildState, "institutions">,
  request: GuildRequest,
) {
  if (isEventWork(request)) return undefined;
  return state.institutions.find(
    (institution) => institution.id === request.institutionId,
  );
}
export const RELATION_SUCCESS = 8;
export const RELATION_FAILURE = -2;
export const INSTITUTION_OFFER_DELAY = 5;

export function institutionJob(
  institution: Institution,
  day: number,
): GuildRequest {
  const detail = {
    academy: {
      title: "Salin catatan rune di Arsip Aurelia",
      location: "Aurelia",
      locationId: "aurelia",
      kind: "exploration" as const,
      description:
        "Solmere membutuhkan salinan catatan rune untuk bahan pelajaran para murid.",
      reward: 220,
      cost: 15,
      duration: 1,
      traits: ["Pengamatan", "Pengetahuan"],
    },
    healing: {
      title: "Kumpulkan herba untuk persediaan Whitehaven",
      location: "Hutan Mistwood",
      locationId: "mistwood",
      kind: "gathering" as const,
      description:
        "Persediaan rutin balai perlu dilengkapi. Cari dan kumpulkan herba yang ditandai para tabib.",
      reward: 340,
      cost: 25,
      duration: 5,
      traits: ["Pengamatan", "Pengetahuan herba"],
    },
    forge: {
      title: "Periksa jalur angkut Ironroot",
      location: "Jembatan Willowmere",
      locationId: "bridge",
      kind: "escort" as const,
      description:
        "Bengkel meminta pemeriksaan rutin jalur angkut sebelum pengiriman peralatan berikutnya.",
      reward: 280,
      cost: 20,
      duration: 3,
      traits: ["Pengawalan", "Pengamatan"],
    },
  }[institution.type];
  return {
    ...detail,
    id: `institution-${institution.id}-${day}`,
    institutionId: institution.id,
    rank: "I",
    issuer: institution.name,
    briefing: `${detail.description} Selesaikan pekerjaan lalu serahkan laporan kepada ${institution.name}. Hubungan +${RELATION_SUCCESS} bila berhasil; kegagalan tugas yang sudah diterima mengurangi hubungan ${-RELATION_FAILURE} poin.`,
    workDays: 1,
    recommended: 45,
    partySize: 1,
    postedDay: day,
    status: "open",
    threatReduction: 0,
  };
}
