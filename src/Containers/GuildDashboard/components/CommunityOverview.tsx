"use client";
import { useGuildData } from "@/Stores/provider/GuildDataProvider";
import { regionalScores } from "@/Data/world";
import CommunityIndicators from "@/Components/GuildWorld/CommunityIndicators";

export default function CommunityOverview() {
  const state = useGuildData();
  return (
    <CommunityIndicators
      scores={regionalScores(state)}
      title="Kesejahteraan wilayah"
    />
  );
}
