# Starter balance

New accounts and guild resets use the small-attribute scale (`statScale: 2`).
Existing members keep their saved attributes, equipment and legacy combat
formula, subject to the shared combat ceilings in [Endgame balance](ENDGAME_BALANCE.md).
No account progress is reset by migration 5 or the catalog refresh in migration 9.

## Account roll

The account UUID determines a stable 32-bit seed. Registration generates and
stores the roster in the same transaction as the guild. `starterSeed` and
`starterPackage` are scalar guild columns; member scale/initial quality are
scalar member and candidate-profile columns. The client cannot submit a roll.

Package probabilities: ordinary 80%, promising 18%, excellent 2%. An improved
package upgrades one of six members. Four slots guarantee Warrior, Archer, Mage
and Priest coverage; two additional roles, names, surnames and support attributes
vary. IDs remain stable for story/history references. Logging in and reloading
never roll again. Reset regenerates from the original starter seed, restoring
the original roster and gear even after training, casualties or recruitment.
Legacy guilds receive a stable starter seed from their existing event seed on
their first explicit reset.

All starter members have level 1, rank I, zero experience, full health/stamina,
85 mood, 75 trust and 30 silver. Ordinary primary attributes start at 2;
promising at 3; excellent at 4. Secondary/support attributes range from 1 to 3.
All starting attributes remain in 1–4. Quality describes the initial allocation,
not a permanent growth multiplier or a cap on future development.

## Combat and progression

The baseline maximum HP is 100. Each Vitality point above 1 adds 5 HP; Warrior
adds 10 HP; levels beyond the first add 3 HP each. The shared member battle
profile derives other stats from job, attributes and level, then applies learned
techniques and worn equipment. Rank remains a certification gate with no combat
bonus. Health is a condition percentage: battle starts at maximum HP × health / 100.
It does not reduce maximum HP a second time. Mood/fatigue retain existing combat
conditioning and mission rules.

Each starter owns one common job weapon with +1 Attack or Magic and no attribute
bonus. Unworn inventory has no effect. Existing higher-quality equipment retains
its bonuses and must be earned/purchased; it is no longer issued at registration.
Public applicants and newly generated academy graduates follow the new attribute
scale in starter guilds. Previously published cohorts keep their saved offers.

Short training grants +1 selected attribute; intensive grants +2; combined grants
+1 to each selected attribute. Existing durations and relation-adjusted quotes
still apply. The new certification ability threshold is 3 + current rank;
fieldwork and certification XP requirements are unchanged. Task readiness is
still a percentage and converts weighted small attributes to that scale.

Member level now stops at 30. New-scale base attributes stop at 20 and equipment
can raise effective attributes to 25. Final combat limits also cover passive,
equipment and active-buff bonuses; see the endgame balance guide for exact caps.

## Money

All monetary arithmetic uses integer silver. 1,000 silver displays as 1 gold;
remainders display as silver. New guild funds are 900 silver; each member starts
with 30 silver. Daily upkeep is currently 18 silver per living member (108 for
six members). These are initial balancing values, not a finished economy pass.

Historical property/column names such as `gold`, request costs and ledger fields
are retained for API compatibility, but all now represent silver units. Numeric
balances, prices and rewards in existing saves are preserved together, keeping
their purchasing-power ratios; they are not multiplied by 1,000. New reports
and all live money displays use the shared currency formatter.

The [monster catalog](MONSTER_CATALOG.md) now defines species tiers and a novice
Granary Rat encounter. Further dungeon, event and economy balancing remains a
separate pass. Beginner introduction jobs remain available without combat.

## Verification

`starter-balance.test.ts` checks package boundaries and distribution, role
coverage, attribute ranges, HP and level/rank behavior, personally owned starter
gear, training/readiness/certification, silver conversion and database-backed
account isolation, login and repeatable reset.
