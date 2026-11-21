"use client";
import { useState } from "react";
import { Button } from "@/Components/GuildUI";
import SkillCard from "@/Components/MemberSkills/SkillCard";
import { skillById } from "@/Data/memberSkills";
import { skillFocusLabels, skillStudyPreview } from "@/Data/skillTraining";
import { formatMoney } from "@/Data/currency";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import type { Adventurer, Institution } from "@/Types/guild";
import type { SkillFocus } from "@/Types/skills";

export default function SkillStudyForm({
  member,
  institution,
  full,
  onClose,
}: {
  member: Adventurer;
  institution: Institution;
  full: boolean;
  onClose: () => void;
}) {
  const state = useGuildData();
  const [focus, setFocus] = useState<SkillFocus>("support");
  const preview = skillStudyPreview(member, institution, focus, state.day);
  return (
    <div className="member-training-form">
      <label className="member-shop-label">
        Study field
        <select
          className="g-select"
          value={focus}
          onChange={(e) => setFocus(e.target.value as SkillFocus)}
        >
          {Object.entries(skillFocusLabels).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {preview ? (
        <>
          <p>
            Learn one random skill from the options below. Each option has an
            equal chance; learned skills are excluded.
          </p>
          <div className="skill-study-options">
            {preview.pool.map((id) => (
              <SkillCard key={id} skill={skillById(id)!} />
            ))}
          </div>
          <div className="member-training-preview">
            <div>
              <span>Duration</span>
              <strong>
                {preview.endDay - state.day}{" "}
                {preview.endDay - state.day === 1 ? "day" : "days"} · returns on
                day {preview.endDay}
              </strong>
            </div>
            <div>
              <span>Guild funds</span>
              <strong>{formatMoney(preview.cost)}</strong>
            </div>
          </div>
          <p className="g-section-note">
            Skills have fixed tiers. Learning a new skill does not change the
            current loadout.
          </p>
        </>
      ) : (
        <p role="status">All skills in this field have been learned.</p>
      )}
      <div className="g-drawer-actions">
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
        <Button
          disabled={
            state.busy || full || !preview || state.gold < (preview?.cost ?? 0)
          }
          onClick={async () => {
            if (
              await state.runCommand([
                "studySkill",
                member.id,
                institution.id,
                focus,
              ])
            )
              onClose();
          }}
        >
          Enroll in skill study
        </Button>
      </div>
      {preview && state.gold < preview.cost ? (
        <p role="status">Insufficient guild funds.</p>
      ) : null}
    </div>
  );
}
