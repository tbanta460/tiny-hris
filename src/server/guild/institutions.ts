import type {
  Expedition,
  GuildReport,
  GuildRequest,
  GuildState,
} from "@/Types/guild";
import {
  institutionJob,
  institutionQuote,
  INSTITUTION_OFFER_DELAY,
  RELATION_FAILURE,
  RELATION_SUCCESS,
  requestInstitution,
} from "@/Data/institutions";
import { isEventWork } from "@/Data/memberProgression";
import { equipmentTemplates, makeEquipment } from "@/Data/equipment";

export function initializeInstitutionRelations(
  previous: GuildState,
): GuildState {
  const state = {
    ...previous,
    institutionRelations: previous.institutionRelations ?? {
      version: 1 as const,
      settled: {},
      nextOfferDay: {},
      purchaseSerial: 0,
    },
  };
  // Only known ordinary legacy jobs gain an institution source; event narrations do not.
  state.requests = previous.requests.map((request) => {
    if (request.institutionId || isEventWork(request)) return request;
    const legacyId = (
      { herbs: "whitehaven", dungeon: "solmere" } as Record<string, string>
    )[request.id];
    const institution = state.institutions.find(
      (institution) => institution.id === legacyId,
    );
    return institution
      ? { ...request, institutionId: institution.id }
      : request;
  });
  for (const institution of state.institutions) {
    if (
      (state.institutionRelations.nextOfferDay[institution.id] ?? 1) >
        state.day ||
      state.requests.some(
        (request) =>
          request.institutionId === institution.id &&
          !isEventWork(request) &&
          ["open", "active"].includes(request.status),
      ) ||
      state.expeditions.some(
        (expedition) =>
          expedition.status === "active" &&
          state.requests.some(
            (request) =>
              request.id === expedition.requestId &&
              request.institutionId === institution.id,
          ),
      )
    )
      continue;
    const request = institutionJob(institution, state.day);
    if (!state.requests.some((existing) => existing.id === request.id))
      state.requests.push(request);
  }
  return state;
}

export function settleInstitutionRequest(
  state: GuildState,
  expedition: Expedition,
  request: GuildRequest,
  outcome: "success" | "failure" | "cancelled",
  day: number,
): GuildReport | null {
  const institution = requestInstitution(state, request);
  if (!institution || !state.institutionRelations || outcome === "cancelled")
    return null;
  const key =
    outcome === "success"
      ? `success:${request.id}`
      : `failure:${expedition.id}`;
  if (state.institutionRelations.settled[key]) return null;
  state.institutionRelations.settled[key] = true;
  const before = institution.relationship;
  institution.relationship = Math.max(
    0,
    Math.min(
      100,
      before + (outcome === "success" ? RELATION_SUCCESS : RELATION_FAILURE),
    ),
  );
  const change = institution.relationship - before;
  if (outcome === "success")
    state.institutionRelations.nextOfferDay[institution.id] =
      day + INSTITUTION_OFFER_DELAY;
  return {
    id: `relation-${key}`,
    day,
    title: `Relationship with ${institution.name} ${change < 0 ? "decreased" : change > 0 ? "increased" : "maintained"}`,
    body: `${request.title} ${outcome === "success" ? "completed successfully" : "not completed successfully"}. Relationship ${before} → ${institution.relationship} (${change >= 0 ? "+" : ""}${change}).`,
    type: "guild",
    unread: true,
    memberIds: expedition.memberIds,
  };
}

export function purchaseIronrootStock(
  state: GuildState,
  templateId: string,
  quantity: number,
): string | null {
  const institution = state.institutions.find(
    (institution) =>
      institution.id === "ironroot" && institution.type === "forge",
  );
  const template = Object.hasOwn(equipmentTemplates, templateId)
    ? equipmentTemplates[templateId]
    : undefined;
  if (
    !institution ||
    !state.institutionRelations ||
    !template ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    quantity > 10
  )
    return "Invalid item or purchase quantity.";
  const unitCost = institutionQuote(institution, template.price).cost;
  const total = unitCost * quantity;
  if (state.gold < total) return "Insufficient guild funds to purchase stock.";
  state.gold -= total;
  for (let i = 0; i < quantity; i++) {
    const item = makeEquipment(
      templateId,
      `ironroot-stock-${++state.institutionRelations.purchaseSerial}`,
    );
    item.purchaseCost = unitCost;
    // price remains the separately recorded resale price, without another relation multiplier.
    state.equipment.push(item);
  }
  return null;
}
