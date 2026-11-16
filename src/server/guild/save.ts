import type { Database } from "@/server/db";
import type { GuildNotice, GuildState } from "@/Types/guild";
import type { GuildCommand } from "./commands";
import { guildRules } from "./rules";
import { createGuildStart } from "./seed";
import { seedFromString, xpForLevel } from "@/Data/monsterAttack";
import {
  adminResolveAttack,
  requestRelief,
  triggerMonsterAttack,
} from "./monsterAttack";
import { normalizeWorld } from "./world";

type Save = { state: GuildState; revision: number };

export async function getGuildSave(db: Database, tokenHash: string) {
  const [save] = await db.query<Save>(
    'SELECT "state", "revision" FROM "GuildSaves" WHERE "tokenHash" = $1',
    [tokenHash],
  );
  return save
    ? { ...save, state: normalizeWorld(save.state, seedFromString(tokenHash)) }
    : save;
}

export async function createGuildSave(
  db: Database,
  tokenHash: string,
  initialState: GuildState = createGuildStart(),
): Promise<Save> {
  const state = normalizeWorld(initialState, seedFromString(tokenHash));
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
  context: { allowDebug?: boolean } = {},
) {
  return db.transaction(async (sql) => {
    const [save] = await sql.query<Save>(
      'SELECT "state", "revision" FROM "GuildSaves" WHERE "tokenHash" = $1 FOR UPDATE',
      [tokenHash],
    );
    if (!save) return null;
    save.state = normalizeWorld(save.state, seedFromString(tokenHash));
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
    if (command[0].startsWith("admin") && !context.allowDebug)
      return {
        ...save,
        ok: false,
        notice: {
          tone: "error",
          text: "Panel admin debugging tidak aktif pada server ini.",
        },
      } as const;
    let state = { ...save.state, notice: null as GuildNotice | null };
    const actions = guildRules(
      () => state,
      (update) => {
        state = { ...state, ...update };
      },
    );
    switch (command[0]) {
      case "adminAttack": {
        if (!state.eventSystem) {
          state.notice = {
            tone: "error",
            text: "Mulai ulang ke mode fondasi sebelum menguji event.",
          };
          break;
        }
        const error = triggerMonsterAttack(
          state,
          command[1],
          command[2],
          command[3],
          true,
        );
        state.notice = {
          tone: error ? "error" : "success",
          text:
            error ??
            "Serangan dipicu melalui admin; syarat jadwal dan level dilewati.",
        };
        break;
      }
      case "adminResolveAttack": {
        const error = state.eventSystem
          ? adminResolveAttack(state, command[1])
          : "Sistem event belum aktif.";
        state.notice = {
          tone: error ? "error" : "success",
          text:
            error ??
            "Serangan dihentikan untuk pengujian. Kerusakan tersisa akan pulih; EXP tidak diberikan.",
        };
        break;
      }
      case "adminSetGuildLevel":
        if (state.eventSystem) {
          state.eventSystem.guildXp = xpForLevel(command[1]);
          state.notice = {
            tone: "success",
            text: "Level uji diubah. Jadwal musim yang sudah tersimpan tetap dipertahankan.",
          };
        }
        break;
      case "adminSetSchedule":
        if (state.eventSystem) {
          state.eventSystem.schedulingEnabled = command[1];
          state.notice = {
            tone: "success",
            text: command[1]
              ? "Pemicu jadwal diaktifkan."
              : "Pemicu jadwal dijeda; serangan aktif tetap berjalan.",
          };
        }
        break;
      case "requestRelief": {
        const error = state.eventSystem
          ? requestRelief(state, command[1])
          : "Sistem event belum aktif.";
        state.notice = {
          tone: error ? "error" : "success",
          text:
            error ??
            "Permintaan pengawalan pangan impor masuk ke papan permintaan.",
        };
        break;
      }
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
    const next = normalizeWorld(payload, seedFromString(tokenHash));
    if (notice?.tone === "error") return { ...save, ok: false, notice };
    const nextRevision = revision + 1;
    await sql.query(
      'UPDATE "GuildSaves" SET "state" = $1::jsonb, "revision" = $2 WHERE "tokenHash" = $3',
      [JSON.stringify(next), nextRevision, tokenHash],
    );
    return { state: next, revision: nextRevision, notice, ok: true };
  });
}
