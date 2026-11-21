# Jobs and skills

Skills have fixed tiers (I–III). There is no skill level, skill XP or upgrade grind.
Higher-tier skills are separate learned abilities. A member may know more than the
two active and two passive slots they can equip.

## Ownership and progression

- A new starting adventurer and open applicant receive one active and one passive
  skill from their job's starting pool. The roll is seeded and retained on reload.
- Academy graduates also arrive with their skills visible before recruitment;
  stronger graduates may receive a Tier II skill.
- Existing learned techniques are retained. Old display names resolve to stable
  catalog IDs; unknown/cross-job records are retained but never grant effects.
- Changing a loadout is free while ready or resting. It is blocked while away,
  studying, receiving treatment or dead.
- Only equipped skills contribute. Innate job abilities require no slot.
- Academy skill study is separate from attribute training. The player chooses
  Offense, Protection or Support and sees every possible result and the quote.
  The lowest unlearned tier in that field is offered first. Results are equally
  likely, never duplicate a learned skill, and are stored before departure.
- Learning does not silently alter a chosen loadout. Relationship pricing and
  duration modifiers use the existing academy quote calculation.

## Shared combat rules

`Data/memberSkills.ts` defines effects and generates English descriptions from
those same values. `Data/mission.ts` is used by previews, dispatch and dungeon
encounters. Existing active expeditions retain their stored departure assessment.

- Passive stat bonuses add once before condition modifiers. Active attacks use power formulas instead of increasing base stats. Equipped equipment and
  level remain independent. Certification rank does not grant combat stats.
- Armor penetration reduces effective enemy Defense; magic penetration reduces
  Resistance. Neither grants attack range.
- Area damage requires at least two enemies; family damage requires the matching
  enemy family. The largest applicable percentage in each category is used.
- Physical/magical incoming attack damage can be reduced by defensive skills and
  matching elemental wards. Poison is handled separately.
- Party poison support uses the strongest equipped Cleanse/Purify effect, then
  each member's personal poison resistance applies. Duplicate skills do not stack.
- Monster pressure and debuffs use equipped counter capabilities, not the mere
  presence of a job. Monster descriptions derive from their effect definitions.
- Priests provide First Aid. A selected healing skill contributes its HP formula per
  encounter, prioritizing injured living members. It does not revive casualties or
  heal damage predating the encounter. Stronger surviving healing provides more
  rescue support; a weak healer does not automatically remove most death risk.
- Skill tiers do not bypass flying targets or make low stats sufficient for a
  Calamity opponent. Matchups still use reach, stats, enemy count and stance.

## Epidemics

Basic Purification is innate to Mage and handles light contamination. Moderate
purification requires Greater Purification; severe purification requires Grand
Purification. Medical care similarly requires First Aid, Greater Heal or
Restoration. Both gates check the equipped loadout server-side.

The live outbreak tier is checked again at the destination: escalation during
travel cannot be cleared with a stale low-tier request. Treating residents does
not clean water or remove unattended bodies. Existing separate source, water,
cleanup and gradual recovery rules remain in place.

## Storage and API

Migration 7 adds bounded skill-loadout columns to member/candidate profiles and a
relational `guild_skill_studies` table linked to guild, member and academy. It
refreshes the monster master catalog without resetting guild progress.

- `GET /api/skills`: bounded shared skill definitions.
- `POST /api/members/:id/skills`: validated owned-skill loadout.
- `POST /api/members/:id/skill-study`: server-generated academy course.
- Existing scoped member/recruitment reads include the relevant records.

Commands retain authentication, guild ownership, revision checks and CSRF/origin
validation. Clients cannot submit skill rewards, study costs, pools or roll seeds.

The initial roster covers Warrior, Archer, Mage and Priest. A separate Ranger job,
elemental affinity matrix, cooldown/turn UI and bilingual story content are outside
this change.

See [TACTICAL_COMBAT.md](TACTICAL_COMBAT.md) for the current Next Day contribution, preset and timing rules.
