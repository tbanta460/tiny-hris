"use client";
import { Pickaxe, Route, Shield, Stethoscope, Wheat } from "lucide-react";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { needKeys, needLabels, regionalScores } from "@/Data/world";

const icons = {
  food: Wheat,
  health: Stethoscope,
  safety: Shield,
  access: Route,
  livelihood: Pickaxe,
};

export default function CommunityOverview() {
  const state = useGuildPrototypeStore();
  const scores = regionalScores(state);
  return (
    <section className="home-community" aria-labelledby="home-community-title">
      <h2 id="home-community-title">Kesejahteraan wilayah</h2>
      <dl className="home-community-values">
        {needKeys.map((key) => {
          const Icon = icons[key];
          const value = scores[key];
          const tone = value < 50 ? "low" : value < 75 ? "fair" : "good";
          return (
            <div key={key} className={`home-community-stat is-${tone}`}>
              <dt>
                <Icon size={15} aria-hidden="true" />
                {needLabels[key]}
              </dt>
              <dd>
                {value.toLocaleString("id-ID", { maximumFractionDigits: 1 })}
                <small>/100</small>
              </dd>
              <div className="home-community-track" aria-hidden="true">
                <span style={{ width: `${value}%` }} />
              </div>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
