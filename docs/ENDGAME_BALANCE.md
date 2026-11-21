# Bounded member growth and Dragon benchmark

Balance revision: 2026-11-21. This is a combat pass, not a completed economy or
event-frequency balance pass. See `tests/endgame-balance.test.ts` for reproducible
fixtures and `tests/fixtures/endgame.ts` for obtainable example equipment.

## Growth limits

- Member level: 30. Level experience stops accumulating at the cap.
- New-scale base attributes: 20 each. Gear can raise effective attributes to 25.
- Legacy attributes keep their previous training ceiling of 100 and old formula;
  saved attributes and property are retained. The same final combat ceilings apply.
- Final HP 350, Attack 80, Defense 65, Magic 80, Resistance 65, Speed 75.
  These limits include passive skills, equipped items, and temporary active buffs.
  Conditioning applies after the equipment cap, so fatigue still reduces power.
- Rank remains certification and board eligibility, with no combat stat bonus.
- Education stops offering capped attributes and clips gains near the limit.
  Already-running training preserves saved raw values above the new ceiling;
  it cannot add further points past the applicable ceiling.

The single source for these constants is `src/Data/memberBalance.ts`. New-scale
job/attribute formulas remain in `starterBattleStats`. Level does not grant base
attribute points. Equipment uses one item per slot, must be worn by its owner,
and scales stat/attribute bonuses with item condition.

## Monster and range adjustments

Ember Dragon stays Tier V: HP 1,900, Attack 180, Defense 40, Magic 150,
Resistance 40, Speed 50. It flies at 40 m. Its selected encounter attacks remain
Ember Breath, Calamity Roar, and Ancient Scales. Effective Defense is 48 and
the selected magic attack power is 180 before counters. The species Attack stat
is not added to this magic attack. Existing species tiers and all ten dungeon
floors were checked against the new member limits.

New Crystal Staff equipment reaches 40 m, allowing prepared Mages to fight distant
flying targets. Novice Staff remains 20 m; existing owned items retain their saved
modifiers. This is an equipment choice, not a new default job range or a free
retroactive item upgrade.

No minimum party composition was added. Examples at level 30 / base attributes 20
using normal personally owned equipment can beat Dragon with Offensive tactics
and Complete the Objective priority: 3 Archers + Priest, 4 Archers,
2 Mages + Archer + Priest, and 3 Mages + Priest. Their predicted injuries differ.
The all-Mage damage team can also pass the Balanced mission priority with the
tested loadout. These are examples, not recommended fixed party templates.

Solo prevention is numeric: every current single-target attack has raw output at
most `6 + 1.2 * 80 = 102`. No current passive boosts Dragon-family damage. Even
ignoring all enemy defense/debuffs and granting full attack effort, the strongest
tactics/priority allow only `102 * 1.1 * 10 * 1.3 = 1458.6`, below 1,900 HP.
The test additionally enumerates every valid active/passive pair, all three
tactics and priorities, both stat scales, grants every stat ceiling and full reach,
and verifies solo defeat. Any new skill/gear/combat multiplier must rerun this test.

## Persistence and compatibility

Migration 9 refreshes SQL reference catalogs using the existing relational tables.
It changes no guild progress rows or schema columns. Reopening a version-8 test
database verifies both the new monster data and byte-equivalent loaded progress.
Already stored expedition outcome snapshots are preserved; newly evaluated
missions use the new limits. Dungeon encounters are evaluated at each phase.

The Indonesian PDF is exported only after checks finish. Its source fingerprint
and fixture descriptions identify the exact data used; it is a review guide,
not evidence that every party at every progression point is equally strong.
