"use client";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import { regionalScores } from "@/Data/world";
import CommunityIndicators from "@/Components/GuildWorld/CommunityIndicators";

export default function CommunityOverview() {
  const state = useGuildPrototypeStore();
  return (
    <CommunityIndicators
      scores={regionalScores(state)}
      title="Kesejahteraan wilayah"
    />
  );
}
