import type { Adventurer, BattleStats, GuildRequest } from "@/Types/guild";
import type { MonsterDefinition } from "@/Types/monster";

export type { MonsterDefinition } from "@/Types/monster";
export const monsters: MonsterDefinition[] = [
  {
    id: "thorn-wolf",
    combat: { movement: "ground", distance: 0 },
    name: "Serigala Duri",
    element: "Netral",
    grouping: "Bergerombol",
    behavior: "Mengejar mangsa dan menyergap rombongan di jalan hutan.",
    remains: "corpse",
    weakness: "Pertahanan tipis; serangan area memecah kawanan.",
    stats: {
      hp: 85,
      attack: 38,
      defense: 18,
      magic: 0,
      resistance: 15,
      speed: 65,
    },
    prototype: true,
    role: "Penguji pengawalan dan ancaman kawanan",
    habitats: ["mistwood", "west-road"],
    traits: ["Pemburu kawanan", "Teritorial", "Mengincar mangsa terpisah"],
    temperament: {
      aggression: 70,
      motivation: "Makanan dan perlindungan wilayah",
      approach: "Mengikuti rombongan sebelum menyerang sisi yang terbuka.",
      retreatBelowHpPercent: 30,
    },
    skills: [
      {
        id: "pack-bite",
        name: "Gigitan kawanan",
        description:
          "Attack meningkat 15% ketika jumlah monster lebih banyak daripada anggota tim.",
        effects: [
          {
            kind: "stat-percent",
            stat: "attack",
            percent: 15,
            when: "outnumbering",
          },
        ],
      },
      {
        id: "flank",
        name: "Serangan dari sisi",
        description:
          "Tekanan kesiapan 2 poin; Archer membantu mengenali pendekatan kawanan.",
        effects: [
          {
            kind: "pressure",
            points: 2,
            when: "always",
            counter: {
              job: "Archer",
              mitigation: 1,
            },
          },
        ],
      },
    ],
    worldEffects: [
      {
        id: "wolf-caravan",
        name: "Karavan menghindari kawanan",
        trigger: "while-active",
        target: "trade-route",
        affectedNeeds: ["access", "food", "health", "livelihood"],
        impact: {
          kind: "delivery-loss",
          cargo: "all",
          percent: 25,
        },
        conditions: ["active-threat", "caravan-uses-route"],
        description:
          "Kapasitas kiriman pada jalur terdampak berkurang. Pangan atau obat baru terpengaruh jika muatannya tertahan dan cadangan pengganti tidak cukup.",
      },
    ],
    aftermath: {
      cleanup:
        "Pindahkan dan tangani bangkai agar jalur kembali dapat digunakan.",
    },
  },
  {
    id: "stone-boar",
    combat: { movement: "ground", distance: 0 },
    name: "Babi Hutan Batu",
    element: "Tanah",
    grouping: "Keluarga kecil",
    behavior: "Menyeruduk penyusup, merusak ladang, dan menutup akses tambang.",
    remains: "corpse",
    weakness: "Lambat dan memiliki pertahanan sihir rendah.",
    stats: {
      hp: 160,
      attack: 58,
      defense: 66,
      magic: 12,
      resistance: 18,
      speed: 20,
    },
    prototype: true,
    role: "Penguji gangguan produksi dan penanganan bangkai",
    habitats: ["mistwood", "alderfall", "emberfall"],
    traits: [
      "Pelindung kawanan",
      "Perusak lahan",
      "Sulit dialihkan saat menyeruduk",
    ],
    temperament: {
      aggression: 80,
      motivation: "Mencari pakan dan melindungi anak",
      approach: "Menyeruduk ancaman yang mendekati kawanan.",
      retreatBelowHpPercent: 15,
    },
    skills: [
      {
        id: "stone-hide",
        name: "Kulit batu",
        description: "Defense meningkat 15% selama pertemuan.",
        effects: [
          {
            kind: "stat-percent",
            stat: "defense",
            percent: 15,
            when: "always",
          },
        ],
      },
      {
        id: "toxic-bile",
        name: "Semburan empedu beracun",
        description:
          "Tekanan kesiapan 2 poin; Priest membantu menangani paparan racun.",
        effects: [
          {
            kind: "pressure",
            points: 2,
            when: "always",
            counter: {
              job: "Priest",
              mitigation: 1,
            },
          },
        ],
      },
    ],
    worldEffects: [
      {
        id: "boar-fields",
        name: "Ladang rusak",
        trigger: "while-active",
        target: "farmland",
        affectedNeeds: ["food", "livelihood"],
        impact: {
          kind: "production-loss",
          resource: "food",
          percent: 35,
        },
        conditions: ["active-threat", "productive-farmland"],
        description:
          "Mengurangi hasil lahan yang diserang, bukan seluruh produksi wilayah. Cadangan pangan menahan dampak kekurangan.",
      },
      {
        id: "boar-worksite",
        name: "Pekerja menjauhi kawanan",
        trigger: "while-active",
        target: "worksite",
        affectedNeeds: ["safety", "livelihood"],
        impact: {
          kind: "work-disruption",
          percent: 20,
        },
        conditions: ["active-threat", "workers-exposed"],
        description:
          "Sebagian kegiatan kerja terhenti selama kawanan mengancam pekerja.",
      },
    ],
    aftermath: {
      cleanup:
        "Singkirkan dan kuburkan bangkai dengan perlindungan yang sesuai; minta bantuan petugas kesehatan.",
      hazard: {
        kind: "disease",
        delayDays: 3,
        severity: 12,
      },
    },
  },
  {
    id: "goblin-scout",
    combat: { movement: "ground", distance: 28 },
    name: "Goblin Pengintai",
    element: "Netral",
    grouping: "Bergerombol",
    behavior: "Mengintai jalur dagang, memasang jebakan, dan merampas pasokan.",
    remains: "corpse",
    weakness: "Penembak dan pengintai membantu mengenali jebakan.",
    stats: {
      hp: 75,
      attack: 32,
      defense: 22,
      magic: 0,
      resistance: 20,
      speed: 48,
    },
    prototype: true,
    role: "Penguji jebakan dan kehilangan kiriman",
    habitats: ["west-road", "mistwood"],
    traits: [
      "Oportunis",
      "Menggunakan jebakan",
      "Menghindari pertarungan terbuka",
    ],
    temperament: {
      aggression: 55,
      motivation: "Merampas muatan dengan risiko kecil",
      approach: "Memasang jebakan lalu menyerang rombongan yang terpisah.",
      retreatBelowHpPercent: 45,
    },
    skills: [
      {
        id: "rope-trap",
        name: "Jebakan tali",
        description:
          "Tekanan kesiapan 2 poin; Archer membantu menemukan jebakan.",
        effects: [
          {
            kind: "pressure",
            points: 2,
            when: "always",
            counter: {
              job: "Archer",
              mitigation: 1,
            },
          },
        ],
      },
      {
        id: "quick-escape",
        name: "Gerak penyergap",
        description: "Speed meningkat 10% selama pertemuan.",
        effects: [
          {
            kind: "stat-percent",
            stat: "speed",
            percent: 10,
            when: "always",
          },
        ],
      },
    ],
    worldEffects: [
      {
        id: "goblin-supply",
        name: "Kiriman dirampas atau tertunda",
        trigger: "while-active",
        target: "trade-route",
        affectedNeeds: ["access", "food", "health", "livelihood"],
        impact: {
          kind: "delivery-loss",
          cargo: "all",
          percent: 35,
        },
        conditions: ["active-threat", "caravan-uses-route"],
        description:
          "Mengurangi kiriman pada rute yang diganggu. Dampak lanjutan bergantung pada jenis muatan dan ketersediaan jalur pengganti.",
      },
    ],
    aftermath: {
      cleanup:
        "Amankan lokasi pertempuran dan periksa jebakan sebelum menangani bangkai.",
    },
  },
  {
    id: "marsh-slime",
    combat: { movement: "ground", distance: 0 },
    name: "Slime Rawa",
    element: "Air",
    grouping: "Bergerombol",
    behavior: "Berkumpul di sumber air dan meninggalkan lendir.",
    remains: "crystal",
    weakness: "Serangan fisik kurang efektif; sihir menembus tubuhnya.",
    stats: {
      hp: 90,
      attack: 15,
      defense: 70,
      magic: 35,
      resistance: 12,
      speed: 12,
    },
    prototype: true,
    role: "Penguji sumber air dan lawan berpertahanan fisik tinggi",
    habitats: ["river"],
    traits: [
      "Menetap di air tenang",
      "Tubuh lentur",
      "Menghambat pengambilan air",
    ],
    temperament: {
      aggression: 35,
      motivation: "Mempertahankan tempat berkumpul",
      approach: "Menempel pada makhluk yang memasuki koloni.",
      retreatBelowHpPercent: 10,
    },
    skills: [
      {
        id: "flexible-body",
        name: "Tubuh lentur",
        description:
          "Defense meningkat 10%; pertahanan sihir dasarnya tetap rendah.",
        effects: [
          {
            kind: "stat-percent",
            stat: "defense",
            percent: 10,
            when: "always",
          },
        ],
      },
      {
        id: "thick-mucus",
        name: "Lendir pekat",
        description:
          "Tekanan kesiapan 2 poin; Mage membantu memecah kelompok slime.",
        effects: [
          {
            kind: "pressure",
            points: 2,
            when: "always",
            counter: {
              job: "Mage",
              mitigation: 1,
            },
          },
        ],
      },
    ],
    worldEffects: [
      {
        id: "slime-water",
        name: "Lendir pada sumber air",
        trigger: "while-active",
        target: "water-source",
        affectedNeeds: ["food", "health"],
        impact: {
          kind: "exposure",
          hazard: "poison",
          severity: 10,
        },
        conditions: ["active-threat", "water-used-by-residents"],
        description:
          "Sumber air yang benar-benar digunakan warga berisiko terpapar. Air dan kesehatan memerlukan penanganan sesuai lokasi koloni.",
      },
    ],
    aftermath: {
      cleanup:
        "Kumpulkan kristal dan periksa sisa lendir pada sumber air; kristal bukan bangkai membusuk.",
    },
  },
  {
    id: "spore-moth",
    combat: { movement: "flying", distance: 18 },
    name: "Ngengat Spora",
    element: "Angin",
    grouping: "Bergerombol",
    behavior:
      "Menyebarkan spora saat menyerang. Spora yang tertinggal perlu ditangani.",
    remains: "crystal",
    weakness:
      "Tubuh rapuh; Mage mengatasi kelompok, Priest membantu pemulihan.",
    stats: {
      hp: 55,
      attack: 12,
      defense: 10,
      magic: 52,
      resistance: 28,
      speed: 60,
    },
    prototype: true,
    role: "Penguji paparan racun dan pasokan bahan obat",
    habitats: ["mistwood"],
    traits: [
      "Terbang bergerombol",
      "Melepas spora saat terancam",
      "Menghalangi pengumpulan herba",
    ],
    temperament: {
      aggression: 45,
      motivation: "Melindungi tempat berkembang biak",
      approach: "Membentuk awan spora di sekitar pengganggu.",
      retreatBelowHpPercent: 40,
    },
    skills: [
      {
        id: "spore-cloud",
        name: "Awan spora",
        description:
          "Tekanan kesiapan 2 poin; Priest membantu menghadapi paparan spora.",
        effects: [
          {
            kind: "pressure",
            points: 2,
            when: "always",
            counter: {
              job: "Priest",
              mitigation: 1,
            },
          },
        ],
      },
      {
        id: "swarm-wings",
        name: "Kepakan kawanan",
        description:
          "Magic meningkat 10% ketika jumlah monster melebihi anggota tim.",
        effects: [
          {
            kind: "stat-percent",
            stat: "magic",
            percent: 10,
            when: "outnumbering",
          },
        ],
      },
    ],
    worldEffects: [
      {
        id: "moth-herbs",
        name: "Pengumpulan herba terhenti",
        trigger: "while-active",
        target: "herb-site",
        affectedNeeds: ["health", "livelihood", "access"],
        impact: {
          kind: "production-loss",
          resource: "medicine",
          percent: 30,
        },
        conditions: ["active-threat", "medicinal-plants-present"],
        description:
          "Mengurangi hasil pengumpulan bahan obat di lokasi kawanan. Kelangkaan bergantung pada persediaan dan sumber alternatif.",
      },
      {
        id: "moth-spores",
        name: "Paparan spora",
        trigger: "while-active",
        target: "herb-site",
        affectedNeeds: ["health"],
        impact: {
          kind: "exposure",
          hazard: "poison",
          severity: 8,
        },
        conditions: ["active-threat", "workers-exposed"],
        description:
          "Pekerja yang memasuki area tanpa perlindungan dapat terpapar. Paparan racun tidak otomatis menjadi wabah menular.",
      },
    ],
    aftermath: {
      cleanup:
        "Angkut kristal dan periksa spora yang masih tertinggal. Risiko spora berbeda dari pembusukan bangkai.",
    },
  },
  {
    id: "ruin-golem",
    combat: { movement: "ground", distance: 0 },
    name: "Golem Reruntuhan",
    element: "Tanah",
    grouping: "Soliter",
    behavior: "Menjaga ruang tersegel dan menghalangi pintu reruntuhan.",
    remains: "crystal",
    weakness: "Archer membidik inti, Mage menghadapi lapisan batu.",
    stats: {
      hp: 240,
      attack: 64,
      defense: 85,
      magic: 40,
      resistance: 35,
      speed: 10,
    },
    prototype: true,
    role: "Penguji lawan soliter dan pengamanan lokasi kerja",
    habitats: ["silverdeep", "northwatch"],
    traits: ["Penjaga lokasi", "Lambat", "Inti dapat dibidik"],
    temperament: {
      aggression: 60,
      motivation: "Mempertahankan ruang yang dijaga",
      approach: "Aktif ketika penyusup melewati batas penjagaan.",
      retreatBelowHpPercent: 0,
    },
    skills: [
      {
        id: "stone-slam",
        name: "Hantaman batu",
        description: "Attack meningkat 10% selama pertemuan.",
        effects: [
          {
            kind: "stat-percent",
            stat: "attack",
            percent: 10,
            when: "always",
          },
        ],
      },
      {
        id: "arcane-core",
        name: "Inti arkanum",
        description:
          "Tekanan kesiapan 3 poin; Archer membantu membidik inti yang terbuka.",
        effects: [
          {
            kind: "pressure",
            points: 3,
            when: "always",
            counter: {
              job: "Archer",
              mitigation: 1,
            },
          },
        ],
      },
    ],
    worldEffects: [
      {
        id: "golem-site",
        name: "Lokasi tidak dapat dikerjakan dengan aman",
        trigger: "while-active",
        target: "worksite",
        affectedNeeds: ["safety", "livelihood", "access"],
        impact: {
          kind: "work-disruption",
          percent: 60,
        },
        conditions: ["active-threat", "workers-exposed"],
        description:
          "Menghambat kegiatan di lokasi yang dijaga. Dampak akses berlaku jika area tersebut memang harus dilalui.",
      },
    ],
    aftermath: {
      cleanup:
        "Angkut kristal inti dan pastikan sisa struktur aman sebelum pekerja kembali.",
    },
  },
];
export const monsterById = (id: string) =>
  monsters.find((monster) => monster.id === id);
