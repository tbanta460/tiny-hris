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

## Assignment UX and recommendations (2026-11-24)

Ordinary noncombat work no longer has a default Archer recommendation. Cat searches
use Agility/Perception; local repair-material gathering and market/forge handling
use Strength/Vitality. Herbs retain Perception/Intelligence/Agility. The existing
task profile drives both displayed priorities and actual readiness; any job can
perform ordinary work subject to the existing leader certification requirement.
Combat, escorts and specialist event recommendations retain their role hints.

Suggested teams still prioritize completion and member safety, then smaller teams.
Ties now consider actual readiness (including carried task skills), condition and
the existing trust penalty for repeated work below rank. Larger parties are skipped
when their best possible score cannot beat the current safe smaller party.

The shared dispatch drawer loads its own members and equipment only on mounting,
using the same TanStack Query hooks, keys and 30-second cache as the Request Board.
Region pages do not preload those resources. Active-assignment records and
institution data are requested only when relevant. Closing/reopening a request
reuses fresh cached resources; mutation invalidation retains its existing behavior.
Additional member pages are loaded on demand. No combined full-save API was added.

The profile now shows only “Member is on assignment.” while the member is away,
beside the disabled treatment action. Treatment eligibility and costs are unchanged.
The decorative Our Promise card was removed from /guild; the previously removed
upkeep explanation remains absent. No database migration or save reset is needed.

# Task-specific dispatch panels (2026-11-24)

- Routine non-combat work omits tactical presets, combat reach, and injury/death panels. Attributes, stamina, rewards, certification, and the actual team assessment remain visible.
- Outbreak and fire requests retain exposure risks and relevant task/healing skill selection. Fire suppression retains the priority setting because it changes exposure; ordinary work and outbreak work omit it because it does not change their assessment.
- Combat requests and dungeon expeditions retain tactical presets, full skill selection, priority, target reach, and casualty previews.
- The request panel no longer displays a fixed `suggestedTeamSize` or a row of job badges as a required party. It shows the selected count and the assessment of those members. Combat role hints are optional encounter tips.
- Automatic recommendations remain button-triggered and use the same draft/preset/manual skill resolution as the resulting preview and dispatch. They do not compute every possible party on opening a panel or trigger extra API calls. An unsuccessful assessment is visibly marked as such.
- This changes presentation and recommendation consistency, without changing request rewards, monster stats, progression, database schema, or the server's task resolution.
