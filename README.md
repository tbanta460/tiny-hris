# TinyHRIS

Single-player HR agency simulator. Next.js serves the UI and game API in one
TypeScript application; a separate C# backend is no longer required.

## Local development

Requires Node.js 22+ and pnpm 11.

```sh
pnpm install
pnpm db:migrate
pnpm dev
```

Open http://localhost:3000. Without DATABASE_URL, development uses PGlite, a
persistent local PostgreSQL engine in `.data/postgres`. No database service needs
to be installed. Run only one application process against that local directory.
Do not run db:migrate concurrently with the dev server when using PGlite.
Stop the dev server before starting a production server against the same directory.

The first visit creates an anonymous browser save with the original C# seeder's
starting stats. Generate company offerings, accept a contract, then generate and
review attendance in Time Management. Employees, quests, and payroll components
are generated from the original procedural pools. Payroll shows a calculated preview.

## PostgreSQL

Copy `.env.example` to `.env.local` and configure:

```dotenv
DATABASE_URL=postgresql://tinyhris:password@localhost:5432/tinyhris
APP_ORIGIN=http://localhost:3000
```

Then run `pnpm db:migrate`. Migrations are versioned and also run safely on first
API initialization. Never use NEXT_PUBLIC_ for database credentials.

Supabase setup, verified TLS, and existing-save behavior are documented in
[Supabase database](docs/SUPABASE.md). Browser/Data API access to game tables is
blocked by RLS; all game access continues through the Next.js API.

## Checks

```sh
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

For a production-mode local preview only with the embedded database:

```powershell
$env:ALLOW_LOCAL_DATABASE='true'
pnpm start
```

Use actual PostgreSQL for a public deployment.

## Small VPS deployment

`Dockerfile` builds the Next.js standalone output. `compose.yaml` runs it with
PostgreSQL 17 and a persistent volume. On the VPS, set a strong URL-safe password
and your public origin in `.env`:

```dotenv
POSTGRES_PASSWORD=replace-with-a-long-random-url-safe-password
APP_ORIGIN=https://your-domain.example
```

```sh
docker compose up --build -d
```

Put an HTTPS reverse proxy in front of 127.0.0.1:3000. The database is not exposed
to the internet. Back up PostgreSQL using pg_dump and keep backups outside the VPS.
Configure rate limiting for public traffic and session creation.

Progress is currently tied to a browser cookie, not an account. Do not promise
cross-device saves or account recovery yet. See [migration details](docs/MIGRATION.md)
for endpoint mappings, preserved rules, and the original backend's unfinished features.
