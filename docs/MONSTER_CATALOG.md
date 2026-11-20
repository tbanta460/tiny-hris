# Monster catalog and English interface

The shared catalog now contains 22 species. The six existing IDs remain valid;
`spore-moth` is now Mireveil Moth and `ruin-golem` remains Ruin Golem. There is no
separate Spore Ant or duplicate Basilisk. Dragon is represented by Ember Dragon.

| Tier | Classification | Species                                                                                                                               |
| ---- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| I    | Minor          | Granary Rat, Skeleton, Duskfang Bat, Briarthorn Rabbit                                                                                |
| II   | Moderate       | Thorn Wolf, Stone Boar, Goblin Scout, Marsh Slime, Mireveil Moth, Harpy, Mimic, Grave Ghoul, Orc, Dunestinger Scorpion, Miregulp Toad |
| III  | Major          | Basilisk, Ruin Golem, Living Armor                                                                                                    |
| IV   | Severe         | Wyvern, White Dune Whale, Death Knight                                                                                                |
| V    | Calamity       | Ember Dragon                                                                                                                          |

Tier is a species classification. Encounter count, event severity, guild level,
and member certification do not change it. A shared authoring benchmark combines
base HP, offense, defenses, speed, reach and poison. Authored tiers are validated
against that benchmark; generated dungeon creatures use the same benchmark.
Do not classify dungeon monsters from floor number alone. This metadata is shown
in bestiary filters, request encounters, dungeon dossiers and the admin selector.

Stats, skills, habitat, grouping, family, disposition, corpse/crystal outcomes,
and conditional world-effect definitions are authored together in
`src/Data/monsterCatalog.ts`. White Dune Whale is ground-dwelling and normally
passive. Its high tier reflects potential harm, not a high probability of attack.
Mimics and constructs are not added to forest migration populations.

Existing events keep their controlled species selection. Adding a catalog entry
does not randomly introduce dragons into a new player’s first season. Admins can
test every species explicitly. The new Aurelia granary request supplies a novice
combat benchmark against two Granary Rats. Existing guilds retain their boards;
the new introductory request appears for new accounts or after an explicit reset.

## Implemented combat effects

Stat boosts, outnumbering bonuses, counterable encounter pressure and per-round
poison use the shared mission engine. Basilisk gaze reduces party speed for the
current encounter; a Priest halves the reduction. Harpy, Death Knight and Dragon
debuffs use the same bounded encounter modifier. These effects use fresh battle
profiles, do not mutate base attributes, and do not stack across repeated previews.
No permanent petrification, instant anti-undead kill or resurrection system is
implied by the descriptive species text.

World-effect entries describe conditional site impacts. Existing attack,
occupation, forest and water-outbreak systems remain responsible for simulation;
there is no new universal ecology interpreter or automatic whale migration event.
Granary damage targets stored food; contamination requires the relevant water or
exposure conditions. Mireveil Moth corpses can enter existing cleanup/contamination
flows. Crystal remains do not rot.

Migration 6 adds tier/family/disposition columns to the master table, refreshes
catalog data, and translates stored system text/enums in batches. It preserves
IDs, ownership, numeric progress, account credentials and revision numbers.
Remains now snapshot their physical outcome at death. Historical spore-moth
crystals are retained as crystals when the species becomes corpse-producing.

## Language

UI labels, authentication, warnings, errors, admin tools, equipment, request text,
reports, seasons, locations and encounter explanations are English. The HTML and
number-format locale are English. Proper place/character names are retained.
Auth form validation uses explicit English messages instead of browser-locale
validation bubbles.

Existing main/side story chapters and summaries are deliberately deferred; no
story language picker or bilingual story system is introduced in this change.
Story narrative fields, player guild names, usernames and IDs are excluded from
legacy translation. The server-side legacy dictionary handles historical system
text and is not imported by client modules. New text is authored in English.

`tests/catalog-english.test.ts` verifies classifications, novice combat, flight
reach, real gaze effects, spore remains, SQL/catalog consistency and migration
without losing progress. Existing combat and persistence regression tests remain.