export const battleLabels: Record<keyof BattleStats, string> = {
  hp: "HP",
  attack: "Attack",
  defense: "Defense",
  magic: "Magic",
  resistance: "Resistance",
  speed: "Speed",
};
export function adventurerBattleStats(member: Adventurer): BattleStats {
  const { strength, agility, vitality, intelligence, willpower, perception } =
    member.attributes;
  return {
    hp: Math.round(60 + vitality * 2 + member.level * 4),
    attack: Math.round(
      (member.job === "Archer" ? agility * 0.7 + perception * 0.3 : strength) +
        member.level * 0.4,
    ),
    defense: Math.round(
      vitality * 0.6 +
        strength * 0.25 +
        (member.job === "Warrior" ? 18 : 0) +
        member.level * 0.2,
    ),
    magic: Math.round(
      (intelligence * 0.7 + willpower * 0.3) *
        (member.job === "Mage" || member.job === "Priest" ? 1.2 : 0.5) +
        member.level * 0.35,
    ),
    resistance: Math.round(
      willpower * 0.65 + intelligence * 0.25 + member.level * 0.2,
    ),
    speed: Math.round(agility * 0.8 + perception * 0.2 + member.level * 0.1),
  };
}

export function encounterSkillProfile(
  monster: MonsterDefinition,
  count: number,
  members: Adventurer[],
) {
  const stats = { ...monster.stats };
  const bonuses: Partial<Record<keyof BattleStats, number>> = {};
  let pressure = 0;
  let poisonPercent = 0;
  const notes: { skillId: string; text: string; countered: boolean }[] = [];
  for (const skill of monster.skills) {
    for (const effect of skill.effects) {
      if (effect.when === "outnumbering" && count <= members.length) continue;
      if (effect.kind === "stat-percent") {
        bonuses[effect.stat] = (bonuses[effect.stat] ?? 0) + effect.percent;
        notes.push({
          skillId: skill.id,
          text: `${skill.name}: ${battleLabels[effect.stat]} +${effect.percent}%.`,
          countered: false,
        });
      } else if (effect.kind === "poison") {
        const countered = members.some(
          (member) => member.job === effect.counter.job,
        );
        const remaining =
          effect.percent * (countered ? 1 - effect.counter.mitigation : 1);
        poisonPercent += remaining;
        notes.push({
          skillId: skill.id,
          text: `${skill.name}: racun ${remaining.toFixed(1)}% HP per ronde${countered ? ` · ditangani ${effect.counter.job}` : ""}.`,
          countered,
        });
      } else {
        const countered = members.some(
          (member) => member.job === effect.counter.job,
        );
        const remaining =
          effect.points * (countered ? 1 - effect.counter.mitigation : 1);
        pressure += remaining;
        notes.push({
          skillId: skill.id,
          text: countered
            ? `${skill.name}: ditangani oleh ${effect.counter.job}.`
            : `${skill.name}: tekanan ${remaining} poin; pertimbangkan ${effect.counter.job}.`,
          countered,
        });
      }
    }
  }
  for (const stat of Object.keys(bonuses) as (keyof BattleStats)[]) {
    stats[stat] = Math.round(stats[stat] * (1 + bonuses[stat]! / 100));
  }
  return { stats, pressure, notes, poisonPercent };
}

