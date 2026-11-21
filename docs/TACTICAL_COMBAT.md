# Next Day combat and tactics

Combat is one deterministic encounter assessment at the assignment's objective
day. There are no turns, rounds, activation dice or hidden wall-clock battles.
Casualty rolls retain the existing stored, seeded settlement process.

## Loadout and mission priority

- A member carries at most **2 active** and **2 passive** skills. Zero or one
  active skill is valid; basic attacks and innate job abilities remain available.
- Offensive, Balanced and Defensive are tactical presets and can fill the active
  slots from learned skills. Manual changes are allowed afterward.
- Prioritize Safety, Balanced and Complete the Objective are separate mission
  priorities. They govern accepted exposure and withdrawal, not skill ownership.
- Per-assignment skill selections do not change the member's default loadout.
  The server validates job, ownership, duplicate IDs and the two-slot cap.

## Bounded contributions

Each member uses the best reachable carried attack and at most one relevant
support skill. Two attacks are alternatives, never two complete attacks added
together. Two support skills are likewise not both applied at full strength.
Conditional equipped passives remain eligible.

Arcane Bolt uses `6 + 1.2 × Magic` as magic attack power. It does not grant Magic.
Target Resistance then reduces that power. Buff descriptions use `Grants +…`;
their temporary modifiers apply only inside this fresh encounter profile.
Final member stat ceilings also apply after these temporary buffs; see
[Endgame balance](ENDGAME_BALANCE.md) for growth limits and Dragon benchmarks.

With an attack and support available, effort shares are:

| Tactics   | Attack | Support |
| --------- | -----: | ------: |
| Offensive |    85% |     15% |
| Balanced  |    65% |     35% |
| Defensive |    35% |     65% |

A support specialist without a carried attack uses 65/35, 25/75 or 0/100 instead,
so a Defensive healer can concentrate entirely on recovery. A member without
support uses their offensive contribution. General tactical attack/exposure
modifiers still apply. These are balancing constants, not new player resources.

The shared evaluator derives attack power, enemy endurance, exposure, personal
Defense/Resistance, reach, poison, protection and recovery. HP and enemy count
increase the encounter burden. Stronger surviving healing reduces injury and
rescue risk; it neither revives fallen members nor heals old injuries for free.

## Monster rules

A monster profile selects one eligible main attack, at most one special ability
and its conditional passives. Selection uses a fixed score and stable ID tie-break.
An attack-stat skill represents a stronger attack, not another full attack on top
of physical and magic damage. Poison attached to an attack is toxic exposure for
that encounter, not a daily or per-round health drain.

Ember Dragon therefore combines Ember Breath, Calamity Roar and passive Ancient
Scales. Cleanse, protection and personal resistance mitigate their specific
effects. Countering one threat does not erase the opponent's remaining abilities.
Duplicate percentage counters use their strongest applicable value.

## Timing and persistence

Quest preview and dispatch both call `missionTiming`. Travel is unchanged.
Defensive tactics add work time only for strained combat; routine non-combat work
and overwhelming teams do not receive an arbitrary extra day. The stored objective
and return dates use those exact estimates.

Dungeon departure stores the selected skills and both encounter work durations.
Each phase resolves at its Next Day checkpoint. Retreat can still lead to an
earlier return. Existing in-flight mission version-1 plans are not recalculated.

Migration 8 adds bounded mission snapshots and dungeon options. No balances,
attributes, level XP, certification XP or learned skills are reset. Older default
loadouts are normalized to two active slots without deleting learned skills.

## Request Board repair

The reported error was reproduced against a schema-6 database: the `members`
resource failed with `42P01` because `guild_skill_studies` did not exist, while the
`requests` query succeeded. Request Board needs both resources.

The database cache is now keyed to the latest migration version. When new code
replaces an older cached connection in a long-running Next process, the old pool
is closed and migrations run under the existing transaction/advisory lock before
requests proceed. Errors are not hidden by silently dropping training data.
