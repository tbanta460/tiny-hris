import {
  triggerEpidemic,
  registerBattleRemains,
  adminResolveEpidemic,
} from "./epidemic";
import { equipMemberSkills, enrollSkillStudy } from "./skills";
import { governmentTestScenario } from "./government";
import { governmentLocked } from "@/Data/government";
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
          text: "Your save changed. Latest data loaded. Please try again.",
        },
      } as const;
    }
    if (command[0].startsWith("admin") && !context.allowDebug)
      return {
        ...save,
        ok: false,
        notice: {
          tone: "error",
          text: "Admin debugging is disabled on this server.",
        },
      } as const;
    if (
      governmentLocked(save.state.government) &&
      !["nextDay", "reset", "readReports"].includes(command[0]) &&
      !(
        (command[0] === "playStory" || command[0] === "nextStory") &&
        command[1] === "cael"
      )
    )
      return {
        ...save,
        ok: false,
        notice: {
          tone: "error" as const,
          text: "Guild operations are suspended during government takeover.",
        },
      };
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
      case "adminGovernmentScenario": {
        const error = governmentTestScenario(state, command[1]);
        state.notice = {
          tone: error ? "error" : "success",
          text:
            error ??
            "Government test scenario applied. Advance the day to follow the outcome.",
        };
        break;
      }
      case "adminMemberRank": {
        const member = state.members.find(
          (m) => m.id === command[1] && m.status !== "dead",
        );
        if (member) {
          member.rank = command[2];
          member.underRankAssignments = 0;
          state.notice = {
            tone: "success",
            text: "Test certification rank changed. Combat stats are unchanged.",
          };
        } else state.notice = { tone: "error", text: "Member not found." };
        break;
      }
      case "adminForestFire": {
        const error = triggerForestFire(state, command[1], command[2], true);
        state.notice = {
          tone: error ? "error" : "success",
          text: error ?? "Fire triggered; season and dryness checks bypassed.",
        };
        break;
      }
      case "adminForestMigration": {
        const fire = state.forests?.fires.find(
          (fire) => fire.id === command[1],
        );
        const error = fire
          ? createForestMigration(state, fire)
          : "Fire not found.";
        state.notice = {
          tone: error ? "error" : "success",
          text:
            error ??
            "Habitat group migrated; its source population was reduced.",
        };
        break;
      }
      case "adminExtinguishForest": {
        const error = adminExtinguishForest(state, command[1]);
        state.notice = {
          tone: error ? "error" : "success",
          text:
            error ??
            "Fire extinguished without EXP. Damage and displaced groups are preserved.",
        };
        break;
      }
      case "adminForestDryness": {
        if (!state.forests) {
          state.notice = {
            tone: "error",
            text: "The forest system is not active.",
          };
          break;
        }
        state.forests.zones[command[1]].dryness = command[2];
        state.forests.dryDays = Math.max(3, state.forests.dryDays);
        state.forests.weather = "dry";
        state.notice = {
          tone: "success",
          text: "Zone dryness applied; test weather stays dry for at least 3 days.",
        };
        break;
      }
      case "enterDungeon":
        actions.enterDungeon(
          command[1],
          command[2],
          command[3],
          command[4],
          command[5],
        );
        break;
      case "adminSetCalendar": {
        const next = setDebugCalendar(state, command[1], command[2]);
        state = {
          ...next,
          notice: {
            tone: "success",
            text: `Test calendar moved to ${calendarLabel(next.day)}.`,
          },
        };
        break;
      }
      case "adminOutbreak": {
        const error = triggerEpidemic(state, command[1], command[2], true);
        state.notice = {
          tone: error ? "error" : "success",
          text: error ?? "Water outbreak triggered for testing.",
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
            text: "Invalid test region, site, or monster.",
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
          text: "Monster remains added. A cleanup request is available.",
        };
        break;
      }
      case "adminResolveEpidemic": {
        const error = adminResolveEpidemic(state, command[1]);
        state.notice = {
          tone: error ? "error" : "success",
          text: error ?? "Outbreak ended without EXP.",
        };
        break;
      }
      case "adminAttack": {
        if (!state.eventSystem) {
          state.notice = {
            tone: "error",
            text: "Reset to foundation mode before testing events.",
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
            "Admin attack triggered; schedule and level checks bypassed.",
        };
        break;
      }
      case "adminResolveAttack": {
        const error = state.eventSystem
          ? adminResolveAttack(state, command[1])
          : "The event system is not active.";
        state.notice = {
          tone: error ? "error" : "success",
          text:
            error ??
            "Attack stopped for testing. Remaining damage will recover; no EXP awarded.",
        };
        break;
      }
      case "adminSetGuildLevel":
        if (state.eventSystem) {
          state.eventSystem.guildXp = xpForLevel(command[1]);
          state.notice = {
            tone: "success",
            text: "Test level changed. Existing season schedules are retained.",
          };
        }
        break;
      case "adminSetSchedule":
        if (state.eventSystem) {
          state.eventSystem.schedulingEnabled = command[1];
          state.notice = {
            tone: "success",
            text: command[1]
              ? "Scheduled triggers enabled."
              : "Scheduled triggers paused; active attacks continue.",
          };
        }
        break;
      case "requestRelief": {
        const error = state.eventSystem
          ? requestRelief(state, command[1])
          : "The event system is not active.";
        state.notice = {
          tone: error ? "error" : "success",
          text:
            error ?? "An imported-food escort request was added to the board.",
        };
        break;
      }
      case "equipSkills": {
        const error = equipMemberSkills(state, command[1], command[2]);
        state.notice = {
          tone: error ? "error" : "success",
          text: error ?? "Skill loadout saved.",
        };
        break;
      }
      case "studySkill": {
        const error = enrollSkillStudy(
          state,
          command[1],
          command[2],
          command[3],
        );
        state.notice = {
          tone: error ? "error" : "success",
          text: error ?? "Skill study scheduled.",
        };
        break;
      }
      case "dispatch":
        actions.dispatch(command[1], command[2], command[3], command[4]);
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
