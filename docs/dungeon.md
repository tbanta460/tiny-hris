# Silverdeep dungeon expeditions

The existing dungeon processor, `Next Day`, personal inventory, scoped API, and relational save remain in use. New planned expeditions use balance version 3. Active version 2 expeditions retain their previously quoted EXP curve, including uncompleted work days. Already active version 1 runs retain their two-stage assessment, return dates, and settlement. No dungeon version gains Guild EXP.

## Expedition goals

| Goal            | Activity                                        | Member level EXP      | Ordinary loot                                                             |
| --------------- | ----------------------------------------------- | --------------------- | ------------------------------------------------------------------------- |
| Search for Loot | Explore until the time limit or withdrawal      | Base                  | Two rolls per completed day, 75% chance each                              |
| Train Members   | Explore until the time limit or withdrawal      | 1.5 times base        | One roll per completed day, 30% chance                                    |
| Defeat the Boss | Clear the approach, then challenge the guardian | Base plus boss reward | One roll per completed approach day, 55% chance; boss guarantees one item |

The player sets an exploration limit of 1–30 days, with a minimum of two for the boss goal. Travel is included in the displayed total estimate but never earns EXP or loot. Boss runs can return early after victory. Combat style is an optional fold; mission priority is replaced by the goal. All new runs use balanced encounter exposure and withdraw when they cannot continue, rather than a selectable safety stance.

Every completed work day in a new expedition earns `12 + 2 * floor` member level EXP. Training multiplies that amount by 1.5, rounded per completed encounter. A boss adds twice the floor's daily base EXP. Floor 1 is 14 base / 21 training EXP per work day; floor 10 is 32 base / 48 training EXP. Certification progress remains personal: `(2 + floor(floor / 3)) * completed work days`. Rewards settle once after surviving members return. No dungeon action awards Guild EXP. Request Board contracts for dungeon work are deferred.

For example, five successful floor-one exploration days give 70 member level EXP, or 105 with the training goal. Including the four-day journey, training averages 11.7 EXP per elapsed day, compared with 10 EXP per completed local errand. A fresh level-one member reaches level 2 with 5 EXP left, rather than gaining many levels in one trip. Short trips are less efficient because travel earns nothing. Loot focus still averages 7.5 items for the party over five work days; training averages 1.5. These are expectations, not guaranteed quantities. Ordinary drops independently roll equipment type, job compatibility, rarity, and quality within the rarity budget. Loot is not constrained to jobs in the party.

## Floor identities

| Floor | Name                | Threat                                                                       |
| ----- | ------------------- | ---------------------------------------------------------------------------- |
| 1     | Ruined Threshold    | Crystal Rats and Tunnel Scorpions around the broken gate; Threshold Guardian |
| 2     | Wing Gallery        | Distant ledge attackers; Greywing Queen                                      |
| 3     | Venom Garden        | Venomous creatures and accumulated exposure; Venomweaver Matriarch           |
| 4     | Armored Passage     | Plated beetles and Living Armor; Walking Bastion                             |
| 5     | Silent Library      | Rune-bound skeletons and spell disruption; Manuscript Keeper                 |
| 6     | Sky Nest            | Aerial predators above broken paths; Vault Predator                          |
| 7     | Fractured Sanctuary | Physical creatures amid unstable mana; Pale Burrower                         |
| 8     | Ancient Workshop    | Plated frontline constructs and distant attackers; Crystal Smith             |
| 9     | Resonance Chamber   | Offensive debuffs and wards; Nameless Caster                                 |
| 10    | Heart of Silverdeep | Mixed physical/arcane pressure and defenses; Heart Guardian                  |

New residents derive from the existing world monster catalog. Early dungeon variants start around 1.5 times comparable world stats; authored variants and bosses use explicit scale factors and remain classified by the same threat formula. Floors rotate authored resident groups on successful encounters; they do not spawn unrelated world monsters. Only boss victory unlocks the next floor, and the final boss still remains below the world's Dragon benchmark. Floor narratives describe threats without prescribing jobs.

Fractured Sanctuary multiplies party Magic by 0.65 and magical recovery by 0.6, including recovery calculated from the affected Magic. These conditions are server-authored inputs to the shared combat engine, never accepted from client options. Other floors express their threats through actual distance, movement, armor, poison, pressure, or stat-debuff skill effects. Shared combat caps and counters still apply.

## Work, risk, and return

The preview and processor use the same encounter assessment, drafted skills, resident sequence, outward fatigue, and work-day costs. Defensive combat can consume more work days. An encounter that cannot fit inside the remaining limit is not attempted. All time limits are bounded server-side.

Successful stages add personal EXP and deterministic loot rolls for their completed work days. Failed encounters do not add success rewards. Next Day never rerolls a completed stage. Combat casualties use the existing mission resolver, permanent deaths, and lost worn equipment rules. Ordinary injuries do not automatically end an expedition; inability to complete an encounter, combat withdrawal, or a party whose remaining members all have health at most 25 or fatigue at least 95 ends it.

Loot/training completion is an `explored` outcome, not a failed boss attempt. Retreat keeps already secured rewards if anyone returns. An entire party loss discards pending drops and coins; dead members receive no return EXP. Allocation still uses the existing expedition-member personal inventory workflow. Partial rewards do not unlock floors.

Silver preparation and the 70% guild / 30% personal settlement remain in use. Repeated exploration does not repeat the approach's coin payout; the boss has its existing additional coin reward. Regular guild upkeep continues during the trip. This update does not add item selling, crafting, camp recovery, or guild dungeon contracts.

## Equipment and persistence

Seven rarity weights sum to 100% for each floor/source. Boss rewards have zero Common weight; high floors can roll Legendary, Mythic, and very rarely Ethereal. Weights are conditional on an item being found. Item power comes from the shared rarity budget, never from adding floor numbers to its stats. See [equipment balance](EQUIPMENT_BALANCE.md).

Floor ten's first boss victory grants a Legendary Heart of Silverdeep Pendant once. Repeats do not duplicate this first-clear reward.

Migration 13 adds five optional scalar columns to `guild_dungeon_runs`: goal, plannedDays, explorationDays, pendingLevelXp, and pendingRankXp. Existing run/member/drop/log relations remain unchanged. Superior labels become Uncommon in saved equipment and pending drops; existing item effects, ownership, currencies, and accepted work are preserved. Catalog equipment is refreshed. A migrated run without a goal continues through the legacy processor. Old API callers without a plan remain compatible; the current UI always sends an explicit validated plan.

Tests cover goals, rewards, travel exclusion, withdrawal, wipe, first-clear progress, deterministic persistence, rarity pools, bounds, existing run compatibility, and Dragon combat ceilings.

## Reward balance update (2026-11-26)

The version-3 curve changes level EXP only. Coin payouts, preparation, loot chances, rarity budgets, certification EXP, monster stats, injuries, and travel remain as before. Existing version-2 runs keep `2 * floor` base EXP and the 1.5 training multiplier for all their remaining encounters. Completed rewards are never recalculated. The existing numeric `balanceVersion` column stores version 3; no SQL migration or progress reset is required. Regression coverage includes a genuinely new roster completing a five-day floor-one training trip, legacy in-flight rewards, preview/server agreement, and isolated saves.
