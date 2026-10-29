import AgencyGame from "@/Containers/AgencyGame";

type EmployeeDetailPageProps = {
  params: Promise<{
    employeeId: string;
  }>;
};

const EmployeeDetailPage = async ({ params }: EmployeeDetailPageProps) => {
  const { employeeId } = await params;
  return <AgencyGame view="employee-activity" employeeId={employeeId} />;
};

export default EmployeeDetailPage;
