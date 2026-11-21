"use client";
import { formatMoney } from "@/Data/currency";
import { useCallback } from "react";
import { ArrowRight, UsersRound } from "lucide-react";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import {
  graduateQualityLabels,
  graduationPeriod,
} from "@/Data/academyGraduation";
import { learnedSkills, jobAbilities } from "@/Data/memberSkills";
import SkillCard from "@/Components/MemberSkills/SkillCard";
import { equipmentSummary, makeEquipment } from "@/Data/equipment";
import { ATTRIBUTE_LABELS } from "@/Data/guildPrototype";
import {
  Badge,
  Button,
  Drawer,
  JobLabel,
  Meter,
  Portrait,
} from "@/Components/GuildUI";
import type { Attribute } from "@/Types/guild";

export default function ApplicantReview({
  applicantId,
  onClose,
}: {
  applicantId: string;
  onClose: () => void;
}) {
  const state = useGuildData();
  const applicant = state.applicants.find((entry) => entry.id === applicantId);
  const close = useCallback(() => onClose(), [onClose]);
  if (!applicant) return null;
  return (
    <Drawer
      title={applicant.member.name}
      eyebrow={applicant.source.toUpperCase()}
      onClose={close}
    >
      <div className="g-application-profile" style={{ marginBottom: 22 }}>
        <Portrait member={applicant.member} size="hero" />
        <div>
          <JobLabel member={applicant.member} />
          <p className="g-section-note">
            {applicant.member.age} years · {applicant.member.origin}
          </p>
          <div className="g-traits">
            {applicant.member.traits.map((trait) => (
              <Badge key={trait}>{trait}</Badge>
            ))}
          </div>
        </div>
      </div>
      {applicant.recommendation ? (
        <p className="graduation-deadline">
          {graduateQualityLabels[applicant.recommendation.quality]} · Year
          cohort {applicant.recommendation.year} · remaining{" "}
          {graduationPeriod(state.day).remaining} days.{" "}
        </p>
      ) : null}
      <h3 className="g-section-label">INITIAL ATTRIBUTES</h3>
      <div className="g-attribute-grid" style={{ padding: 0, gap: 10 }}>
        {(Object.keys(applicant.member.attributes) as Attribute[]).map(
          (key) => (
            <div className="g-attribute" key={key}>
              <span>{ATTRIBUTE_LABELS[key]}</span>
              <strong>{applicant.member.attributes[key]}</strong>
              <Meter
                value={applicant.member.attributes[key]}
                label={ATTRIBUTE_LABELS[key]}
              />
            </div>
          ),
        )}
      </div>
      <h3 className="g-section-label">STARTING SKILLS & EQUIPMENT</h3>
      <div className="skill-innate">
        <strong>{jobAbilities[applicant.member.job].name}</strong>
        <small>Innate</small>
        <p>{jobAbilities[applicant.member.job].description}</p>
      </div>
      <div className="skill-study-options">
        {learnedSkills(applicant.member).map((skill) => (
          <SkillCard key={skill.id} skill={skill} />
        ))}
      </div>
      <p className="g-body-copy">
        {equipmentSummary(
          makeEquipment(
            {
              Warrior: "blade",
              Archer: "bow",
              Mage: "staff",
              Priest: "prayer",
            }[applicant.member.job],
            "preview",
          ),
        )}
      </p>
      <div className="g-callout">
        <UsersRound size={19} />
        <p>
          {" "}
          Recruitment costs {formatMoney(applicant.fee)}. Daily upkeep increases
          by 18 silver. Available{" "}
          {state.capacity -
            state.members.filter((entry) => entry.status !== "dead")
              .length}{" "}
          places in guild lodging.{" "}
        </p>
      </div>
      <div className="g-drawer-actions">
        <Button variant="secondary" onClick={close}>
          {" "}
          Decide later{" "}
        </Button>
        <Button
          disabled={
            state.busy ||
            !!(
              applicant.recommendation &&
              state.day >= applicant.recommendation.expiresDay
            ) ||
            state.members.filter((entry) => entry.status !== "dead").length >=
              state.capacity ||
            state.gold < applicant.fee
          }
          onClick={async () => {
            if (await state.recruit(applicant.id)) close();
          }}
        >
          {" "}
          Recruit member <ArrowRight size={14} />
        </Button>
      </div>
    </Drawer>
  );
}
