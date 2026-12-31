# Guild Manager

Fantasy guild-management game built with full-stack Next.js, PostgreSQL, Axios,
TanStack Query v5, and Zustand for transient UI state.
https://guild-manager-one.vercel.app/
## Development

Requires Node.js 22+ and pnpm 11. Run `pnpm install`, configure `.env.local` from
`.env.example`, then run `pnpm db:migrate` and `pnpm dev`.
Open `/register` or `/login`. Each account owns one guild. Registration signs in
immediately. Username/password authentication is handled by Next.js, using
scrypt hashes and HttpOnly session cookies. Email verification and password reset
are intentionally absent. Accounts are in `public.accounts`, not Supabase Auth.

An unclaimed old save can be claimed once with its valid legacy browser cookie
at first register/login, if that account has not initialized another guild.
Otherwise it remains intact for a later explicit transfer.

Without DATABASE_URL, development uses persistent PGlite in `.data/postgres`.
Never run two processes against that directory. Production requires external
PostgreSQL. The current environment uses Supabase; secrets stay in ignored
`.env.local` and are never included in frontend bundles.

## Architecture

Mutable members, equipment, quests, expeditions, participants, regions, sites,
events, habitats, training, and reports use relational tables with foreign keys.
There is no full-save JSONB column. See [architecture](docs/ARCHITECTURE.md) and
[Supabase setup](docs/SUPABASE.md).

Hooks live in `src/Stores/api/<feature>` following the HOPE/HR Sun organization.
Axios has one base URL (`/api` by default). TanStack Query owns server data;
Zustand stores notices/reset UI state only. List/detail/history requests are
separate. Mutations return revision, notice, and changed domains, never the full
simulation state. Reports and list views are SQL-paginated.

## Admin

Private GUILD_ADMIN_USERNAME and GUILD_ADMIN_PASSWORD provision the initial
admin once. Existing passwords are not overwritten. Ordinary registration cannot
select a role. GUILD_DEBUG_ADMIN=true enables the test panel for admin accounts
only; production defaults to disabled.

## Checks

```sh
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

## Hosting

Dockerfile builds Next.js standalone. compose.yaml uses external PostgreSQL from
server environment variables. Deploy behind HTTPS and set APP_ORIGIN to the
website origin. For a local configuration check use:
`docker compose --env-file .env.local config --quiet`.
Do not print rendered configuration containing credentials.

Migration 4 converts and verifies old guild saves within one transaction.
Empty HRIS tables are dropped without CASCADE. Nonempty legacy HRIS data and its
dependencies are retained with a warning. Existing migration history stays intact;
fresh installations create only guild/account/catalog tables.
