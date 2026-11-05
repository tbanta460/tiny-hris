import type { Database } from "@/server/db";
import type { GuildNotice, GuildState } from "@/Types/guild";
import type { GuildCommand } from "./commands";
import { guildRules } from "./rules";
import { createGuildPrototype } from "./seed";
import { normalizeWorld } from "./world";

type Save = { state: GuildState; revision: number };

export async function getGuildSave(db: Database, tokenHash: string) {
  const [save] = await db.query<Save>(
    'SELECT "state", "revision" FROM "GuildSaves" WHERE "tokenHash" = $1',
    [tokenHash],
  );
  return save ? { ...save, state: normalizeWorld(save.state) } : save;
}

export async function createGuildSave(
  db: Database,
  tokenHash: string,
): Promise<Save> {
  const state = normalizeWorld(createGuildPrototype());
  await db.query(
    'INSERT INTO "GuildSaves" ("tokenHash", "state") VALUES ($1, $2::jsonb)',
    [tokenHash, JSON.stringify(state)],
  );
  return { state, revision: 0 };
}

export async function updateGuildSave(
  db: Database,
  tokenHash: string,
  revision: number,
  command: GuildCommand,
) {
  return db.transaction(async (sql) => {
    const [save] = await sql.query<Save>(
      'SELECT "state", "revision" FROM "GuildSaves" WHERE "tokenHash" = $1 FOR UPDATE',
      [tokenHash],
    );
    if (!save) return null;
    save.state = normalizeWorld(save.state);
    if (save.revision !== revision) {
      return {
        ...save,
        ok: false,
        conflict: true,
        notice: {
          tone: "error",
          text: "Simpanan berubah. Data terbaru telah dimuat. Coba tindakan lagi.",
        },
      } as const;
    }
    let state = { ...save.state, notice: null as GuildNotice | null };
    const actions = guildRules(
      () => state,
      (update) => {
        state = { ...state, ...update };
      },
    );
    switch (command[0]) {
      case "dispatch":
        actions.dispatch(command[1], command[2]);
        break;
      case "schedule":
        actions.schedule(command[1], command[2]);
        break;
      case "equip":
        actions.equip(command[1], command[2] ?? undefined);
        break;
      case "recruit":
        actions.recruit(command[1]);
        break;
      case "rest":
        actions.rest(command[1]);
        break;
      case "examine":
        actions.examine(command[1]);
        break;
      case "partner":
        actions.partner(command[1]);
        break;
      case "rename":
        actions.rename(command[1]);
        break;
      case "startChapter":
        actions.startChapter(command[1]);
        break;
      case "playStory":
        actions.playStory(command[1]);
        break;
      case "nextStory":
        actions.nextStory(command[1]);
        break;
      case "coverLocation":
        actions.coverLocation(command[1]);
        break;
      default:
        actions[command[0]]();
    }
    const { notice, ...payload } = state;
    const next = normalizeWorld(payload);
    if (notice?.tone === "error") return { ...save, ok: false, notice };
    const nextRevision = revision + 1;
    await sql.query(
      'UPDATE "GuildSaves" SET "state" = $1::jsonb, "revision" = $2 WHERE "tokenHash" = $3',
      [JSON.stringify(next), nextRevision, tokenHash],
    );
    return { state: next, revision: nextRevision, notice, ok: true };
  });
}
