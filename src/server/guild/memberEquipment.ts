import type { Expedition, GuildRequest, GuildState } from "@/Types/guild";
import {
  equipmentOwner,
  equipmentPrice,
  equipmentSlot,
  equipmentTemplates,
  makeEquipment,
} from "@/Data/equipment";

export function buyMemberEquipment(
  state: GuildState,
  itemId: string,
  memberId: string,
): string | null {
  const item = state.equipment.find((item) => item.id === itemId);
  const member = state.members.find((member) => member.id === memberId);
  if (
    !item ||
    item.lost ||
    item.condition <= 0 ||
    equipmentOwner(item) ||
    item.lootId
  )
    return "Barang tidak tersedia untuk dijual.";
  if (!member || !["ready", "rest"].includes(member.status))
    return "Pembeli harus berada di guild.";
  if (item.job && member.job !== item.job)
    return `Barang ini diperuntukkan bagi ${item.job}.`;
  const price = equipmentPrice(item);
  if ((member.gold ?? 0) < price)
    return "Uang pribadi anggota belum mencukupi.";
  member.gold = (member.gold ?? 0) - price;
  state.gold += price;
  item.ownerId = member.id;
  if (
    !state.equipment.some(
      (other) =>
        other.holderId === member.id &&
        !other.lost &&
        equipmentSlot(other) === equipmentSlot(item),
    )
  )
    item.holderId = member.id;
  return null;
}
export function equipMemberItem(
  state: GuildState,
  itemId: string,
  memberId?: string,
): string | null {
  const item = state.equipment.find((item) => item.id === itemId);
  if (!item || item.lost || item.lootId || (memberId && item.condition <= 0))
    return "Perlengkapan tidak dapat dipakai.";
  const ownerId = equipmentOwner(item);
  const owner = state.members.find((member) => member.id === ownerId);
  if (!owner || !["ready", "rest"].includes(owner.status))
    return "Pemilik harus berada di guild untuk mengganti perlengkapan.";
  if (memberId && memberId !== ownerId)
    return "Perlengkapan hanya dapat dipakai oleh pemiliknya.";
  if (memberId && item.job && owner.job !== item.job)
    return `Perlengkapan ini membutuhkan job ${item.job}.`;
  if (memberId)
    for (const other of state.equipment) {
      if (
        other.holderId === owner.id &&
        equipmentSlot(other) === equipmentSlot(item)
      )
        other.holderId = undefined;
    }
  item.ownerId = ownerId;
  item.holderId = memberId;
  return null;
}
export function allocateLoot(
  state: GuildState,
  lootId: string,
  itemId: string,
  memberId: string,
): string | null {
  const batch = state.loot?.find((entry) => entry.id === lootId);
  const item = state.equipment.find((entry) => entry.id === itemId);
  const member = state.members.find((entry) => entry.id === memberId);
  if (
    !batch ||
    !batch.itemIds.includes(itemId) ||
    item?.lootId !== batch.id ||
    equipmentOwner(item) ||
    item.lost
  )
    return "Hadiah sudah dibagikan atau tidak tersedia.";
  if (
    !member ||
    !batch.memberIds.includes(memberId) ||
    !["ready", "rest"].includes(member.status)
  )
    return "Pilih anggota rombongan yang sudah kembali ke guild.";
  item.ownerId = memberId;
  item.lootId = undefined;
  return null;
}

/** Imbalan tunai: 30% untuk anggota yang kembali, sisanya untuk kas guild. */
export function settleMemberRewards(
  state: GuildState,
  expedition: Expedition,
  request: GuildRequest,
  reward: number,
  good: boolean,
) {
  const survivors = state.members.filter(
    (member) =>
      expedition.memberIds.includes(member.id) && member.status !== "dead",
  );
  const perMember = survivors.length
    ? Math.floor((reward * 0.3) / survivors.length)
    : 0;
  for (const member of survivors) member.gold = (member.gold ?? 0) + perMember;
  if (good && survivors.length && request.equipmentRewards?.length) {
    const id = `loot-${expedition.id}`;
    if (!state.loot?.some((batch) => batch.id === id)) {
      const itemIds: string[] = [];
      for (const entry of request.equipmentRewards) {
        if (!equipmentTemplates[entry.templateId]) continue;
        for (
          let i = 0;
          i < Math.min(4, Math.max(1, entry.quantity ?? 1));
          i++
        ) {
          const item = makeEquipment(
            entry.templateId,
            `${id}-${itemIds.length}`,
          );
          item.lootId = id;
          state.equipment.push(item);
          itemIds.push(item.id);
        }
      }
      if (itemIds.length)
        (state.loot ??= []).push({
          id,
          expeditionId: expedition.id,
          title: request.title,
          memberIds: survivors.map((member) => member.id),
          itemIds,
        });
    }
  }
  return {
    guildIncome: reward - perMember * survivors.length,
    personalIncome: perMember * survivors.length,
  };
}
