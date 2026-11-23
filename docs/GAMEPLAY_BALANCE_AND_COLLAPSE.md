# Quest economy, member workload and government takeover

Balance pass: 2026-11-23. Constants live in `src/Data/questBalance.ts` and
`src/Data/government.ts`. No Sophia/main-story chapters were added or advanced.

## Request Board

- Rank I: five local chores, one member and one day. Existing rat work remains.
- Rank II: two Thorn Wolves near Aurelia, suggested two members, one day.
- Rank III: Ruin Golem at Emberfall, suggested three, three days including travel.
- Rank IV: Wyvern near Silverdeep, suggested three, five days including travel.
- Rank V: Ember Dragon near Silverdeep, suggested four, six days including travel/work.

Higher offers appear when a living member has the relevant certification and the
location is known. Rank is eligibility, not a combat boost. All new hunt offers
allow 1-4 members; suggested sizes price the work, not force a job composition.
Completed higher offers have posting cooldowns of 7/10/13/16 days. Existing open
or active work is retained. Rank filtering applies in SQL and status counts.

Routine jobs pay 65-90 silver; 30% is shared among returning members. Their
member EXP / certification / guild EXP are 10 / 6 / 2. More difficult work grants
14-90 member EXP, 8-24 certification and 5-25 guild EXP. Overqualified members
receive less certification and lose 2 personal trust for jobs at least two ranks
beneath them. Event work is exempt from that overqualification penalty.

Combat/event quotes cover suggested member-days at 18 silver/member/day,
preparation, a severity-scaled treatment reserve and a profit margin, then gross
up for the guild's approximately 70% reward share. Imports retain authored
purchase/shipment terms. Individual damage is still evaluated by the combat
engine; a large reward does not make a fight winnable. No monster stat caps,
solo-Dragon limits or damage/resistance rules were weakened for the economy.

## Work and rest

Departure requires 70 health, no untreated injury and at least 20 stamina.
Stamina is `100 - fatigue`. Local chores cost 12 stamina. Combat, severity,
workdays and travel raise fatigue, up to 60 per returned assignment. Defensive
extra work is included in both preview and settlement. Idle ready members recover
12 stamina/day; scheduled rest restores 40. Injuries still require treatment.
Member health loss uses the encounter result, not an additional flat task charge.

Routine success raises public trust by 0.25, capped at 1/day across chores.
Total assignment gains are capped at 3/day. Chores grant no public-trust gain
while any regional need is at 25 or below. Critical needs also reduce daily
public trust, preventing minor errands from masking an ongoing collapse.

The 30-day economy simulation rotates three workers among six starters, retaining
three members for other activities. It checks positive net cash, bounded fatigue,
survival and slower EXP progression. This is a baseline test, not proof that every
event seed, loss pattern and roster size is equally easy.

New dungeon runs also price the expected party's travel, two work phases,
preparation and treatment reserve. Phase fatigue scales with floor; travel fatigue
is paid at return. Preview and resolution share the same fatigue function. Runs
already in flight retain their old `balanceVersion`-absent rewards and workload.

## Regional distress

Unresolved food/health values at 15 or less accumulate 3 pressure/day, or 4 when
three needs are also severe. Pressure is capped at 100. Restored food, health,
safety and access at 35 or above reduce pressure by 8/day; otherwise it recedes
by 2 when there is no acute food/health crisis. Pressure reduces food/health/
safety/access/livelihood by 0.4/0.5/1/0.9/1 points per pressure point.

This creates a causal route from prolonged shortages to disrupted work, trade
and public order. Regional scores still use the existing population/strategic
weights; one ruined village does not automatically imply total regional collapse.
All displayed scores stay between 0 and 100. Pressure is a scalar on each
`guild_regions` row, not a whole-save JSON document.

## Government defeat sequence

Every one of the five aggregate regional indicators must stay **at 10 or below
for three consecutive Next Days**. All five at 25 or below show a warning. One
critical need, an isolated village, account insolvency or a low public-trust bar
alone cannot trigger takeover. Raising any indicator above 10 resets the critical
streak before takeover. Re-reading the same day cannot increment the streak.

1. Third consecutive critical day: irreversible takeover. Guild operations stop.
2. Following day: troops, healers and supplies arrive; assignments are recalled.
3. Second relief day: supply and health conditions improve further.
4. Third relief day: actual hazards/damage/distress are cleared and the region is safe.
5. Following day: guildmaster arrested, guild dissolved, Bad Ending / Game Over.

During the locked sequence, only day advancement, report reading and explicit
reset are allowed. This is enforced server-side, including direct API requests.
No normal upkeep, quest rewards, EXP, training or story steps tick during the
ending. Troop victories do not pay the guild. Fallen members stay dead; previously
earned property and story history are retained. Closed games cannot advance.
Starting over uses the existing confirmation and restores the account's original
starting roster; merely opening the ending never resets progress.

## Admin and persistence

Admin can create a real regionwide crisis (occupations, damage, empty reserves,
unrest), restore conditions before takeover, or change a member's certification
for rank testing. Commands require an admin account and enabled debugging.
The restore fixture cannot undo locked takeover. The calendar translates warning
dates without inventing extra crisis days; locked management cannot jump dates.

Migration 11 adds explicit request terms, government phase/timer columns, regional
pressure and dungeon balance version. It requotes only unaccepted requests and
posts unlocked higher offers. Active/completed jobs, their dates and rewards,
member stats, balances, items and story progress are preserved.

Tests cover the warning/recovery path, complete terminal sequence, no rewards or
story drift, SQL persistence/account isolation, API permissions, stale writes,
rank filtering, quote idempotence, economy rotation, exhaustion/rest, actual
monster matchups and retained no-solo-Dragon bounds.
