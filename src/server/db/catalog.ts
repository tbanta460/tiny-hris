import type { Sql } from "./index";
import { worldLocations } from "@/Data/world";
import { monsters } from "@/Data/monsters";
import { forestZones } from "@/Data/forests";
import { equipmentTemplates } from "@/Data/equipment";
export async function seedCatalog(sql: Sql, classification = false) {
  for (const location of worldLocations) {
    await sql.query(
      "INSERT INTO catalog_locations(id,name,kind,population,definition) VALUES($1,$2,$3,$4,$5::jsonb) ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,kind=EXCLUDED.kind,population=EXCLUDED.population,definition=EXCLUDED.definition",
      [
        location.id,
        location.name,
        location.kind,
        location.population ?? null,
        JSON.stringify(location),
      ],
    );
    for (const site of location.sites)
      await sql.query(
        "INSERT INTO catalog_sites(id,location_id,name) VALUES($1,$2,$3) ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name",
        [`${location.id}/${site.id}`, location.id, site.name],
      );
  }
  for (const monster of monsters) {
    const { skills, stats, habitats, ...definition } = monster;
    await sql.query(
      "INSERT INTO catalog_monsters(id,name,element,hp,attack,defense,magic,resistance,speed,definition) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb) ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,element=EXCLUDED.element,hp=EXCLUDED.hp,attack=EXCLUDED.attack,defense=EXCLUDED.defense,magic=EXCLUDED.magic,resistance=EXCLUDED.resistance,speed=EXCLUDED.speed,definition=EXCLUDED.definition",
      [
        monster.id,
        monster.name,
        monster.element,
        stats.hp,
        stats.attack,
        stats.defense,
        stats.magic,
        stats.resistance,
        stats.speed,
        JSON.stringify(definition),
      ],
    );
    if (classification)
      await sql.query(
        "UPDATE catalog_monsters SET tier=$2,family=$3,disposition=$4 WHERE id=$1",
        [
          monster.id,
          monster.tier,
          monster.family,
          monster.temperament.disposition,
        ],
      );
    for (const skill of skills)
      await sql.query(
        "INSERT INTO catalog_monster_skills(monster_id,id,name,description,effects) VALUES($1,$2,$3,$4,$5::jsonb) ON CONFLICT(monster_id,id) DO UPDATE SET name=EXCLUDED.name,description=EXCLUDED.description,effects=EXCLUDED.effects",
        [
          monster.id,
          skill.id,
          skill.name,
          skill.description,
          JSON.stringify(skill.effects),
        ],
      );
    for (const location of habitats)
      await sql.query(
        "INSERT INTO catalog_monster_habitats(monster_id,location_id) VALUES($1,$2) ON CONFLICT DO NOTHING",
        [monster.id, location],
      );
  }
  for (const zone of forestZones)
    await sql.query(
      "INSERT INTO catalog_forest_zones(id,location_id,name) VALUES($1,$2,$3) ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,location_id=EXCLUDED.location_id",
      [zone.id, zone.locationId, zone.name],
    );
  for (const [id, item] of Object.entries(equipmentTemplates))
    await sql.query(
      "INSERT INTO catalog_equipment(id,name,slot,rarity,price,modifiers) VALUES($1,$2,$3,$4,$5,$6::jsonb) ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,slot=EXCLUDED.slot,rarity=EXCLUDED.rarity,price=EXCLUDED.price,modifiers=EXCLUDED.modifiers",
      [
        id,
        item.name,
        item.slot,
        item.rarity,
        item.price,
        JSON.stringify(item.combat),
      ],
    );
}
