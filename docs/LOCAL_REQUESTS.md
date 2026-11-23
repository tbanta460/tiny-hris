# Local Request Board loop

New guilds receive five rank-I errands in Aurelia: nearby herbs, edible mushrooms,
a missing cat, market assistance, and repair materials. The existing novice
Granary Rat encounter stays available separately. Each errand needs one member,
has one work day, no inter-settlement travel, and returns the team on the next
Next Day. The same mission timing drives the card, preview and server dates.

`src/Data/localRequests.ts` is the shared definition and daily refill policy.
At most one open/active request per errand template is retained. Unaccepted work
does not reroll on reload or expire each morning. Completed work can produce a
new copy on a later day; the stable template/day ID prevents same-day duplicates.
The foundation Next Day loop replenishes the local board after settlements.

Routine institution offers are local as well: archive work, preparing herb
bundles, and sorting forge materials. Relationship rewards and the existing
five-day offer delay are unchanged. Shortened healing/forge offers now pay
110/100 silver with 5 silver preparation cost. Ordinary resident errands pay
65-90 silver, with 0-4 silver preparation costs. Existing reward sharing remains
30% to returning members and the remainder to guild funds.

Migration 10 updates only foundation guild request rows. Unaccepted introductory
trips to Alderfall/Willowmere are archived as expired, open generated institution
offers receive their local definitions, and missing local errands are added.
Accepted, completed and historical jobs keep their original data; in-flight
journeys keep their dates and rewards. No account balance, member, equipment,
world state or guild revision is reset. Event, dungeon and other distant work
continue to use the existing journey rules.

`tests/local-requests.test.ts` verifies the one-day preview/server loop, five
simultaneous returning teams, reusable members, scoped Request Board responses,
single payment, bounded/idempotent refills, and request-only upgrade preservation.
