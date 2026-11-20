import {
  createGuildStart as createStarter,
  createGuildPrototype,
} from "../../src/server/guild/seed";
import { initializeMemberSystems } from "../../src/server/guild/memberSystems";

// Explicit experienced fixture for existing progression/event regression scenarios.
// Starter balance is covered separately and must not determine these outcomes.
export function createGuildStart() {
  const base = createStarter();
  const legacy = createGuildPrototype();
  return initializeMemberSystems({
    ...base,
    starterSeed: undefined,
    starterPackage: undefined,
    memberSystemVersion: undefined,
    gold: legacy.gold,
    members: legacy.members.map((member) => {
      const ready = {
        ...member,
        status: "ready" as const,
        activity: "Ready for assignment",
        health: 100,
        fatigue: 0,
        idleDays: 0,
      };
      delete ready.availableDay;
      delete ready.injury;
      return ready;
    }),
    applicants: legacy.applicants,
    equipment: legacy.equipment.map((item) => ({ ...item, condition: 100 })),
  });
}
export { createGuildPrototype };
