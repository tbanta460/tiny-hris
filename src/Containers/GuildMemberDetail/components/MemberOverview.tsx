"use client";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import MemberSkills from "./MemberSkills";
import { memberBattleProfile } from "@/Data/mission";
import { ATTRIBUTE_LABELS } from "@/Data/guildPrototype";
import { Meter, Panel } from "@/Components/GuildUI";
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
            Derived from attributes, job, level, equipped skills, condition, and
            worn equipment. Physical range {
              profile.capabilities.physicalRange
            }{" "}
            m · magic {profile.capabilities.magicRange} m.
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
      <MemberSkills key={member.id} member={member} />
    </div>
  );
}
