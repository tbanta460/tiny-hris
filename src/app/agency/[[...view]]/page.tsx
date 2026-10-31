import AgencyGame from "@/Containers/AgencyGame";
import { notFound } from "next/navigation";
const views = [
  "dashboard",
  "attendance",
  "time-management",
  "employee-activity",
  "payroll",
  "recruitment",
  "company-progress",
] as const;
export default async function AgencyReferencePage({
  params,
}: {
  params: Promise<{ view?: string[] }>;
}) {
  const path = (await params).view ?? [];
  const view = views.find((entry) => entry === (path[0] ?? "dashboard"));
  if (!view || path.length > 1) notFound();
  return <AgencyGame view={view} />;
}
