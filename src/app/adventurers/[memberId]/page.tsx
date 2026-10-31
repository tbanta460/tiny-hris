import GuildMemberDetailContainer from "@/Containers/GuildMemberDetail";
export default async function AdventurerPage({
  params,
}: {
  params: Promise<{ memberId: string }>;
}) {
  return <GuildMemberDetailContainer memberId={(await params).memberId} />;
}
