import assert from "node:assert/strict";
import test from "node:test";
import {
  institutionQuote,
  relationTier,
  requestInstitution,
} from "../src/Data/institutions";
import { trainingPreview } from "../src/Data/education";
import { equipmentPrice } from "../src/Data/equipment";
import {
  createGuildStart,
  createGuildPrototype,
} from "../src/server/guild/seed";
import { normalizeWorld } from "../src/server/guild/world";
import { guildRules } from "../src/server/guild/rules";
import {
  initializeInstitutionRelations,
  purchaseIronrootStock,
  settleInstitutionRequest,
} from "../src/server/guild/institutions";
import { parseGuildMutation } from "../src/server/guild/commands";
import { createDatabase } from "../src/server/db";
import {
  createGuildSave,
  getGuildSave,
  updateGuildSave,
} from "../src/server/guild/save";
import type { Expedition, GuildNotice } from "../src/Types/guild";

function player() {
  let state = {
    ...normalizeWorld(createGuildStart(), 77),
    notice: null as GuildNotice | null,
  };
  state.eventSystem!.schedulingEnabled = false;
  const rules = guildRules(
    () => state,
    (update) => {
      state = { ...state, ...update };
    },
  );
  return {
    get: () => state,
    rules,
    day: () => {
      rules.nextDay();
      state = { ...normalizeWorld(state, 77), notice: state.notice };
      return state;
    },
  };
}
const expedition = (requestId: string, id = "test-return"): Expedition => ({
  id,
  requestId,
  memberIds: ["elara"],
  departedDay: 1,
  returnDay: 2,
  readiness: 90,
  status: "active",
});

test("all relationship thresholds use one price and time quote, including minimum one day", () => {
  const academy = createGuildStart().institutions[0];
  for (const [relationship, percent, extra] of [
    [0, 130, 2],
    [24, 130, 2],
    [25, 115, 1],
    [49, 115, 1],
    [50, 100, 0],
    [74, 100, 0],
    [75, 85, -1],
    [100, 85, -1],
  ]) {
    const quote = institutionQuote({ ...academy, relationship }, 267, 5);
    assert.equal(quote.cost, Math.ceil((267 * percent) / 100));
    assert.equal(quote.days, 5 + extra);
    assert.equal(quote.baseCost, 267);
  }
  assert.equal(
    institutionQuote({ ...academy, relationship: 100 }, 50, 1).days,
    1,
  );
  assert.equal(relationTier(49).label, "Kurang baik");
});

test("training changes price and duration independently and never changes attribute gains", () => {
  const state = createGuildStart();
  const member = state.members[0];
  const selection = {
    program: "combined" as const,
    attributes: ["strength" as const, "vitality" as const],
  };
  const good = trainingPreview(
    member,
    selection,
    { ...state.institutions[0], relationship: 80 },
    1,
  )!;
  const bad = trainingPreview(
    member,
    selection,
    { ...state.institutions[0], relationship: 10 },
    1,
  )!;
  assert.deepEqual(good.gains, bad.gains);
  assert.equal(good.baseCost, 267);
  assert.equal(bad.baseCost, 267);
  assert.equal(good.cost, 227);
  assert.equal(bad.cost, 348);
  assert.equal(good.endDay, 5);
  assert.equal(bad.endDay, 8);
  assert.equal(good.rankXp, bad.rankXp);
});

test("only ordinary institution work changes its issuer's relation, once per outcome", () => {
  const state = normalizeWorld(createGuildStart());
  const request = state.requests.find((r) => r.institutionId === "ironroot")!;
  const forge = state.institutions.find((i) => i.id === "ironroot")!;
  const academy = state.institutions[0].relationship;
  const trip = expedition(request.id);
  assert.ok(settleInstitutionRequest(state, trip, request, "success", 2));
  assert.equal(forge.relationship, 50);
  assert.equal(state.institutions[0].relationship, academy);
  assert.equal(
    settleInstitutionRequest(state, trip, request, "success", 3),
    null,
  );
  const before = forge.relationship;
  for (const tag of [
    { eventId: "attack" },
    { epidemicAction: "care" as const },
    { remainsId: "remains" },
    { resolveIncidentIds: ["story-incident"] },
    { kind: "story" as const },
  ]) {
    const event = { ...request, id: `event-${Object.keys(tag)[0]}`, ...tag };
    assert.equal(requestInstitution(state, event), undefined);
    assert.equal(
      settleInstitutionRequest(
        state,
        expedition(event.id),
        event,
        "success",
        4,
      ),
      null,
    );
    assert.equal(
      settleInstitutionRequest(
        state,
        expedition(event.id),
        event,
        "failure",
        4,
      ),
      null,
    );
  }
  assert.equal(forge.relationship, before);
});

