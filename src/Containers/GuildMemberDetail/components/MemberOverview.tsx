"use client";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { memberTechniques } from "@/Data/memberSkills";
import { memberBattleProfile } from "@/Data/mission";
import { Sparkles } from "lucide-react";
import { ATTRIBUTE_LABELS } from "@/Data/guildPrototype";
import { Badge, Meter, Panel } from "@/Components/GuildUI";
import type { Adventurer, Attribute } from "@/Types/guild";
import { battleLabels } from "@/Data/monsters";

export default function MemberOverview({ member }: { member: Adventurer }) {
  const equipment = useGuildPrototypeStore((state) => state.equipment);
  const profile = memberBattleProfile(member, equipment);
  return (
    <div className="g-stack">
      <Panel title="Status tempur" eyebrow="PERSIAPAN PENUGASAN">
        <div className="w-member-battle">
          <dl className="w-battle-stats">
            {Object.entries(battleLabels).map(([key, label]) => (
              <div key={key}>
                <dt>{label}</dt>
                <dd>{profile.stats[key as keyof typeof battleLabels]}</dd>
              </div>
            ))}
          </dl>
          <p>
            Dihitung dari atribut, job, level, teknik, kondisi, dan perlengkapan
            yang dipakai. Jangkauan fisik {profile.capabilities.physicalRange} m
            · sihir {profile.capabilities.magicRange} m.
          </p>
        </div>
      </Panel>
      <Panel title="Di balik nama seorang petualang" eyebrow="LATAR BELAKANG">
        <div className="g-bio">
          <p>{member.bio}</p>
          <div className="g-traits">
            {member.traits.map((trait) => (
              <Badge key={trait}>{trait}</Badge>
            ))}
          </div>
          <div className="g-ambition">“{member.ambition}”</div>
        </div>
      </Panel>
      <Panel title="Kemampuan dasar" eyebrow="POTENSI & PERKEMBANGAN">
        <div className="g-attribute-grid">
          {(Object.keys(member.attributes) as Attribute[]).map((key) => (
            <div className="g-attribute" key={key}>
              <span>{ATTRIBUTE_LABELS[key]}</span>
              <strong>{profile.attributes[key]}</strong>
              {profile.attributes[key] !== member.attributes[key] ? (
                <small>
                  Dasar {member.attributes[key]} · peralatan +
                  {profile.attributes[key] - member.attributes[key]}
                </small>
              ) : null}
              <Meter
                value={profile.attributes[key]}
                label={ATTRIBUTE_LABELS[key]}
              />
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Teknik yang dikuasai">
        <div className="g-skill-list">
          {member.skills.map((skill) => (
            <article className="g-skill" key={skill}>
              <span>
                <Sparkles size={17} />
              </span>
              <div>
                <h3>{skill}</h3>
                <p>
                  {memberTechniques[skill]?.description ??
                    "Teknik ini belum memiliki efek tambahan."}
                </p>
              </div>
              <Badge tone={memberTechniques[skill] ? "green" : "neutral"}>
                {memberTechniques[skill] ? "Aktif" : "Catatan"}
              </Badge>
            </article>
          ))}
        </div>
      </Panel>
    </div>
  );
}
