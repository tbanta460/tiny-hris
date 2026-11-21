import type { Adventurer, AdventurerJob, BattleStats } from "@/Types/guild";
import type {
  CounterTag,
  MemberSkill,
  SkillEffects,
  SkillKind,
  SkillLoadout,
} from "@/Types/skills";
export type TaskSpecialty =
  | "scouting"
  | "healing"
  | "purification"
  | "escort"
  | "labor";
const skill = (
  id: string,
  name: string,
  job: AdventurerJob,
  kind: SkillKind,
  tier: 1 | 2 | 3,
  focus: MemberSkill["focus"],
  effects: SkillEffects,
): MemberSkill => ({ id, name, job, kind, tier, focus, effects });
export const memberSkills: MemberSkill[] = [
  skill("heavy-strike", "Heavy Strike", "Warrior", "active", 1, "offense", {
    attack: { type: "physical", base: 6, scale: 1.2 },
  }),
  skill("armor-break", "Armor Break", "Warrior", "active", 2, "offense", {
    attack: { type: "physical", base: 3, scale: 1 },
    armorPenetration: 30,
  }),
  skill("shield-wall", "Shield Wall", "Warrior", "active", 1, "protection", {
    stats: { defense: 4 },
    counters: { guard: 1 },
  }),
  skill("sword-guard", "Sword Guard", "Warrior", "active", 1, "protection", {
    stats: { defense: 3 },
    damageReduction: 10,
    counters: { guard: 0.5 },
  }),
  skill("charge", "Charge", "Warrior", "active", 1, "offense", {
    attack: { type: "physical", base: 3, scale: 1.1 },
  }),
  skill("iron-resolve", "Iron Resolve", "Warrior", "passive", 1, "protection", {
    stats: { resistance: 3 },
    debuffReduction: 25,
  }),
  skill(
    "construct-breaker",
    "Construct Breaker",
    "Warrior",
    "passive",
    2,
    "offense",
    { familyDamage: { Construct: 25 } },
  ),
  skill("caravan-guard", "Caravan Guard", "Warrior", "passive", 1, "support", {
    task: { escort: 4, labor: 2 },
  }),
  skill("precision-shot", "Precision Shot", "Archer", "active", 1, "offense", {
    attack: { type: "physical", base: 6, scale: 1.2 },
  }),
  skill("quick-shot", "Quick Shot", "Archer", "active", 1, "offense", {
    attack: { type: "physical", base: 2, scale: 1.1 },
  }),
  skill("piercing-shot", "Piercing Shot", "Archer", "active", 2, "offense", {
    attack: { type: "physical", base: 4, scale: 1.1 },
    armorPenetration: 25,
  }),
  skill("volley", "Volley", "Archer", "active", 2, "offense", {
    attack: { type: "physical", base: 2, scale: 1 },
    areaDamage: 35,
  }),
  skill(
    "forest-tracking",
    "Forest Tracking",
    "Archer",
    "passive",
    1,
    "support",
    { task: { scouting: 3 }, counters: { scout: 1 } },
  ),
  skill("eagle-eye", "Eagle Eye", "Archer", "passive", 1, "offense", {
    stats: { attack: 2 },
    task: { scouting: 2 },
    counters: { scout: 0.5 },
  }),
  skill(
    "venom-resistance",
    "Venom Resistance",
    "Archer",
    "passive",
    1,
    "protection",
    { poisonReduction: 40 },
  ),
  skill("arcane-bolt", "Arcane Bolt", "Mage", "active", 1, "offense", {
    attack: { type: "magic", base: 6, scale: 1.2 },
  }),
  skill("arcane-piercing", "Arcane Piercing", "Mage", "active", 2, "offense", {
    attack: { type: "magic", base: 3, scale: 1 },
    magicPenetration: 30,
  }),
  skill("arcane-burst", "Arcane Burst", "Mage", "active", 2, "offense", {
    attack: { type: "magic", base: 4, scale: 1 },
    areaDamage: 40,
  }),
  skill(
    "spell-interrupt",
    "Spell Interrupt",
    "Mage",
    "active",
    2,
    "protection",
    { counters: { disrupt: 1 }, damageReduction: 10 },
  ),
  skill(
    "greater-purification",
    "Greater Purification",
    "Mage",
    "active",
    2,
    "support",
    { purificationTier: 2, task: { purification: 5 } },
  ),
  skill(
    "grand-purification",
    "Grand Purification",
    "Mage",
    "active",
    3,
    "support",
    { purificationTier: 3, task: { purification: 8 } },
  ),
  skill("mana-sense", "Mana Sense", "Mage", "passive", 1, "support", {
    task: { scouting: 3, purification: 3 },
    counters: { disrupt: 0.5 },
  }),
  skill("rune-reading", "Rune Reading", "Mage", "passive", 1, "support", {
    task: { scouting: 3, purification: 3 },
  }),
  skill("verdant-grasp", "Verdant Grasp", "Mage", "active", 1, "offense", {
    attack: { type: "magic", base: 4, scale: 1 },
    magicPenetration: 15,
  }),
  skill("flame-ward", "Flame Ward", "Mage", "passive", 2, "protection", {
    elementalWard: { element: "Fire", percent: 30 },
  }),
  skill("healing-light", "Healing Light", "Priest", "active", 1, "support", {
    healingFlat: 2,
    healingScale: 0.3,
    careTier: 1,
    task: { healing: 3 },
  }),
  skill("greater-heal", "Greater Heal", "Priest", "active", 2, "support", {
    healingFlat: 5,
    healingScale: 0.55,
    careTier: 2,
    task: { healing: 5 },
  }),
  skill("restoration", "Restoration", "Priest", "active", 3, "support", {
    healingFlat: 10,
    healingScale: 0.8,
    careTier: 3,
    task: { healing: 8 },
  }),
  skill("cleanse", "Cleanse", "Priest", "active", 2, "protection", {
    partyPoisonReduction: 60,
    counters: { cleanse: 0.6 },
  }),
  skill("purify", "Purify", "Priest", "active", 2, "protection", {
    stats: { resistance: 3 },
    partyPoisonReduction: 40,
    task: { purification: 4 },
    counters: { cleanse: 0.4 },
  }),
  skill("sanctuary", "Sanctuary", "Priest", "active", 2, "protection", {
    stats: { defense: 2, resistance: 2 },
    damageReduction: 15,
    counters: { ward: 1 },
  }),
  skill("herbal-lore", "Herbal Lore", "Priest", "passive", 1, "support", {
    task: { scouting: 3, healing: 3 },
  }),
  skill("nature-ward", "Nature Ward", "Priest", "passive", 1, "protection", {
    stats: { resistance: 3 },
    poisonReduction: 30,
    counters: { ward: 0.5 },
  }),
  skill(
    "unbroken-faith",
    "Unbroken Faith",
    "Priest",
    "passive",
    2,
    "protection",
    { debuffReduction: 50 },
  ),
  skill("undead-bane", "Undead Bane", "Priest", "passive", 2, "offense", {
    familyDamage: { Undead: 30 },
  }),
];
export const skillById = (id: string) =>
  memberSkills.find((s) => s.id === id || s.name === id);
