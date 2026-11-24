"use client";
import type { Adventurer, GuildRequest } from "@/Types/guild";
import { taskProfile } from "@/Data/guildPrototype";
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
  request,
}: {
  members: Adventurer[];
  options: MissionOptions;
  onChange: (value: MissionOptions) => void;
  disabled?: boolean;
  request?: GuildRequest;
}) {
  const combat = !request || !!request.encounter;
  const relevantSkills = (member: Adventurer) =>
    learnedSkills(member).filter((skill) => {
      if (skill.kind !== "active") return false;
      if (!request || combat) return true;
      const effects = skill.effects;
      return !!(
        effects.task?.[taskProfile(request).specialty] ||
        ((request.epidemicAction || request.forestAction === "suppress") &&
          (effects.healingFlat || effects.healingScale)) ||
        (request.epidemicAction === "purify" && effects.purificationTier) ||
        (request.epidemicAction === "care" && effects.careTier)
      );
    });
  const choices = combat
    ? members
    : members.filter((member) => relevantSkills(member).length > 0);
  if (!combat && !choices.length) return null;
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
      aria-label={combat ? "Tactics and carried skills" : "Task skills"}
    >
      {combat ? (
        <>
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
          <p className="g-section-note">
            {tacticalDescriptions[options.tactics]}
          </p>
        </>
      ) : (
        <h3>Task skills</h3>
      )}
      {choices.map((member) => {
        const active =
          options.activeSkills?.[member.id] ?? skillLoadout(member).active;
        const skills = relevantSkills(member);
        const shownActive = combat
          ? active
          : active.filter((id) => skills.some((skill) => skill.id === id));
        return (
          <details key={member.id} className="c-fold mission-skill-choice">
            <summary>
              {member.name} · {shownActive.length}/2{" "}
              {combat ? "active skills" : "task skills"}
            </summary>
            <p className="g-section-note">
              Choose up to 2. Equipped passive skills remain available.
            </p>
            {skills.map((skill) => (
              <label key={skill.id} className="mission-skill-option">
                <input
                  type="checkbox"
                  aria-label={`${member.name}: ${skill.name}`}
                  checked={active.includes(skill.id)}
                  disabled={
                    disabled ||
                    (!active.includes(skill.id) && shownActive.length >= 2)
                  }
                  onChange={(e) =>
                    onChange({
                      ...options,
                      activeSkills: {
                        ...options.activeSkills,
                        [member.id]: e.target.checked
                          ? [...shownActive, skill.id]
                          : shownActive.filter((id) => id !== skill.id),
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
