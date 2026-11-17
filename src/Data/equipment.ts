import type { Adventurer, Attribute, GuildEquipment } from "@/Types/guild";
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
  bow: {
    name: "Willow Longbow",
    type: "Senjata",
    slot: "weapon",
    rarity: "Unggul",
    job: "Archer",
    price: 160,
    combat: {
      stats: { attack: 8 },
      attributes: { perception: 2 },
      capabilities: { physicalRange: 40 },
    },
  },
  sword: {
    name: "Pedang Baja Alderfall",
    type: "Senjata",
    slot: "weapon",
    rarity: "Umum",
    job: "Warrior",
    price: 100,
    combat: { stats: { attack: 6 }, attributes: { strength: 1 } },
  },
  shield: {
    name: "Perisai Oakguard",
    type: "Perisai",
    slot: "offhand",
    rarity: "Unggul",
    price: 120,
    combat: { stats: { defense: 10 }, attributes: { vitality: 1 } },
  },
  robe: {
    name: "Jubah Moonwoven",
    type: "Zirah",
    slot: "armor",
    rarity: "Langka",
    price: 200,
    combat: { stats: { resistance: 9 }, attributes: { willpower: 2 } },
  },
  staff: {
    name: "Tongkat Kristal",
    type: "Senjata",
    slot: "weapon",
    rarity: "Unggul",
    job: "Mage",
    price: 120,
    combat: {
      stats: { magic: 7 },
      attributes: { intelligence: 2 },
      capabilities: { magicRange: 20 },
    },
  },
  armor: {
    name: "Zirah Kulit Pengintai",
    type: "Zirah",
    slot: "armor",
    rarity: "Umum",
    price: 70,
    combat: { stats: { defense: 5 } },
  },
  blade: {
    name: "Pedang Latihan",
    type: "Senjata",
    slot: "weapon",
    rarity: "Umum",
    job: "Warrior",
    price: 45,
    combat: { stats: { attack: 3 } },
  },
  prayer: {
    name: "Tongkat Peziarah",
    type: "Senjata",
    slot: "weapon",
    rarity: "Umum",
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
  (item.type === "Perisai"
    ? "offhand"
    : item.type === "Zirah"
      ? "armor"
      : item.type === "Alat"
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
  const attributes = { ...member.attributes };
  for (const item of wornEquipment(member, equipment))
    for (const [key, value] of Object.entries(
      equipmentEffects(item).attributes ?? {},
    ))
      attributes[key as Attribute] += Math.round(
        (value * item.condition) / 100,
      );
  return attributes;
}
export function equipmentSummary(item: GuildEquipment, effective = true) {
  if (effective && (item.lost || item.condition <= 0))
    return "Bonus tidak aktif";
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
    parts.push(`Jangkauan ${effects.capabilities.physicalRange} m`);
  if (effects.capabilities?.magicRange)
    parts.push(`Sihir ${effects.capabilities.magicRange} m`);
  if (effects.capabilities?.groundingRange)
    parts.push(`Penarik target ${effects.capabilities.groundingRange} m`);
  if (effects.capabilities?.healing)
    parts.push(`Daya penyembuhan ${effects.capabilities.healing}`);
  return parts.join(" · ") || "Tanpa bonus tempur";
}
