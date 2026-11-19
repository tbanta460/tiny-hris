# Supabase database

The game uses Supabase as hosted PostgreSQL. Next.js still owns all game commands,
session cookies, save validation, and revision locking. The browser talks only to
`/api/guild`; no Supabase JavaScript SDK or publishable key is required for saves.
Supabase Auth and account login are not implemented by this connection change.

## Configuration

Create `.env.local` at the repository root. It is excluded from Git and Docker
build context. Configure the same variables on the eventual hosting server:

```dotenv
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@db.YOUR_PROJECT.supabase.co:5432/postgres?sslmode=verify-full
DATABASE_SSL_CA="-----BEGIN CERTIFICATE-----\nYOUR_CERTIFICATE_CONTENT\n-----END CERTIFICATE-----"
```

Copy the connection URI from Dashboard > Connect; URL-encode special characters in
the password. Direct connections need IPv6 unless an IPv4 add-on is available.
If the deployment has only IPv4, copy the **Session pooler** URI instead, keeping
its exact host, port, and `postgres.PROJECT_REF` username. Do not guess the region.
The driver uses at most five connections per Next.js process and a 10-second
connection timeout.

Download the CA from Dashboard > Database > Settings > SSL Configuration.
The dashboard's current production certificate URL is configured in Supabase's
[official source](https://github.com/supabase/supabase/blob/master/apps/studio/hooks/custom-content/custom-content.json).
Certificate and hostname verification stay enabled. The application removes
overlapping URL SSL options only when `DATABASE_SSL_CA` is supplied, so pg cannot
silently replace that CA. Conflicting file certificate options are rejected.
Do not disable TLS verification to work around certificate errors.

Run `pnpm db:migrate` and restart the development server. Next.js also applies
pending migrations on the first API request. Migration 3 enables RLS on all game
tables with no Data API policies. The server's owner connection can access them;
`anon`/`authenticated` Data API roles cannot read or change saves. Table changes
and migration version updates are committed together under an advisory lock.

## Existing progress

Configuring `DATABASE_URL` selects a different database. Local progress remains
untouched in `.data/postgres`; it is not automatically uploaded. An empty Supabase
database starts a new guild for each browser session. To preserve old progress,
export/import the selected saves separately while the local PGlite server is
stopped, without overwriting newer remote saves. Do not run two processes against
the same local PGlite directory.

Saves remain JSONB in `GuildSaves`, one per anonymous browser session, inside a
relational PostgreSQL database. Cookies still identify players; this does not
provide cross-device login or account recovery. SQL tables retained from the
earlier HR simulation are kept for compatibility.

## Moving hosting later

Use a PostgreSQL dump/restore and update server environment variables. No game
logic depends on Supabase's Data API. Keep admin debug disabled in production
unless deliberately testing a private environment. A database connection alone
does not publish the website.

References: [connections](https://supabase.com/docs/guides/database/connecting-to-postgres),
[SSL](https://supabase.com/docs/guides/platform/ssl-enforcement),
[RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).
