"use client";
import { Pickaxe, Route, Shield, Stethoscope, Wheat } from "lucide-react";
import { useId } from "react";
import { needKeys, needLabels } from "@/Data/world";
import type { CommunityArea } from "@/Types/guild";
import "./community.css";

const icons = {
  food: Wheat,
  health: Stethoscope,
  safety: Shield,
  access: Route,
  livelihood: Pickaxe,
};

export default function CommunityIndicators({
  scores,
  title,
}: {
  scores: Record<CommunityArea, number>;
  title: string;
}) {
  const headingId = useId();
  return (
    <section className="community-summary" aria-labelledby={headingId}>
      <h2 id={headingId}>{title}</h2>
      <dl className="community-summary-values">
        {needKeys.map((key) => {
          const Icon = icons[key];
          const value = scores[key];
          const tone = value < 50 ? "low" : value < 75 ? "fair" : "good";
          return (
            <div key={key} className={`community-summary-stat is-${tone}`}>
              <dt>
                <Icon size={15} aria-hidden="true" />
                {needLabels[key]}
              </dt>
              <dd>
                {value.toLocaleString("en-US", { maximumFractionDigits: 1 })}
                <small>/100</small>
              </dd>
              <div className="community-summary-track" aria-hidden="true">
                <span style={{ width: `${value}%` }} />
              </div>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
