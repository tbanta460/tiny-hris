import { monsterSkillDescription } from "@/Data/monsterSkillEffects";
import type { Sql } from "./db";
import type {
  MonsterDefinition,
  MonsterCombatEffect,
  MonsterTier,
  MonsterFamily,
  MonsterDisposition,
} from "@/Types/monster";
export async function readMonsters(
  sql: Sql,
  id?: string,
): Promise<MonsterDefinition[]> {
  const values = id ? [id] : [];
  const monsters = await sql.query<{
    id: string;
    hp: number;
    attack: number;
    defense: number;
    magic: number;
    resistance: number;
    speed: number;
    tier: MonsterTier;
    family: MonsterFamily;
    disposition: MonsterDisposition;
    definition: Omit<MonsterDefinition, "stats" | "skills" | "habitats">;
  }>(
    `SELECT * FROM catalog_monsters ${id ? "WHERE id=$1" : ""} ORDER BY id LIMIT 50`,
    values,
  );
  const skills = await sql.query<{
    monster_id: string;
    id: string;
    name: string;
    description: string;
    effects: MonsterCombatEffect[];
  }>("SELECT * FROM catalog_monster_skills ORDER BY monster_id,id");
  const habitats = await sql.query<{ monster_id: string; location_id: string }>(
    "SELECT * FROM catalog_monster_habitats ORDER BY monster_id,location_id",
  );
  return monsters.map((monster) => ({
    ...monster.definition,
    id: monster.id,
    tier: monster.tier,
    family: monster.family,
    temperament: {
      ...monster.definition.temperament,
      disposition: monster.disposition,
    },
    stats: {
      hp: monster.hp,
      attack: monster.attack,
      defense: monster.defense,
      magic: monster.magic,
      resistance: monster.resistance,
      speed: monster.speed,
    },
    skills: skills
      .filter((skill) => skill.monster_id === monster.id)
      .map(({ monster_id: _id, ...skill }) => ({
        ...skill,
        description: monsterSkillDescription(skill),
      })),
    habitats: habitats
      .filter((habitat) => habitat.monster_id === monster.id)
      .map((habitat) => habitat.location_id),
  }));
}
