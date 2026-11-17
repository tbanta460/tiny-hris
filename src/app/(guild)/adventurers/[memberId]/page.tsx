import GuildMemberDetailContainer from "@/Containers/GuildMemberDetail";
export default async function AdventurerPage({
  params,
  searchParams,
}: {
  params: Promise<{ memberId: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { memberId } = await params;
  const { tab } = await searchParams;
  return (
    <GuildMemberDetailContainer
      key={`${memberId}-${tab ?? "overview"}`}
      memberId={memberId}
      initialTab={tab === "equipment" ? "equipment" : "overview"}
    />
  );
}
