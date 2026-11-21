"use client";
import { trainingAttributeCap } from "@/Data/memberBalance";
import SkillStudyForm from "./SkillStudyForm";
import { useState } from "react";
import { Button } from "@/Components/GuildUI";
import ServicePrice from "@/Components/GuildUI/ServicePrice";
import { ATTRIBUTE_LABELS } from "@/Data/guildPrototype";
import {
  trainingAttributes,
  trainingPreview,
  trainingPrograms,
} from "@/Data/education";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import type { Adventurer, Attribute, Institution } from "@/Types/guild";

export default function TrainingForm({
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
  const [mode, setMode] = useState<"attributes" | "skills">("attributes");
  const state = useGuildData();
  const initial: Attribute = {
    Warrior: "strength",
    Archer: "perception",
    Mage: "intelligence",
    Priest: "willpower",
  }[member.job] as Attribute;
  const [attributes, setAttributes] = useState<Attribute[]>([initial]);
  const [single, setSingle] = useState<"short" | "intensive">("short");
  const selection = {
    program: attributes.length > 1 ? ("combined" as const) : single,
    attributes,
  };
  const preview = trainingPreview(member, selection, institution, state.day);
  const tabs = (
    <div className="skills-tabs" role="tablist" aria-label="Academy program">
      <button
        role="tab"
        aria-selected={mode === "attributes"}
        onClick={() => setMode("attributes")}
      >
        Attributes
      </button>
      <button
        role="tab"
        aria-selected={mode === "skills"}
        onClick={() => setMode("skills")}
      >
        Learn a skill
      </button>
    </div>
  );
  if (mode === "skills")
    return (
      <>
        {tabs}
        <SkillStudyForm
          member={member}
          institution={institution}
          full={full}
          onClose={onClose}
        />
      </>
    );
  return (
    <div className="member-training-form">
      {tabs}
      <fieldset>
        <legend>
          {" "}
          Attributes to train <small>· maximum 3</small>
        </legend>
        <div className="member-training-choices">
          {trainingAttributes.map((attribute) => (
            <label key={attribute}>
              <input
                type="checkbox"
                checked={attributes.includes(attribute)}
                disabled={
                  member.attributes[attribute] >=
                    trainingAttributeCap(member) ||
                  (attributes.length >= 3 && !attributes.includes(attribute))
                }
                onChange={(event) =>
                  setAttributes((current) =>
                    event.target.checked
                      ? [...current, attribute]
                      : current.filter((a) => a !== attribute),
                  )
                }
              />
              <span>{ATTRIBUTE_LABELS[attribute]}</span>
              <strong>{member.attributes[attribute]}</strong>
            </label>
          ))}
        </div>
      </fieldset>
      {attributes.length <= 1 ? (
        <label className="member-shop-label">
          Program
          <select
            className="g-select"
            value={single}
            onChange={(event) =>
              setSingle(event.target.value as "short" | "intensive")
            }
          >
            <option value="short">{trainingPrograms.short.label}</option>
            <option value="intensive">
              {trainingPrograms.intensive.label}
            </option>
          </select>
        </label>
      ) : (
        <p>Combined training · {attributes.length} attributes</p>
      )}
      {preview ? (
        <section className="member-training-preview" aria-live="polite">
          <h3>Training gains</h3>
          {attributes.map((attribute) => (
            <div key={attribute}>
              <span>{ATTRIBUTE_LABELS[attribute]}</span>
              <strong>
                {member.attributes[attribute]} →{" "}
                {member.attributes[attribute] + (preview.gains[attribute] ?? 0)}{" "}
                <small>(+{preview.gains[attribute]})</small>
              </strong>
            </div>
          ))}
          <div>
            <span>Duration</span>
            <strong>
              {preview.baseDays !== preview.endDay - state.day ? (
                <>
                  <del>{preview.baseDays} days</del> →{" "}
                </>
              ) : null}
              {preview.endDay - state.day} days · returns on day{" "}
              {preview.endDay}
            </strong>
          </div>
          <div>
            <span>Certification progress</span>
            <strong>+{preview.rankXp}</strong>
          </div>
          <div>
            <span>Paid from guild funds</span>
            <ServicePrice
              base={preview.baseCost ?? preview.cost}
              amount={preview.cost}
            />
          </div>
        </section>
      ) : (
        <p role="status">
          Choose 1–3 attributes below {trainingAttributeCap(member)}.
        </p>
      )}
      <p className="g-section-note">
        {" "}
        Members cannot take assignments while studying.{" "}
      </p>
      <div className="g-drawer-actions">
        <Button variant="secondary" onClick={onClose}>
          {" "}
          Close{" "}
        </Button>
        <Button
          disabled={state.busy || full || !preview || state.gold < preview.cost}
          onClick={async () => {
            if (await state.schedule(member.id, institution.id, selection))
              onClose();
          }}
        >
          {" "}
          Enroll in training{" "}
        </Button>
      </div>
      {preview && state.gold < preview.cost ? (
        <p role="status">Insufficient guild funds.</p>
      ) : null}
    </div>
  );
}
