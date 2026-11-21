import type { Adventurer, GuildEquipment, GuildState } from "@/Types/guild";
import {
  equipmentEffects,
  equipmentOwner,
  equipmentSlot,
  equipmentSummary,
  equipmentTemplates,
  makeEquipment,
} from "@/Data/equipment";
import { rankProgress } from "@/Data/memberProgression";

export function starterEquipment(member: Adventurer) {
  const template = {
    Warrior: "blade",
    Archer: "bow",
    Mage: "staff",
    Priest: "prayer",
  }[member.job];
  const chosen =
    member.statScale === 2
      ? {
          Warrior: "starter-blade",
          Archer: "starter-bow",
          Mage: "starter-staff",
          Priest: "starter-prayer",
        }[member.job]
      : template;
  return {
    ...makeEquipment(chosen, `starter-${member.id}`, member.id),
    holderId: member.id,
  };
}
// One-time migration: existing borrowed items become the holder's property.
// Empty equipment slots and missing wallets are initialized without touching world progress.
export function initializeMemberSystems(state: GuildState): GuildState {
  if (state.memberSystemVersion === 1) return state;
  const members = state.members.map((member) => ({
    ...member,
    gold: member.gold ?? 120,
    rankXp: rankProgress(member),
    levelXp: member.levelXp ?? 0,
    trainingRankXp: member.trainingRankXp ?? 0,
    ...(member.status === "academy" && !member.training && !member.skillStudy
      ? {
          training: {
            program: "short" as const,
            attributes: ["intelligence" as const],
            institutionId: "solmere",
            startedDay: state.day,
            endDay: member.availableDay ?? state.day + 1,
            cost: 0,
            gains: {
              intelligence: Math.max(
                0,
                Math.min(3, 100 - member.attributes.intelligence),
              ),
            },
            rankXp: Math.min(8, 100 - rankProgress(member)),
          },
        }
      : {}),
  }));
  const equipment: GuildEquipment[] = state.equipment.map((item) => {
    const template = equipmentTemplates[item.templateId ?? item.id];
    return {
      ...item,
      ...(equipmentOwner(item) ? { ownerId: equipmentOwner(item) } : {}),
      slot: equipmentSlot(item),
      price: item.price ?? template?.price ?? 50,
      combat: structuredClone(equipmentEffects(item)),
      bonus: equipmentSummary(item, false),
    };
  });
  for (const member of members) {
    if (
      member.status === "dead" ||
      equipment.some(
        (item) =>
          equipmentOwner(item) === member.id &&
          equipmentSlot(item) === "weapon",
      )
    )
      continue;
    equipment.push(starterEquipment(member));
  }
  const occupiedSlots = new Set<string>();
  for (const item of equipment) {
    if (!item.holderId || item.lost) continue;
    const key = `${item.holderId}/${equipmentSlot(item)}`;
    if (occupiedSlots.has(key)) item.holderId = undefined;
    else occupiedSlots.add(key);
  }
  return {
    ...state,
    memberSystemVersion: 1,
    members,
    equipment,
    loot: state.loot ?? [],
    applicants: state.applicants.map((applicant) => ({
      ...applicant,
      member: {
        ...applicant.member,
        gold: applicant.member.gold ?? 120,
        rankXp: rankProgress(applicant.member),
        levelXp: applicant.member.levelXp ?? 0,
        trainingRankXp: applicant.member.trainingRankXp ?? 0,
      },
    })),
  };
}
