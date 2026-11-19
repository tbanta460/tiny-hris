# Silverbranch guild interface

The medieval guild UI runs on Next.js App Router. Shared navigation remains
mounted while page content changes through client navigation. Every player signs
in with a username and password; progress belongs to that account in PostgreSQL.

## Structure

Each page has its own `src/Containers/Guild*/index.tsx` entry point and
page-specific `components/`. Shared presentation lives in `Components/GuildUI`,
navigation and Next Day in `Components/GuildShell`, and institution services in
`Components/GuildServiceDrawer`. Route files remain small entry points.

Feature hooks live under `Stores/api`, using the shared Axios client and TanStack
Query. `GuildDataProvider` composes active page queries for the existing UI;
`Stores/ui/useGuildUiStore.ts` contains only temporary interface state. Progress
is never saved to localStorage or copied into a global Zustand save.

## Preview and flows

Run `pnpm dev` and open its Local URL, normally http://localhost:3000. Register a
username or sign in. A new guild starts on day 1 with six adventurers. The
interface is Indonesian; monster and world definitions remain balancing data.

- The dashboard shows the map and aggregated welfare; location pages show local
  sites and welfare.
- Requests have filtered lists and separate details/team assessment. Events,
  stories and dungeon exploration retain their existing simulation rules.
- Member pages show derived combat stats, training, certification, condition,
  personal equipment and paginated history.
- Institution relations affect service prices/durations and academy recruitment.
- Next Day previews upkeep and due activities, then advances the server simulation.
- Reports use their own filtered and paginated endpoint.
- Debug controls require the admin role and `GUILD_DEBUG_ADMIN=true` on the server.

Account settings provide logout and guild reset. Reset affects the signed-in
account's guild only. The retired HRIS routes and browser-local prototype stores
have been removed. See [architecture](ARCHITECTURE.md) for API and storage details.

## Visual assets

Maps, guild crests and portraits are authored SVG components. Cormorant Garamond
is bundled locally with its OFL license in `src/app/fonts/`; Geist remains the
interface font.
