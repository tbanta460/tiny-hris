import type { Adventurer, Attribute, GuildEquipment } from "@/Types/guild";
import { effectiveAttributeCap, trainingAttributeCap } from "./memberBalance";
import type { EquipmentCombat } from "@/Types/mission";

export const equipmentRarities = [
  "Common",
  "Uncommon",
  "Rare",
  "Epic",
  "Legendary",
  "Mythic",
  "Ethereal",
] as const;
export type EquipmentRarity = (typeof equipmentRarities)[number];
export function equipmentRarity(value: string): EquipmentRarity {
  return value === "Superior"
    ? "Uncommon"
    : equipmentRarities.includes(value as EquipmentRarity)
      ? (value as EquipmentRarity)
      : "Common";
}
// Shared item power budgets: source and dungeon floor never change these ranges.
export const equipmentPower: Record<
  EquipmentRarity,
  { min: number; max: number; attribute: number; price: number }
> = {
  Common: { min: 1, max: 2, attribute: 0, price: 20 },
  Uncommon: { min: 3, max: 5, attribute: 0, price: 70 },
  Rare: { min: 6, max: 9, attribute: 1, price: 160 },
  Epic: { min: 10, max: 14, attribute: 2, price: 350 },
  Legendary: { min: 15, max: 20, attribute: 2, price: 800 },
  Mythic: { min: 21, max: 27, attribute: 3, price: 1600 },
  Ethereal: { min: 28, max: 35, attribute: 4, price: 3500 },
};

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
    rarity: "Rare",
    job: "Archer",
    price: 160,
    combat: {
      stats: { attack: 8 },
      attributes: { perception: 1 },
      capabilities: { physicalRange: 40 },
    },
  },
  sword: {
    name: "Alderfall Steel Sword",
    type: "Weapon",
    slot: "weapon",
    rarity: "Rare",
    job: "Warrior",
    price: 150,
    combat: { stats: { attack: 6 }, attributes: { strength: 1 } },
  },
  shield: {
    name: "Oakguard Shield",
    type: "Shield",
    slot: "offhand",
    rarity: "Rare",
    price: 120,
    combat: { stats: { defense: 9 }, attributes: { vitality: 1 } },
  },
  robe: {
    name: "Moonwoven Robe",
    type: "Armor",
    slot: "armor",
    rarity: "Epic",
    price: 350,
    combat: { stats: { resistance: 12 }, attributes: { willpower: 2 } },
  },
  staff: {
    name: "Crystal Staff",
    type: "Weapon",
    slot: "weapon",
    rarity: "Rare",
    job: "Mage",
    price: 120,
    combat: {
      stats: { magic: 7 },
      attributes: { intelligence: 1 },
      capabilities: { magicRange: 40 },
    },
  },
  armor: {
    name: "Scout Leather Armor",
    type: "Armor",
    slot: "armor",
    rarity: "Uncommon",
    price: 70,
    combat: { stats: { defense: 5 } },
  },
  blade: {
    name: "Training Sword",
    type: "Weapon",
    slot: "weapon",
    rarity: "Uncommon",
    job: "Warrior",
    price: 45,
    combat: { stats: { attack: 3 } },
  },
  prayer: {
    name: "Pilgrim’s Staff",
    type: "Weapon",
    slot: "weapon",
    rarity: "Uncommon",
    job: "Priest",
    price: 80,
    combat: { stats: { magic: 4 }, capabilities: { magicRange: 12 } },
  },
  pendant: {
    name: "Crystal Pendant",
    type: "Accessory",
    slot: "accessory",
    rarity: "Rare",
    price: 160,
    combat: { stats: { resistance: 6 }, attributes: { willpower: 1 } },
  },
};

/** The same factory is available to dungeon drops and future authored quest rewards. */
export function makeRarityEquipment(
  templateId: string,
  rarity: EquipmentRarity,
  id: string,
  roll: number,
  ownerId?: string,
): GuildEquipment {
  const item = makeEquipment(templateId, id, ownerId);
  const budget = equipmentPower[rarity];
  const quality = Math.max(0, Math.min(0.999999, roll));
  const power =
    budget.min + Math.floor(quality * (budget.max - budget.min + 1));
  const stat =
    item.slot === "weapon"
      ? item.job === "Mage" || item.job === "Priest"
        ? "magic"
        : "attack"
      : (item.slot === "armor" && templateId !== "robe") ||
          item.slot === "offhand"
        ? "defense"
        : "resistance";
  const attribute =
    item.job === "Warrior"
      ? "strength"
      : item.job === "Archer"
        ? "perception"
        : item.job === "Mage"
          ? "intelligence"
          : stat === "defense"
            ? "vitality"
            : "willpower";
  const capabilities = structuredClone(item.combat?.capabilities ?? {});
  if (item.job === "Mage")
    capabilities.magicRange = equipmentRarities.indexOf(rarity) >= 2 ? 40 : 20;
  return {
    ...item,
    name: `${rarity} ${item.name}`,
    rarity,
    price: budget.price,
    combat: {
      stats: { [stat]: power },
      ...(budget.attribute
        ? { attributes: { [attribute]: budget.attribute } }
        : {}),
      ...(Object.keys(capabilities).length ? { capabilities } : {}),
    },
  };
}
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
