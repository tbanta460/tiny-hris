import type { Sql } from "./db";
import type { MonsterDefinition } from "@/Types/monster";
export async function readMonsters(sql: Sql, id?: string) {
  const values = id ? [id] : [];
  const monsters = await sql.query<{
    id: string;
    hp: number;
    attack: number;
    defense: number;
    magic: number;
    resistance: number;
    speed: number;
    definition: Partial<MonsterDefinition>;
  }>(
    `SELECT * FROM catalog_monsters ${id ? "WHERE id=$1" : ""} ORDER BY id LIMIT 50`,
    values,
  );
  const skills = await sql.query<{
    monster_id: string;
    id: string;
    name: string;
    description: string;
    effects: unknown[];
  }>("SELECT * FROM catalog_monster_skills ORDER BY monster_id,id");
  const habitats = await sql.query<{ monster_id: string; location_id: string }>(
    "SELECT * FROM catalog_monster_habitats ORDER BY monster_id,location_id",
  );
  return monsters.map((monster) => ({
    ...monster.definition,
    id: monster.id,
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
      .map(({ monster_id: _id, ...skill }) => skill),
    habitats: habitats
      .filter((habitat) => habitat.monster_id === monster.id)
      .map((habitat) => habitat.location_id),
  }));
}
