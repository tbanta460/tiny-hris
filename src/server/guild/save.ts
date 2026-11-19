import {
  triggerEpidemic,
  registerBattleRemains,
  adminResolveEpidemic,
} from "./epidemic";
import { locationById } from "@/Data/world";
import { monsterById } from "@/Data/monsters";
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
import { setDebugCalendar } from "./debugCalendar";
import {
  triggerForestFire,
  createForestMigration,
  adminExtinguishForest,
} from "./forests";
import { entitySpecs } from "@/server/db/guildSchema";
import { calendarLabel } from "@/Data/calendar";
import { normalizeWorld } from "./world";

import {
  insertRelationalGuild,
  loadGuildRows,
  inflateGuild,
  persistGuildRows,
} from "./relational";
type Save = { state: GuildState; revision: number };
async function findGuild(
  sql: import("@/server/db").Sql,
  key: string,
  lock = false,
) {
  const [row] = await sql.query<{ id: string; revision: number }>(
    "SELECT id,revision FROM guilds WHERE id::text=$1 OR legacy_token_hash=$1" +
      (lock ? " FOR UPDATE" : ""),
    [key],
  );
  return row;
}

export async function getGuildSave(db: Database, tokenHash: string) {
  const row = await findGuild(db, tokenHash);
  if (!row) throw new Error("Guild not found");
  const state = inflateGuild(await loadGuildRows(db, row.id));
  return {
    state: normalizeWorld(
      state,
      state.eventSystem?.seed ?? seedFromString(tokenHash),
    ),
    revision: row.revision,
  };
}

export async function createGuildSave(
  db: Database,
  tokenHash: string,
  initialState: GuildState = createGuildStart(),
): Promise<Save> {
  const state = normalizeWorld(initialState, seedFromString(tokenHash));
  await db.transaction(async (sql) => {
    await insertRelationalGuild(sql, state, tokenHash);
  });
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
    const row = await findGuild(sql, tokenHash, true);
    if (!row) return null;
    const before = await loadGuildRows(sql, row.id, true);
    const loaded = inflateGuild(before);
    const save: Save = {
      state: normalizeWorld(
        loaded,
        loaded.eventSystem?.seed ?? seedFromString(tokenHash),
      ),
      revision: row.revision,
    };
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
    const originalFields = Object.fromEntries(
      Object.entries(save.state).map(([key, value]) => [
        key,
        JSON.stringify(value),
      ]),
    );
    let state = { ...save.state, notice: null as GuildNotice | null };
    const actions = guildRules(
      () => state,
      (update) => {
        state = { ...state, ...update };
      },
    );
    switch (command[0]) {
      case "adminForestFire": {
        const error = triggerForestFire(state, command[1], command[2], true);
        state.notice = {
          tone: error ? "error" : "success",
          text:
            error ?? "Kebakaran dipicu; syarat musim dan kekeringan dilewati.",
        };
        break;
      }
      case "adminForestMigration": {
        const fire = state.forests?.fires.find(
          (fire) => fire.id === command[1],
        );
        const error = fire
          ? createForestMigration(state, fire)
          : "Kebakaran tidak ditemukan.";
        state.notice = {
          tone: error ? "error" : "success",
          text:
            error ??
            "Kawanan habitat bermigrasi; populasi asal telah dikurangi.",
        };
        break;
      }
      case "adminExtinguishForest": {
        const error = adminExtinguishForest(state, command[1]);
        state.notice = {
          tone: error ? "error" : "success",
          text:
            error ??
            "Api dipadamkan tanpa EXP. Kerusakan dan kawanan migrasi tetap tersimpan.",
        };
        break;
      }
      case "adminForestDryness": {
        if (!state.forests) {
          state.notice = { tone: "error", text: "Sistem hutan belum aktif." };
          break;
        }
        state.forests.zones[command[1]].dryness = command[2];
        state.forests.dryDays = Math.max(3, state.forests.dryDays);
        state.forests.weather = "dry";
        state.notice = {
          tone: "success",
          text: "Kekeringan zona diterapkan; cuaca uji diatur kering minimal 3 hari.",
        };
        break;
      }
      case "enterDungeon":
        actions.enterDungeon(command[1], command[2], command[3]);
        break;
      case "adminSetCalendar": {
        const next = setDebugCalendar(state, command[1], command[2]);
        state = {
          ...next,
          notice: {
            tone: "success",
            text: `Kalender uji dipindah ke ${calendarLabel(next.day)}.`,
          },
        };
        break;
      }
      case "adminOutbreak": {
        const error = triggerEpidemic(state, command[1], command[2], true);
        state.notice = {
          tone: error ? "error" : "success",
          text: error ?? "Wabah air dipicu untuk pengujian.",
        };
        break;
      }
      case "adminRemains": {
        if (
          !state.epidemics ||
          !locationById(command[1])?.sites.some(
            (site) => site.id === command[2],
          ) ||
          !monsterById(command[3])
        ) {
          state.notice = {
            tone: "error",
            text: "Wilayah, tempat, atau monster uji tidak valid.",
          };
          break;
        }
        registerBattleRemains(
          state,
          {
            id: `admin-remains-${++state.epidemics.serial}`,
            locationId: command[1],
            siteId: command[2],
            encounter: { monsterId: command[3], count: 2 },
          },
          state.day,
        );
        state.notice = {
          tone: "success",
          text: "Sisa monster ditambahkan. Permintaan pembersihan tersedia.",
        };
        break;
      }
      case "adminResolveEpidemic": {
        const error = adminResolveEpidemic(state, command[1]);
        state.notice = {
          tone: error ? "error" : "success",
          text: error ?? "Wabah diakhiri tanpa EXP.",
        };
        break;
      }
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
          command[4],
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
        actions.dispatch(command[1], command[2], command[3]);
        break;
      case "schedule":
        actions.schedule(command[1], command[2], command[3]);
        break;
      case "purchaseStock":
        actions.purchaseStock(command[1], command[2]);
        break;
      case "buyEquipment":
        actions.buyEquipment(command[1], command[2]);
        break;
      case "claimLoot":
        actions.claimLoot(command[1], command[2], command[3]);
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
    const next = normalizeWorld(
      payload,
      save.state.eventSystem?.seed ?? seedFromString(tokenHash),
    );
    if (notice?.tone === "error") return { ...save, ok: false, notice };
    const nextRevision = revision + 1;
    if (command[0] === "reset") {
      for (const spec of entitySpecs)
        await sql.query(`DELETE FROM ${spec.table} WHERE guild_id=$1`, [
          row.id,
        ]);
      await persistGuildRows(sql, row.id, next);
    } else await persistGuildRows(sql, row.id, next, before);
    if (command[0] === "readReports")
      await sql.query(
        "UPDATE guild_reports SET unread=false WHERE guild_id=$1",
        [row.id],
      );
    await sql.query("UPDATE guilds SET revision=$1 WHERE id=$2", [
      nextRevision,
      row.id,
    ]);
    const changedFields = Object.entries(next)
      .filter(([key, value]) => originalFields[key] !== JSON.stringify(value))
      .map(([key]) => key);
    if (command[0] === "readReports" && !changedFields.includes("reports"))
      changedFields.push("reports");
    return {
      state: next,
      revision: nextRevision,
      notice,
      ok: true,
      changedFields,
    };
  });
}
