import { notFound } from "next/navigation";
import { locationById } from "@/Data/world";
import GuildLocationContainer from "@/Containers/GuildLocation";
import GuildDungeonContainer from "@/Containers/GuildDungeon";

export default async function LocationPage({
  params,
}: {
  params: Promise<{ locationId: string }>;
}) {
  const { locationId } = await params;
  if (!locationById(locationId)) notFound();
  if (locationId === "silverdeep") return <GuildDungeonContainer />;
  return <GuildLocationContainer locationId={locationId} />;
}
