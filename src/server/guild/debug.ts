export function guildDebugEnabled() {
  return (
    process.env.GUILD_DEBUG_ADMIN === "true" ||
    (process.env.NODE_ENV !== "production" &&
      process.env.GUILD_DEBUG_ADMIN !== "false")
  );
}
