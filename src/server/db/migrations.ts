import { relationalSchema } from "./guildSchema";

// Versions 1-3 belonged to the retired HRIS/single-document save.
// Existing databases keep their history; fresh installs create only guild tables.
export const migrations = [{ version: 4, sql: relationalSchema }];
