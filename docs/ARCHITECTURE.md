# Guild architecture

## Storage

guildSchema.ts declares actual scalar columns and foreign keys. relational.ts
maps database rows to/from the in-memory GuildState used by existing game rules.
That object is an internal simulation view, not a persisted document or API
response. Commands lock their guild, evaluate rules, batch-upsert changed rows,
and update the revision in one transaction. Stable ordinals avoid rewriting old
reports when a new report is inserted. Archived member records preserve history.

Core relationships:

```mermaid
erDiagram
  accounts ||--o| guilds : owns
  accounts ||--o{ account_sessions : authenticates
  guilds ||--o{ guild_members : employs
  guild_members ||--o{ guild_equipment : owns
  guilds ||--o{ guild_requests : receives
  guild_requests ||--o{ guild_expeditions : dispatches
  guild_expeditions ||--o{ guild_expedition_members : includes
  guild_members ||--o{ guild_expedition_members : joins
  guild_events ||--o{ guild_requests : causes
  guilds ||--o{ guild_regions : simulates
  guilds ||--o{ guild_reports : records
```

Other tables hold training, academy cohorts/candidates, institutions, loot and
its participants/items, incidents/remains, event schedules, epidemic sources,
forest populations/fires/migrations, dungeon runs/participants/logs/drops, and
story progress. guild_records contains individual primitive ledger entries
(reward markers, season keys, floor-clear days), not a saved simulation.

JSONB is limited to bounded value objects: item combat modifiers, skill effect
rules, descriptive catalog definitions, task rewards, and capability/death
metadata. Trait/skill labels are primitive lists. Mutable entities have their
own rows and lifecycle.

Catalog data is authored/versioned in src/Data and seeded into master tables.
The engine and browser battle preview use the same authored definitions.
The catalog is still agreed dummy content. Editing catalog SQL manually is not
a supported authoring workflow; a later editor must synchronize rule versions.

## API

- POST auth/register, auth/login, auth/logout; GET auth/me.
- GET guild/summary: scalar state and counts.
- GET guild/day-preview: upkeep and due activities only.
- GET members and members/:id; member action subroutes.
- GET requests and requests/:id; POST requests/:id/dispatch.
- GET equipment, institutions, recruitment, world, expeditions, dungeon.
- GET reports?page=...&type=...&memberId=...&day=...: 25 rows/page.
- GET monsters and monsters/:id: master catalog.

All routes are below /api. commandEndpoint maps feature POST routes and the
server verifies that the URL matches the parsed command. Owner identity comes
from the verified session, never from a client owner ID. Read resources query
their own tables. Next Day may read many entities to simulate consequences, but
returns only revision, notice, and changed resource names.

## Frontend

Axios is a stable browser instance with a single base URL. Typed ApiError stays
rejected; errors are not returned as successful data. TanStack Query v5 hooks
live under Stores/api per feature, with account-scoped keys, AbortSignal,
pagination, and no automatic mutation retry. Mutations invalidate affected
resources; mounted queries refetch and unopened pages wait until needed.

GuildDataProvider composes only the current page's query results for existing
medieval components. It does not copy progress to Zustand. List/detail/history
containers also consume feature hooks directly. Zustand holds UI notices/reset
state only. Commands are serialized client-side and revision-checked/row-locked
server-side. Logout revokes the database session and clears cache/UI state.

## Retained compatibility

Versions 1-3 remain recorded on previously migrated databases. New installs
start at version 4 without creating HRIS. Empty HRIS tables/routes/stores,
containers, and procedural rules are removed. Shared UI and the in-memory rule
adapter remain. Legacy story flags and descriptive member fields stay in their
entity columns to preserve progress; no biography panel is restored.
