"use client";
import type { Adventurer } from "@/Types/guild";
import type { MissionOptions, TacticalPreset } from "@/Types/mission";
import {
  learnedSkills,
  skillDescription,
  skillLoadout,
} from "@/Data/memberSkills";
import {
  choosePresetSkills,
  skillCategory,
  tacticalDescriptions,
  tacticalLabels,
} from "@/Data/tactics";

export default function MissionTactics({
  members,
  options,
  onChange,
  disabled = false,
}: {
  members: Adventurer[];
  options: MissionOptions;
  onChange: (value: MissionOptions) => void;
  disabled?: boolean;
}) {
  const preset = (tactics: TacticalPreset) =>
    onChange({
      tactics,
      activeSkills: Object.fromEntries(
        members.map((member) => [
          member.id,
          choosePresetSkills(member, tactics),
        ]),
      ),
    });
  return (
    <section
      className="mission-tactics"
      aria-label="Tactics and carried skills"
    >
      <h3>Tactical preset</h3>
      <div className="skills-tabs">
        {Object.entries(tacticalLabels).map(([id, label]) => (
          <button
            type="button"
            key={id}
            disabled={disabled}
            aria-pressed={options.tactics === id}
            onClick={() => preset(id as TacticalPreset)}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="g-section-note">{tacticalDescriptions[options.tactics]}</p>
      {members.map((member) => {
        const active =
          options.activeSkills?.[member.id] ?? skillLoadout(member).active;
        return (
          <details key={member.id} className="c-fold mission-skill-choice">
            <summary>
              {member.name} · {active.length}/2 active skills
            </summary>
            <p className="g-section-note">
              Choose up to 2. Equipped passive skills remain available.
            </p>
            {learnedSkills(member)
              .filter((s) => s.kind === "active")
              .map((skill) => (
                <label key={skill.id} className="mission-skill-option">
                  <input
                    type="checkbox"
                    aria-label={`${member.name}: ${skill.name}`}
                    checked={active.includes(skill.id)}
                    disabled={
                      disabled ||
                      (!active.includes(skill.id) && active.length >= 2)
                    }
                    onChange={(e) =>
                      onChange({
                        ...options,
                        activeSkills: {
                          ...options.activeSkills,
                          [member.id]: e.target.checked
                            ? [...active, skill.id]
                            : active.filter((id) => id !== skill.id),
                        },
                      })
                    }
                  />
                  <span>
                    <strong>{skill.name}</strong>
                    <small>
                      {skillCategory(skill)} · Tier {skill.tier}
                    </small>
                    <span>{skillDescription(skill)}</span>
                  </span>
                </label>
              ))}
          </details>
        );
      })}
    </section>
  );
}
