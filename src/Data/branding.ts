export const APP_NAME = "Guild Manager";

/** Replace the former default without changing a player's custom guild name. */
export const guildNameForDisplay = (name?: string) =>
  !name || name === "Silverbranch" ? APP_NAME : name;
