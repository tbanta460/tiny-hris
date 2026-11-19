# Supabase PostgreSQL

Supabase hosts PostgreSQL. Next.js handles username/password login, sessions,
authorization, and game commands. Supabase Auth/publishable keys are not used
for this username-only login.

Set DATABASE_URL and DATABASE_SSL_CA in private `.env.local` or hosting settings.
Direct connections need IPv6. For IPv4-only hosting, copy the exact Session
pooler URI from Supabase > Connect, preserving its host, port and
postgres.PROJECT_REF username. Do not guess the region. The driver verifies the
certificate/hostname with the official CA, has a 10-second connection timeout,
and uses at most five connections per process.

Run `pnpm db:migrate`. Migrations also run at initial API startup under an
advisory lock. All application tables have RLS enabled without Data API policies.
The Next.js PostgreSQL connection is the supported access path. Publishable keys
cannot read passwords, sessions, or player progress.

Inspect public.accounts, guilds, guild_members, guild_equipment, guild_requests,
and the other tables in Supabase Table Editor. owner_id links a guild to its
account. guild_id scopes player entities. Composite foreign keys enforce
same-guild links for equipment owners and expedition participants. Unclaimed old
saves have a null owner until claimed using their old browser session.

GuildSaves is removed only after conversion and a complete normalized round-trip
comparison. The separate local .data/postgres directory is not uploaded or deleted.

References:
- https://supabase.com/docs/guides/database/connecting-to-postgres
- https://supabase.com/docs/guides/platform/ssl-enforcement
- https://supabase.com/docs/guides/database/postgres/row-level-security
