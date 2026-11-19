# Dungeon Silverdeep

Entry: click **Celah Silverdeep** on the guild map, `/world/silverdeep`.
Page-specific UI follows `Containers/GuildDungeon/index.tsx` and `components/`.

## Progress and expedition

- Ten floors. Floor 1 is initially available. Defeating boss N permanently opens N+1 for the guild. Clearing inhabitants, retreating, and losing never unlock floors.
- Each expedition targets one already-open floor. Cleared floors can be replayed with another party; no rank certification gate. One active Silverdeep party at a time.
- Choose 1–4 ready members and a stance. Two work days (inhabitants, then boss) plus the existing whole-day round trip. Cleared upper-floor corridors are assumed traversable; replay targets do not force ten repeated battles.
- Combat progresses only through Next Day. Boss clear is recorded at the objective, before the return trip. Loot/cash/member XP settle only after return. Outcomes and drops are persisted with the save revision; reloads do not reroll.
- Health, mood and fatigue carry from inhabitants to boss. Each fought encounter costs 6 stamina / 2 mood. Return changes mood +4 for a clear or −4 for a retreat. Dungeon does not change member trust.
- Safe: preflight withdrawal for impossible reach, predicted defeat, critical/lethal damage, >=35 predicted health loss, current health <60, fatigue >=70 or injury. Other stances use existing battle retreat thresholds. Impossible targets cannot be beaten by forcing a battle.
- Death uses shared server casualty rolls. Worn items on fallen members are lost; an entirely fallen party loses unreturned spoils.

## Monster and loot data

`Data/dungeon.ts` contains ten authored prototype floor definitions, base stats, counts, boss skills and increasing rarity weights. These are balancing data, not final story canon.
Shared `assessMission` accepts a server-authored monster definition override. Existing world encounters keep their lookup and rules. Physical reach, magic, armor, Resistance, healing and equipment use the same calculations as requests/events.

Poison is an actual per-round HP effect in the shared combat engine. A Priest reduces dose by 60%; it lasts for this encounter only. No persistent poisoning, antidote inventory or pollution event is implied.

- Inhabitants: 35% chance of one equipment drop.
- Boss: exactly one equipment drop for the party.
- Rarity weights apply **conditional on a drop**, total 100%. Boss weights: rare `4+3*floor`, superior `22+2*floor`, common remainder. Inhabitant weights: rare `1+floor`, superior `10+2*floor`, common remainder.
- Items are derived from structured existing equipment effects with rarity/floor-scaled main bonuses. They are not added to forge stock. These generated relics support ordinary personal inventory/equipping.
- First successful floor-10 clear additionally grants the unique rare Liontin Jantung Silverdeep. This bonus cannot repeat on boss respawn/replay.
- Returned gear goes to the existing loot-allocation screen. Only surviving expedition members can receive it; it then becomes their personal property. Koin: 70% guild, 30% survivors (rounding remainder to guild).
- Partial loot and coins remain claimable after retreat if anyone survives. No boss drop or first-clear bonus on failure.
- Guild XP is earned per won encounter. Personal level/certification XP is awarded on return for won encounters, without granting rank automatically.

## Persistence and testing

`GuildState.dungeon` remains an internal simulation view. PostgreSQL stores runs, party membership, drops and logs in separate relational tables; permanent boss progress is stored as individual ledger records. Existing saves initialize with empty progress, without reset. The browser submits only floor, member IDs and stance. Locked floors, readiness, cost, route, party size/duplicates and concurrent runs are rechecked on the server.

Reset clears dungeon progress/runs; admin calendar shifts active deadlines and logs without fighting skipped encounters. History retains 20 runs and permanent boss records remain separate. Tests cover progression, partial loot, poison, range, death, reset, calendar and database/revision behavior.
