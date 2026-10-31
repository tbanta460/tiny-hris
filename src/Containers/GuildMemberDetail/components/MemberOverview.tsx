import { Sparkles } from "lucide-react";
import { ATTRIBUTE_LABELS } from "@/Data/guildPrototype";
import { Badge, Meter, Panel } from "@/Components/GuildUI";
import type { Adventurer, Attribute } from "@/Types/guild";

export default function MemberOverview({ member }: { member: Adventurer }) {
  return (
    <div className="g-stack">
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
              <strong>{member.attributes[key]}</strong>
              <Meter
                value={member.attributes[key]}
                label={ATTRIBUTE_LABELS[key]}
              />
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Teknik yang dikuasai">
        <div className="g-skill-list">
          {member.skills.map((skill, index) => (
            <article className="g-skill" key={skill}>
              <span>
                <Sparkles size={17} />
              </span>
              <div>
                <h3>{skill}</h3>
                <p>
                  {index === 0
                    ? "Teknik inti job · Penguasaan lapangan"
                    : "Teknik pendukung · Membantu kesiapan tim"}
                </p>
              </div>
              <Badge tone="green">Dikuasai</Badge>
            </article>
          ))}
        </div>
      </Panel>
    </div>
  );
}