export function encounterAdvantage(
  members: Adventurer[],
  request: GuildRequest,
) {
  const monster = request.encounter && monsterById(request.encounter.monsterId);
  if (!monster || !members.length) return 0;
  const profile = encounterSkillProfile(
    monster,
    request.encounter!.count,
    members,
  );
  const enemy = profile.stats;
  const stats = members.map(adventurerBattleStats);
  const attack =
    stats.reduce((sum, entry) => sum + entry.attack, 0) / stats.length;
  const magic =
    stats.reduce((sum, entry) => sum + entry.magic, 0) / stats.length;
  const physical = (attack - enemy.defense) / 12;
  const magical = (magic - enemy.resistance) / 12;
  const average = (key: keyof BattleStats) =>
    stats.reduce((sum, entry) => sum + entry[key], 0) / stats.length;
  const incoming =
    Math.max(5, enemy.attack - average("defense") * 0.4) +
    Math.max(0, enemy.magic - average("resistance") * 0.4);
  const endurance =
    (average("hp") - enemy.hp - incoming * request.encounter!.count) / 90;
  const tempo = (average("speed") - enemy.speed) / 30;
  const support = members.some((member) => member.job === "Priest") ? 2 : 0;
  const area =
    monster.grouping === "Bergerombol" &&
    members.some((member) => member.job === "Mage")
      ? 3
      : 0;
  const pressure = Math.max(0, (request.encounter!.count - members.length) * 2);
  return Math.max(
    -15,
    Math.min(
      12,
      Math.round(
        (physical + magical) / 2 +
          endurance +
          tempo +
          support +
          area -
          profile.pressure -
          pressure,
      ),
    ),
  );
}
