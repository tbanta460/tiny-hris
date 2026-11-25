# Shared equipment rarity balance

Weapon is an equipment type alongside armor, shield, and accessory. The shared order is Common, Uncommon, Rare, Epic, Legendary, Mythic, Ethereal. Ethereal is the highest.

## New equipment budgets

| Rarity    | Main-stat roll | Attribute bonus | Base price in silver |
| --------- | -------------- | --------------- | -------------------- |
| Common    | 1–2            | 0               | 20                   |
| Uncommon  | 3–5            | 0               | 70                   |
| Rare      | 6–9            | 1               | 160                  |
| Epic      | 10–14          | 2               | 350                  |
| Legendary | 15–20          | 2               | 800                  |
| Mythic    | 21–27          | 3               | 1,600                |
| Ethereal  | 28–35          | 4               | 3,500                |

`Data/equipment.ts` owns the ordered rarities, budgets, and `makeRarityEquipment` factory. The source, floor, guild level, and party job do not increase an item's rolled stats. A floor controls difficulty and rarity probabilities; a future quest can use the same factory for identical power ranges.

The main stat depends on item type: Attack for physical weapons, Magic for caster weapons, Defense for shield/leather armor, Resistance for robes/pendants. Relevant attribute bonuses also feed the existing stat derivation and are included in the combined combat ceiling. Physical range and job compatibility still follow the weapon template. Crystal Staff variants at Rare or above retain the existing 40 m reach; lower-quality caster weapons use normal job reach.

New forge stock and authored template rewards are assigned rarities consistent with their existing small-stat progression: novice weapons Common, training weapons and scout armor Uncommon, steel weapons/longbows/crystal staves/shields Rare, and Moonwoven Robe Epic. Existing saved item stats and prices are preserved by the update; only the retired Superior label is normalized to Uncommon. No old item is silently deleted or replaced.

The player can allocate a dungeon item to a returning participant even if their job cannot equip it. It becomes personally owned stored equipment, with compatibility enforced on equipping. Items stored in inventory provide no combat bonuses. Only one owned worn item per slot applies. Existing health, mood, fatigue, skill, attribute, and member stat caps remain in effect, including the no-solo-Dragon benchmark.

Rarity names appear in inventory and reward allocation using the same labels and colors. There are no extra equipment levels, upgrade currency, enchantment system, or random affix system in this pass.