test("failed accepted work loses two points once, ignoring an open offer does not decay relations", () => {
  const p = player();
  p.get().gold = 10000;
  const request = p.get().requests.find((r) => r.institutionId === "solmere")!;
  const before = p.get().institutions[0].relationship;
  for (let i = 0; i < 3; i++) p.day();
  assert.equal(p.get().institutions[0].relationship, before);
  p.get().requests.find((entry) => entry.id === request.id)!.recommended = 100;
  assert.equal(p.rules.dispatch(request.id, ["elara"]), true);
  p.day();
  assert.equal(p.get().institutions[0].relationship, before - 2);
  p.day();
  assert.equal(p.get().institutions[0].relationship, before - 2);
});

test("using treatment or education does not buy relation; bookings keep their quoted completion date", () => {
  const p = player();
  p.get().gold = 10000;
  const academy = p.get().institutions[0];
  academy.relationship = 20;
  const member = p.get().members.find((m) => m.id === "rowan")!;
  const quote = trainingPreview(
    member,
    { program: "short", attributes: ["strength"] },
    academy,
    1,
  )!;
  assert.equal(
    p.rules.schedule(member.id, academy.id, {
      program: "short",
      attributes: ["strength"],
    }),
    true,
  );
  assert.equal(p.get().gold, 10000 - quote.cost);
  assert.equal(p.get().institutions[0].relationship, 20);
  p.get().institutions[0].relationship = 100;
  while (p.get().day < quote.endDay - 1) p.day();
  assert.equal(
    p.get().members.find((m) => m.id === member.id)!.status,
    "academy",
  );
  p.day();
  assert.equal(
    p.get().members.find((m) => m.id === member.id)!.status,
    "ready",
  );
  const healer = p.get().institutions.find((i) => i.id === "whitehaven")!;
  healer.relationship = 0;
  const start = p.get().day;
  const balance = p.get().gold;
  assert.equal(p.rules.schedule("kael", healer.id), true);
  assert.equal(p.get().gold, balance - 124);
  assert.equal(
    p.get().members.find((m) => m.id === "kael")!.availableDay,
    start + 4,
  );
  assert.equal(
    p.get().institutions.find((i) => i.id === healer.id)!.relationship,
    0,
  );
});

test("successful work settles at return and the next offer waits five days without duplicate jobs", () => {
  const p = player();
  p.get().gold = 10000;
  const job = p.get().requests.find((r) => r.institutionId === "ironroot")!;
  assert.equal(p.rules.dispatch(job.id, ["rowan"]), true);
  const trip = p.get().expeditions[0];
  while (p.get().day < trip.returnDay - 1) p.day();
  assert.equal(
    p.get().institutions.find((i) => i.id === "ironroot")!.relationship,
    42,
  );
  assert.equal(
    p.get().requests.filter((r) => r.institutionId === "ironroot").length,
    1,
  );
  p.day();
  assert.equal(
    p.get().institutions.find((i) => i.id === "ironroot")!.relationship,
    50,
  );
  const nextDay = p.get().institutionRelations!.nextOfferDay.ironroot;
  while (p.get().day < nextDay - 1) p.day();
  assert.equal(
    p.get().requests.filter((r) => r.institutionId === "ironroot").length,
    1,
  );
  p.day();
  assert.equal(
    p.get().requests.filter((r) => r.institutionId === "ironroot").length,
    2,
  );
  const count = p.get().requests.length;
  assert.equal(normalizeWorld(p.get()).requests.length, count);
});

