"use client";
import { choosePresetSkills, tacticalLabels } from "@/Data/tactics";
import type { TacticalPreset } from "@/Types/mission";
import { useState } from "react";
import { Button, Panel } from "@/Components/GuildUI";
import SkillCard from "@/Components/MemberSkills/SkillCard";
import {
  jobAbilities,
  learnedSkills,
  skillLoadout,
  skillSlots,
} from "@/Data/memberSkills";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import type { Adventurer } from "@/Types/guild";
import type { SkillKind } from "@/Types/skills";

export default function MemberSkills({ member }: { member: Adventurer }) {
  const state = useGuildData();
  const [load, setLoad] = useState(() => skillLoadout(member));
  const known = learnedSkills(member),
    current = skillLoadout(member);
  const dirty = JSON.stringify(current) !== JSON.stringify(load);
  const locked = state.busy || !["ready", "rest"].includes(member.status);
  const ability = jobAbilities[member.job];
  const toggle = (kind: SkillKind, id: string) =>
    setLoad((previous) => ({
      ...previous,
      [kind]: previous[kind].includes(id)
        ? previous[kind].filter((value) => value !== id)
        : [...previous[kind], id],
    }));
  return (
    <Panel title="Skills & loadout">
      <div className="member-skill-panel">
        <div className="skills-tabs">
          {Object.entries(tacticalLabels).map(([id, label]) => (
            <button
              type="button"
              key={id}
              disabled={locked}
              onClick={() =>
                setLoad((current) => ({
                  ...current,
                  active: choosePresetSkills(member, id as TacticalPreset),
                }))
              }
            >
              {label}
            </button>
          ))}
        </div>
        <div className="skill-innate">
          <strong>{ability.name}</strong>
          <small>Innate · always available</small>
          <p>{ability.description}</p>
        </div>
        {(["active", "passive"] as const).map((kind) => (
          <fieldset key={kind} className="skill-loadout-group">
            <legend>
              {kind === "active" ? "Active" : "Passive"} · {load[kind].length}/
              {skillSlots[kind]}
            </legend>
            {known
              .filter((s) => s.kind === kind)
              .map((s) => (
                <div key={s.id} className="skill-loadout-row">
                  <label>
                    <input
                      type="checkbox"
                      aria-label={`Equip ${s.name}`}
                      checked={load[kind].includes(s.id)}
                      disabled={
                        locked ||
                        (!load[kind].includes(s.id) &&
                          load[kind].length >= skillSlots[kind])
                      }
                      onChange={() => toggle(kind, s.id)}
                    />
                    <span className="sr-only">Equip {s.name}</span>
                  </label>
                  <SkillCard skill={s} carried={current[kind].includes(s.id)} />
                </div>
              ))}
            {!known.some((s) => s.kind === kind) ? (
              <p>No {kind} skills learned.</p>
            ) : null}
          </fieldset>
        ))}
        <div className="g-drawer-actions">
          <Button
            disabled={locked || !dirty}
            onClick={() => state.runCommand(["equipSkills", member.id, load])}
          >
            Save loadout
          </Button>
          {dirty ? (
            <Button
              variant="secondary"
              disabled={state.busy}
              onClick={() => setLoad(current)}
            >
              Discard changes
            </Button>
          ) : null}
        </div>
        {!locked ? (
          <p className="g-section-note">
            Active skills are used automatically during assignments. Only
            equipped skills contribute.
          </p>
        ) : (
          <p className="g-section-note">
            Change this loadout after the member returns.
          </p>
        )}
      </div>
    </Panel>
  );
}
