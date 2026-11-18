import GuildInstitutionsContainer from "@/Containers/GuildInstitutions";
export default async function InstitutionsPage({
  searchParams,
}: {
  searchParams: Promise<{ institution?: string }>;
}) {
  const { institution } = await searchParams;
  const initial =
    institution && ["solmere", "whitehaven", "ironroot"].includes(institution)
      ? institution
      : undefined;
  return (
    <GuildInstitutionsContainer
      key={initial ?? "all"}
      initialInstitution={initial}
    />
  );
}
