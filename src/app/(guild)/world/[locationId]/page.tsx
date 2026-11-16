import { notFound } from "next/navigation";
import { locationById } from "@/Data/world";
import GuildLocationContainer from "@/Containers/GuildLocation";

export default async function LocationPage({
  params,
}: {
  params: Promise<{ locationId: string }>;
}) {
  const { locationId } = await params;
  if (!locationById(locationId)) notFound();
  return <GuildLocationContainer locationId={locationId} />;
}
