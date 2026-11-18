import GuildRecruitmentContainer from "@/Containers/GuildRecruitment";
export default async function RecruitmentPage({
  searchParams,
}: {
  searchParams: Promise<{ source?: string }>;
}) {
  const { source } = await searchParams;
  const selected = source === "academy" ? "academy" : "public";
  return <GuildRecruitmentContainer key={selected} initialSource={selected} />;
}
