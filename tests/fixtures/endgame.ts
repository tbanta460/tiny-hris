import { createGuildStart } from "../../src/server/guild/seed";
import { memberSkills } from "../../src/Data/memberSkills";
import { makeEquipment } from "../../src/Data/equipment";
import type { Adventurer, AdventurerJob } from "../../src/Types/guild";
const state = createGuildStart(7);
export function veteran(job: AdventurerJob, id: string = job): Adventurer {
  return {
    ...state.members.find((m) => m.job === job)!,
    id,
    level: 30,
    mood: 100,
    fatigue: 0,
    health: 100,
    attributes: {
      strength: 20,
      agility: 20,
      vitality: 20,
      intelligence: 20,
      willpower: 20,
      perception: 20,
    },
    skills: memberSkills.filter((s) => s.job === job).map((s) => s.id),
    equippedSkills: {
      active:
        job === "Archer"
          ? ["precision-shot", "piercing-shot"]
          : job === "Mage"
            ? ["arcane-bolt", "arcane-piercing"]
            : job === "Priest"
              ? ["restoration", "sanctuary"]
              : ["heavy-strike", "armor-break"],
      passive:
        job === "Archer"
          ? ["eagle-eye", "forest-tracking"]
          : job === "Mage"
            ? ["flame-ward", "mana-sense"]
            : job === "Priest"
              ? ["nature-ward", "unbroken-faith"]
              : ["iron-resolve", "construct-breaker"],
    },
  };
}
export function gear(team: Adventurer[]) {
  return team.flatMap((m) =>
    [
      { Warrior: "sword", Archer: "bow", Mage: "staff", Priest: "prayer" }[
        m.job
      ],
      "robe",
      "shield",
    ].map((template, i) => ({
      ...makeEquipment(template, `${m.id}-${i}`, m.id),
      holderId: m.id,
    })),
  );
}
