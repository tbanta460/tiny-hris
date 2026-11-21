import type { Adventurer, Attribute, GuildEquipment } from "@/Types/guild";
import { effectiveAttributeCap, trainingAttributeCap } from "./memberBalance";
import type { EquipmentCombat } from "@/Types/mission";

export const equipmentTemplates: Record<
  string,
  {
    name: string;
    type: string;
    slot: NonNullable<GuildEquipment["slot"]>;
    rarity: GuildEquipment["rarity"];
    job?: Adventurer["job"];
    price: number;
    combat: EquipmentCombat;
  }
> = {
  "starter-blade": {
    name: "Novice Sword",
    type: "Weapon",
    slot: "weapon",
    rarity: "Common",
    job: "Warrior",
    price: 15,
    combat: { stats: { attack: 1 } },
  },
  "starter-bow": {
    name: "Novice Bow",
    type: "Weapon",
    slot: "weapon",
    rarity: "Common",
    job: "Archer",
    price: 20,
    combat: { stats: { attack: 1 }, capabilities: { physicalRange: 40 } },
  },
  "starter-staff": {
    name: "Novice Staff",
    type: "Weapon",
    slot: "weapon",
    rarity: "Common",
    job: "Mage",
    price: 20,
    combat: { stats: { magic: 1 }, capabilities: { magicRange: 20 } },
  },
  "starter-prayer": {
    name: "Novice Prayer Staff",
    type: "Weapon",
    slot: "weapon",
    rarity: "Common",
    job: "Priest",
    price: 20,
    combat: { stats: { magic: 1 }, capabilities: { magicRange: 12 } },
  },
  bow: {
    name: "Willow Longbow",
    type: "Weapon",
    slot: "weapon",
    rarity: "Superior",
    job: "Archer",
    price: 160,
    combat: {
      stats: { attack: 8 },
      attributes: { perception: 2 },
      capabilities: { physicalRange: 40 },
    },
  },
  sword: {
    name: "Alderfall Steel Sword",
    type: "Weapon",
    slot: "weapon",
    rarity: "Common",
    job: "Warrior",
    price: 100,
    combat: { stats: { attack: 6 }, attributes: { strength: 1 } },
  },
  shield: {
    name: "Oakguard Shield",
    type: "Shield",
    slot: "offhand",
    rarity: "Superior",
    price: 120,
    combat: { stats: { defense: 10 }, attributes: { vitality: 1 } },
  },
  robe: {
    name: "Moonwoven Robe",
    type: "Armor",
    slot: "armor",
    rarity: "Rare",
    price: 200,
    combat: { stats: { resistance: 9 }, attributes: { willpower: 2 } },
  },
  staff: {
    name: "Crystal Staff",
    type: "Weapon",
    slot: "weapon",
    rarity: "Superior",
    job: "Mage",
    price: 120,
    combat: {
      stats: { magic: 7 },
      attributes: { intelligence: 2 },
      capabilities: { magicRange: 40 },
    },
  },
  armor: {
    name: "Scout Leather Armor",
    type: "Armor",
    slot: "armor",
    rarity: "Common",
    price: 70,
    combat: { stats: { defense: 5 } },
  },
  blade: {
    name: "Training Sword",
    type: "Weapon",
    slot: "weapon",
    rarity: "Common",
    job: "Warrior",
    price: 45,
    combat: { stats: { attack: 3 } },
  },
  prayer: {
    name: "Pilgrim’s Staff",
    type: "Weapon",
    slot: "weapon",
    rarity: "Common",
    job: "Priest",
    price: 80,
    combat: { stats: { magic: 4 }, capabilities: { magicRange: 12 } },
  },
};
const labels: Record<string, string> = {
  hp: "HP",
  attack: "Attack",
  defense: "Defense",
  magic: "Magic",
  resistance: "Resistance",
  speed: "Speed",
  strength: "Strength",
  agility: "Agility",
  vitality: "Vitality",
  intelligence: "Intelligence",
  willpower: "Willpower",
  perception: "Perception",
};
export const equipmentOwner = (item: GuildEquipment) =>
  item.ownerId ?? item.holderId;