export const skillSlots: Record<SkillKind, number> = { active: 2, passive: 2 };
export const jobAbilities: Record<
  AdventurerJob,
  {
    name: string;
    description: string;
    purificationTier: number;
    careTier: number;
  }
> = {
  Warrior: {
    name: "Frontline Cover",
    description:
      "Provides cover based on Defense while fighting on the front line. Physical range: 2 m.",
    purificationTier: 0,
    careTier: 0,
  },
  Archer: {
    name: "Longbow Training",
    description: "Physical attacks reach targets up to 40 m away.",
    purificationTier: 0,
    careTier: 0,
  },
  Mage: {
    name: "Basic Purification",
    description:
      "Handles light contamination. Magic attacks reach targets up to 20 m away.",
    purificationTier: 1,
    careTier: 0,
  },
  Priest: {
    name: "First Aid",
    description:
      "Provides basic medical care and restores 18% of Magic as recovery capacity to injured allies during an encounter. Magic attacks reach up to 12 m.",
    purificationTier: 0,
    careTier: 1,
  },
};
export function learnedSkills(member: Adventurer) {
  return [
    ...new Map(
      member.skills
        .map(skillById)
        .filter((s): s is MemberSkill => !!s && s.job === member.job)
        .map((s) => [s.id, s]),
    ).values(),
  ];
}
export function skillLoadout(member: Adventurer): SkillLoadout {
  const learned = learnedSkills(member);
  const pick = (kind: SkillKind) => {
    const ids = member.equippedSkills?.[kind];
    return [
      ...new Set(
        (ids ?? learned.filter((s) => s.kind === kind).map((s) => s.id)).map(
          (id) => skillById(id)?.id,
        ),
      ),
    ]
      .filter(
        (id): id is string =>
          !!id && learned.some((s) => s.id === id && s.kind === kind),
      )
      .slice(0, skillSlots[kind]);
  };
  return { active: pick("active"), passive: pick("passive") };
}
export const equippedSkills = (member: Adventurer) => {
  const load = skillLoadout(member);
  return [...load.active, ...load.passive].map((id) => skillById(id)!);
};
export const techniqueStats = (member: Adventurer) => {
  const result: Partial<BattleStats> = {};
  for (const s of equippedSkills(member).filter(
    (skill) => skill.kind === "passive",
  ))
    for (const [key, n] of Object.entries(s.effects.stats ?? {}))
      result[key as keyof BattleStats] =
        (result[key as keyof BattleStats] ?? 0) + n;
  return result;
};
export const techniqueTaskBonus = (member: Adventurer, task: TaskSpecialty) =>
  equippedSkills(member).reduce((n, s) => n + (s.effects.task?.[task] ?? 0), 0);
