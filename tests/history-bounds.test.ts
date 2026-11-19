import test from "node:test";
import assert from "node:assert/strict";
import { createDatabase } from "../src/server/db";
import { createGuildStart } from "../src/server/guild/seed";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";
test("bounded command reads preserve old history; mark-read and reset cover every report", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    const start = createGuildStart();
    start.reports = Array.from({ length: 160 }, (_, i) => ({
      id: `history-${i}`,
      day: 1,
      title: `Report ${i}`,
      body: "History",
      type: "guild",
      unread: true,
    }));
    await createGuildSave(db, "history-bound", start);
    const next = await updateGuildSave(db, "history-bound", 0, ["nextDay"]);
    assert.ok(next?.ok);
    assert.equal(
      (await getGuildSave(db, "history-bound")).state.reports.length,
      161,
    );
    const read = await updateGuildSave(db, "history-bound", 1, ["readReports"]);
    assert.ok(read?.ok);
    assert.ok(read.changedFields?.includes("reports"));
    assert.ok(
      (await getGuildSave(db, "history-bound")).state.reports.every(
        (report) => !report.unread,
      ),
    );
    const reset = await updateGuildSave(db, "history-bound", 2, ["reset"]);
    assert.ok(reset?.ok);
    assert.equal(reset.state.day, 1);
    assert.equal(
      (await getGuildSave(db, "history-bound")).state.reports.length,
      reset.state.reports.length,
    );
  } finally {
    await db.close();
  }
});