export const equipmentSlot = (item: GuildEquipment) =>
  item.slot ??
  equipmentTemplates[item.templateId ?? item.id]?.slot ??
  (item.type === "Shield"
    ? "offhand"
    : item.type === "Armor"
      ? "armor"
      : item.type === "Tool"
        ? "accessory"
        : "weapon");
export const equipmentEffects = (item: GuildEquipment): EquipmentCombat =>
  item.combat ?? equipmentTemplates[item.templateId ?? item.id]?.combat ?? {};
export const equipmentPrice = (item: GuildEquipment) =>
  Math.max(
    1,
    Math.round(
      ((item.price ??
        equipmentTemplates[item.templateId ?? item.id]?.price ??
        50) *
        item.condition) /
        100,
    ),
  );
export function makeEquipment(
  templateId: string,
  id: string,
  ownerId?: string,
): GuildEquipment {
  const template = equipmentTemplates[templateId];
  if (!template) throw new Error(`Unknown equipment template: ${templateId}`);
  return {
    ...structuredClone(template),
    id,
    templateId,
    condition: 100,
    bonus: "",
    ...(ownerId ? { ownerId } : {}),
  };
}
export function wornEquipment(member: Adventurer, equipment: GuildEquipment[]) {
  const slots = new Set<string>();
  return equipment.filter((item) => {
    if (
      item.lost ||
      item.lootId ||
      item.holderId !== member.id ||
      equipmentOwner(item) !== member.id ||
      item.condition <= 0 ||
      (item.job && item.job !== member.job)
    )
      return false;
    const slot = equipmentSlot(item);
    if (slots.has(slot)) return false;
    slots.add(slot);
    return true;
  });
}
export function effectiveAttributes(
  member: Adventurer,
  equipment: GuildEquipment[] = [],
) {
  const attributes = Object.fromEntries(
    Object.entries(member.attributes).map(([key, value]) => [
      key,
      Math.max(1, Math.min(trainingAttributeCap(member), value)),
    ]),
  ) as Record<Attribute, number>;
  for (const item of wornEquipment(member, equipment))
    for (const [key, value] of Object.entries(
      equipmentEffects(item).attributes ?? {},
    ))
      attributes[key as Attribute] += Math.round(
        (value * item.condition) / 100,
      );
  for (const key of Object.keys(attributes) as Attribute[])
    attributes[key] = Math.max(
      1,
      Math.min(effectiveAttributeCap(member), attributes[key]),
    );
  return attributes;
}
export function equipmentSummary(item: GuildEquipment, effective = true) {
  if (effective && (item.lost || item.condition <= 0)) return "Bonus inactive";
  const effects = equipmentEffects(item);
  const factor = effective
    ? Math.max(0, Math.min(100, item.condition)) / 100
    : 1;
  const parts = [
    ...Object.entries(effects.stats ?? {}),
    ...Object.entries(effects.attributes ?? {}),
  ].map(
    ([key, value]) =>
      `${labels[key] ?? key} ${Math.round(value * factor) >= 0 ? "+" : ""}${Math.round(value * factor)}`,
  );
  if (effects.capabilities?.physicalRange)
    parts.push(`Range ${effects.capabilities.physicalRange} m`);
  if (effects.capabilities?.magicRange)
    parts.push(`Magic ${effects.capabilities.magicRange} m`);
  if (effects.capabilities?.groundingRange)
    parts.push(`Grounding range ${effects.capabilities.groundingRange} m`);
  if (effects.capabilities?.healing)
    parts.push(`Healing power ${effects.capabilities.healing}`);
  return parts.join(" · ") || "No combat bonuses";
}
