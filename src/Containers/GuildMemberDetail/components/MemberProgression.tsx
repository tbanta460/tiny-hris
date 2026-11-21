"use client";
import { MEMBER_LEVEL_CAP, trainingAttributeCap } from "@/Data/memberBalance";
import { GraduationCap, Award } from "lucide-react";
import { ATTRIBUTE_LABELS, roman } from "@/Data/guildPrototype";
import {
  examReadiness,
  levelRequirement,
  rankProgress,
} from "@/Data/memberProgression";
import { Badge, Button, Meter, Panel } from "@/Components/GuildUI";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import type { Adventurer, Attribute } from "@/Types/guild";

export default function MemberProgression({
  member,
  onService,
}: {
  member: Adventurer;
  onService: (id: string) => void;
}) {
  const { examine, gold, busy } = useGuildData();
  const exam = examReadiness(member);
  const progress = rankProgress(member);
  return (
    <div className="g-stack">
      <Panel title={`Level ${member.level}`} eyebrow="MEMBER EXPERIENCE">
        <div className="g-training-progress">
          <div>
            <span>
              {member.level >= MEMBER_LEVEL_CAP
                ? "Maximum level reached"
                : "Progress to next level"}
            </span>
            <strong>
              {member.level >= MEMBER_LEVEL_CAP
                ? `Level cap: ${MEMBER_LEVEL_CAP}`
                : `${member.levelXp ?? 0}/${levelRequirement(member.level)} EXP`}
            </strong>
          </div>
          <Meter
            value={
              member.level >= MEMBER_LEVEL_CAP
                ? 100
                : ((member.levelXp ?? 0) / levelRequirement(member.level)) * 100
            }
            label="Level experience"
          />
        </div>
      </Panel>
      <Panel
        title={
          member.rank >= 5
            ? `${member.job} V · Highest rank`
            : `${member.job} ${roman(member.rank)} → ${roman(member.rank + 1)}`
        }
        eyebrow="JOB CERTIFICATION"
      >
        <div className="g-training-progress">
          <div>
            <span>Certification progress</span>
            <strong>{progress}/100</strong>
          </div>
          <Meter value={progress} label="Certification progress" />
          <p>
            {" "}
            Assignments grant field experience. Education contributes at most 30
            points per rank.{" "}
          </p>
          <details className="c-fold">
            <summary>Exam requirements</summary>
            <ul>
              <li>Certification progress: {progress}/100</li>
              <li>Field experience: {exam.field}/70</li>
              <li>
                {" "}
                Professional ability {member.job}: {exam.score}/{exam.required}
              </li>
              <li>Healthy, ready, and at least 40 stamina.</li>
              <li>Exam fee: 180 silver</li>
            </ul>
          </details>
          <Button
            disabled={busy || !exam.eligible || gold < 180}
            onClick={() => examine(member.id)}
          >
            <Award size={15} /> Take exam · 180 silver{" "}
          </Button>
        </div>
      </Panel>
      <Panel title="Train selected attributes" eyebrow="ACADEMY EDUCATION">
        <div className="g-bio">
          {member.status === "academy" ? (
            <>
              <Badge tone="violet">Returns on day {member.availableDay}</Badge>
              <ul className="member-training-result">
                {Object.entries(member.training?.gains ?? {}).map(
                  ([key, value]) => (
                    <li key={key}>
                      {ATTRIBUTE_LABELS[key as Attribute]} +{value}
                    </li>
                  ),
                )}
              </ul>
            </>
          ) : (
            <>
              <p>
                {" "}
                Select up to three base attributes. Review gains, duration, and
                cost before enrolling. Base attribute limit:{" "}
                {trainingAttributeCap(member)}.{" "}
              </p>
              <Button
                disabled={
                  busy ||
                  !["ready", "rest"].includes(member.status) ||
                  member.health < 70 ||
                  !!member.injury
                }
                onClick={() => onService("solmere")}
              >
                <GraduationCap size={15} /> Choose training{" "}
              </Button>
            </>
          )}
        </div>
      </Panel>
    </div>
  );
}
