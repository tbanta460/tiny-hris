"use client";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { memberTechniques } from "@/Data/memberSkills";
import { memberBattleProfile } from "@/Data/mission";
import { Sparkles } from "lucide-react";
import { ATTRIBUTE_LABELS } from "@/Data/guildPrototype";
import { Badge, Meter, Panel } from "@/Components/GuildUI";
import type { Adventurer, Attribute } from "@/Types/guild";
import { battleLabels } from "@/Data/monsters";

export default function MemberOverview({ member }: { member: Adventurer }) {
  const equipment = useGuildData((state) => state.equipment);
  const profile = memberBattleProfile(member, equipment);
  return (
    <div className="g-stack">
      <Panel title="Combat stats" eyebrow="ASSIGNMENT PREPARATION">
        <div className="w-member-battle">
          <dl className="w-battle-stats">
            {Object.entries(battleLabels).map(([key, label]) => (
              <div key={key}>
                <dt>{key === "hp" ? "Maximum HP" : label}</dt>
                <dd>{profile.stats[key as keyof typeof battleLabels]}</dd>
              </div>
            ))}
          </dl>
          <p>
            {" "}
            Derived from attributes, job, level, techniques, condition, and worn
            equipment. Physical range {profile.capabilities.physicalRange} m ·
            magic {profile.capabilities.magicRange} m.
          </p>
        </div>
      </Panel>
      <Panel title="Base attributes" eyebrow="POTENTIAL & DEVELOPMENT">
        <div className="g-attribute-grid">
          {(Object.keys(member.attributes) as Attribute[]).map((key) => (
            <div className="g-attribute" key={key}>
              <span>{ATTRIBUTE_LABELS[key]}</span>
              <strong>{profile.attributes[key]}</strong>
              {profile.attributes[key] !== member.attributes[key] ? (
                <small>
                  {" "}
                  Base {member.attributes[key]} · equipment +{" "}
                  {profile.attributes[key] - member.attributes[key]}
                </small>
              ) : null}
              {member.statScale !== 2 ? (
                <Meter
                  value={profile.attributes[key]}
                  label={ATTRIBUTE_LABELS[key]}
                />
              ) : null}
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Learned techniques">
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
                    "This technique has no additional effect yet."}
                </p>
              </div>
              <Badge tone={memberTechniques[skill] ? "green" : "neutral"}>
                {memberTechniques[skill] ? "Active" : "Record"}
              </Badge>
            </article>
          ))}
        </div>
      </Panel>
    </div>
  );
}
