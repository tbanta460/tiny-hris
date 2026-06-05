import EmployeeDetailContainer from "@/Containers/EmployeeDetail";

type EmployeeDetailPageProps = {
  params: Promise<{
    employeeId: string;
  }>;
};

const EmployeeDetailPage = async ({ params }: EmployeeDetailPageProps) => {
  const { employeeId } = await params;
    console.log(employeeId, "check dah")
  return <EmployeeDetailContainer employeeId={employeeId} />;
};

export default EmployeeDetailPage;