import type { PoolConfig } from "pg";

/** Keep custom CA verification independent of pg's URL SSL option precedence. */
export function postgresPoolConfig(
  connectionString: string,
  certificate?: string,
): PoolConfig {
  let url: URL;
  try {
    url = new URL(connectionString);
    if (!["postgres:", "postgresql:"].includes(url.protocol)) throw new Error();
  } catch {
    // URL parsing errors may otherwise include the database password.
    throw new Error(
      "DATABASE_URL must be a valid PostgreSQL connection string.",
    );
  }

  const config: PoolConfig = {
    connectionString,
    max: 5,
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 30_000,
  };
  if (certificate?.trim()) {
    const mode = url.searchParams.get("sslmode");
    if (mode && !["require", "verify-full"].includes(mode)) {
      throw new Error(
        "DATABASE_SSL_CA requires sslmode=verify-full or require.",
      );
    }
    if (
      ["sslrootcert", "sslcert", "sslkey"].some((key) =>
        url.searchParams.has(key),
      )
    ) {
      throw new Error(
        "Use DATABASE_SSL_CA or URL certificate options, not both.",
      );
    }
    // pg replaces the ssl object if these URL parameters are present.
    url.searchParams.delete("sslmode");
    url.searchParams.delete("uselibpqcompat");
    config.connectionString = url.toString();
    config.ssl = {
      ca: certificate.replace(/\\n/g, "\n"),
      rejectUnauthorized: true,
    };
  } else if (
    url.hostname.endsWith(".supabase.co") ||
    url.hostname.endsWith(".pooler.supabase.com")
  ) {
    // Never send Supabase credentials over a plaintext connection.
    const mode = url.searchParams.get("sslmode");
    if (mode && !["require", "verify-full"].includes(mode)) {
      throw new Error("Supabase connections require verified TLS.");
    }
    url.searchParams.set("sslmode", "verify-full");
    url.searchParams.delete("uselibpqcompat");
    config.connectionString = url.toString();
    config.ssl = { rejectUnauthorized: true };
  }
  return config;
}