export const skillValue = (member: Adventurer, key: keyof SkillEffects) =>
  Math.max(
    0,
    ...equippedSkills(member).map((s) =>
      typeof s.effects[key] === "number" ? (s.effects[key] as number) : 0,
    ),
  );
export const counterStrength = (members: Adventurer[], tag: CounterTag) =>
  Math.max(
    0,
    ...members.flatMap((m) =>
      equippedSkills(m).map((s) => s.effects.counters?.[tag] ?? 0),
    ),
  );
export const purificationTier = (member: Adventurer) =>
  Math.max(
    jobAbilities[member.job].purificationTier,
    skillValue(member, "purificationTier"),
  );
export const careTier = (member: Adventurer) =>
  Math.max(jobAbilities[member.job].careTier, skillValue(member, "careTier"));
export function skillRandom(seed: number) {
  let n = seed >>> 0;
  return () => {
    let t = (n += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function skillSeed(text: string) {
  let n = 2166136261;
  for (const ch of text) n = Math.imul(n ^ ch.charCodeAt(0), 16777619);
  return n >>> 0;
}
export function rollStartingSkills(
  member: Adventurer,
  seed: number,
  quality = 1,
): Adventurer {
  const random = skillRandom(seed ^ skillSeed(member.id + member.job));
  const pick = (kind: SkillKind) =>
    memberSkills
      .filter(
        (s) =>
          s.job === member.job &&
          s.kind === kind &&
          s.tier <= Math.min(2, quality),
      )
      .sort((a, b) => a.id.localeCompare(b.id));
  const active = pick("active"),
    passive = pick("passive");
  const ids = [
    active[Math.floor(random() * active.length)].id,
    passive[Math.floor(random() * passive.length)].id,
  ];
  return {
    ...member,
    skills: ids,
    skillSystemVersion: 1,
    equippedSkills: { active: [ids[0]], passive: [ids[1]] },
  };
}
export function initializeMemberSkills(
  member: Adventurer,
  seed = 1,
): Adventurer {
  if (member.skillSystemVersion === 1)
    return { ...member, equippedSkills: skillLoadout(member) };
  if (!learnedSkills(member).length) return rollStartingSkills(member, seed);
  const result = { ...member, skillSystemVersion: 1 as const };
  result.equippedSkills = skillLoadout(result);
  return result;
}
const counterNames: Record<CounterTag, string> = {
  guard: "front-line pressure",
  scout: "ambush and trap pressure",
  disrupt: "arcane pressure",
  ward: "hostile ward pressure",
  cleanse: "poison",
};
export function skillDescription(s: MemberSkill): string {
  const e = s.effects,
    parts: string[] = [];
  if (e.attack)
    parts.push(
      `Deals ${e.attack.base} + ${Math.round(e.attack.scale * 100)}% of ${e.attack.type === "magic" ? "Magic" : "Attack"} as ${e.attack.type} attack power`,
    );
  for (const [key, n] of Object.entries(e.stats ?? {}))
    parts.push(
      `Grants +${n} ${key === "hp" ? "HP" : key[0].toUpperCase() + key.slice(1)}`,
    );
  for (const [key, n] of Object.entries(e.task ?? {}))
    parts.push(`${key[0].toUpperCase() + key.slice(1)} readiness +${n}`);
  if (e.armorPenetration)
    parts.push(`Ignores ${e.armorPenetration}% of target Defense`);
  if (e.magicPenetration)
    parts.push(`Ignores ${e.magicPenetration}% of target Resistance`);
  if (e.areaDamage)
    parts.push(
      `Deals ${e.areaDamage}% more damage against groups of at least 2 enemies`,
    );
  if (e.damageReduction)
    parts.push(`Reduces incoming attack damage by ${e.damageReduction}%`);
  if (e.poisonReduction)
    parts.push(`Reduces poison damage received by ${e.poisonReduction}%`);
  if (e.partyPoisonReduction)
    parts.push(
      `Reduces poison damage for the party by ${e.partyPoisonReduction}%`,
    );
  if (e.debuffReduction)
    parts.push(
      `Reduces personal Attack, Magic and Speed debuffs by ${e.debuffReduction}%`,
    );
  if (e.healingScale)
    parts.push(
      `Restores ${e.healingFlat ?? 0} + ${e.healingScale * 100}% of Magic as recovery capacity per encounter, prioritizing the most injured allies`,
    );
  if (e.purificationTier)
    parts.push(
      `Purifies contamination up to ${["", "light", "moderate", "severe"][e.purificationTier]} severity`,
    );
  if (e.careTier)
    parts.push(
      `Provides medical care up to ${["", "light", "moderate", "severe"][e.careTier]} severity`,
    );
  for (const [family, n] of Object.entries(e.familyDamage ?? {}))
    parts.push(`Deals ${n}% more damage to ${family} targets`);
  if (e.elementalWard)
    parts.push(
      `Reduces attack damage from ${e.elementalWard.element} enemies by ${e.elementalWard.percent}%`,
    );
  for (const [tag, n] of Object.entries(e.counters ?? {}))
    if (tag !== "cleanse")
      parts.push(`Reduces ${counterNames[tag as CounterTag]} by ${n * 100}%`);
  return parts.join(". ") + ".";
}
export const memberTechniques = Object.fromEntries(
  memberSkills.flatMap((s) =>
    [s.id, s.name].map((key) => [
      key,
      {
        description: skillDescription(s),
        stats: s.effects.stats,
        task: s.effects.task,
      },
    ]),
  ),
);