test("Ironroot charges guild relation-adjusted purchase cost while resale to a member is not multiplied", () => {
  const p = player();
  const before = p.get().gold;
  assert.equal(p.rules.purchaseStock("staff", 2), true);
  assert.equal(p.get().gold, before - 276);
  const items = p
    .get()
    .equipment.filter((i) => i.id.startsWith("ironroot-stock-"));
  assert.equal(items.length, 2);
  assert.equal(items[0].purchaseCost, 138);
  assert.equal(equipmentPrice(items[0]), 120);
  assert.equal(p.rules.buyEquipment(items[0].id, "lyra"), true);
  assert.equal(p.get().members.find((m) => m.id === "lyra")!.gold, 0);
  assert.equal(p.get().gold, before - 276 + 120);
  assert.equal(
    p.get().institutions.find((i) => i.id === "ironroot")!.relationship,
    42,
  );
  const item = p.get().equipment.find((i) => i.id === items[1].id)!;
  item.condition = 20;
  const balance = p.get().gold;
  assert.equal(p.rules.repair(), true);
  assert.equal(p.get().gold, balance - 81);
  assert.equal(p.get().equipment.find((i) => i.id === item.id)!.condition, 100);
});

test("stock commands reject forged quantities, unknown templates and insufficient funds atomically", () => {
  const state = normalizeWorld(createGuildStart());
  state.gold = 0;
  const before = structuredClone(state);
  for (const [id, n] of [
    ["staff", 1],
    ["__proto__", 1],
    ["staff", 0],
    ["staff", 1.5],
    ["staff", 11],
  ] as [string, number][])
    assert.ok(purchaseIronrootStock(state, id, n));
  assert.deepEqual(state, before);
  for (const quantity of [0, -1, 1.5, 11, "2"])
    assert.equal(
      parseGuildMutation({
        revision: 0,
        command: ["purchaseStock", "staff", quantity],
      }),
      null,
    );
  assert.ok(
    parseGuildMutation({ revision: 0, command: ["purchaseStock", "staff", 2] }),
  );
});

test("migration keeps existing relations and active training, without retroactive rewards or event sources", () => {
  const old = createGuildPrototype();
  const before = structuredClone(old);
  const state = initializeInstitutionRelations(old);
  assert.deepEqual(state.institutions, before.institutions);
  assert.equal(state.day, before.day);
  assert.equal(state.gold, before.gold);
  assert.deepEqual(state.members, before.members);
  assert.deepEqual(initializeInstitutionRelations(state), state);
  const p = player();
  const balance = p.get().gold;
  const relations = p.get().institutions.map((i) => i.relationship);
  assert.equal(p.rules.partner("ironroot"), false);
  assert.equal(p.get().gold, balance);
  assert.deepEqual(
    p.get().institutions.map((i) => i.relationship),
    relations,
  );
});

test("relations, purchases and booking quotes persist; stale purchases and reset remain isolated", async () => {
  const db = await createDatabase(undefined, "memory://");
  try {
    const initial = await createGuildSave(db, "relations");
    const purchase = await updateGuildSave(db, "relations", 0, [
      "purchaseStock",
      "staff",
      1,
    ]);
    assert.ok(purchase!.ok);
    const stale = await updateGuildSave(db, "relations", 0, [
      "purchaseStock",
      "staff",
      1,
    ]);
    assert.ok(stale && !stale.ok && "conflict" in stale);
    const sent = await updateGuildSave(db, "relations", 1, [
      "schedule",
      "rowan",
      "solmere",
      { program: "short", attributes: ["strength"] },
    ]);
    assert.ok(sent!.ok);
    const saved = await getGuildSave(db, "relations");
    assert.deepEqual(
      saved.state.members.find((m) => m.id === "rowan")!.training,
      sent!.state.members.find((m) => m.id === "rowan")!.training,
    );
    assert.equal(
      saved.state.equipment.filter((i) => i.id.startsWith("ironroot-stock-"))
        .length,
      1,
    );
    const reset = await updateGuildSave(db, "relations", 2, ["reset"]);
    assert.ok(reset!.ok);
    assert.deepEqual(reset!.state, initial.state);
  } finally {
    await db.close();
  }
});
