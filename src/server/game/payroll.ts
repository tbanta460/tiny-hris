import { AttendanceStatus, PayrollComponentType, type AttendanceRecord, type ClientContract, type ContractEmployee, type PayrollComponent, type PayrollPreview } from './models';

// Mirrors PayrollService.GenerateAsync: calculates a preview, does not pay or persist it.
export function calculatePayroll(contract: ClientContract, employees: ContractEmployee[], components: PayrollComponent[], attendance: AttendanceRecord[], day: number): PayrollPreview[] {
  if (!attendance.length) throw new Error('Attendance must be generated before payroll.');
  return employees.map((employee) => {
    const record = attendance.find((item) => item.contractEmployeeId === employee.id);
    const applied: PayrollPreview['components'] = [];
    let grossPay = employee.basePay;
    let totalDeduction = 0;
    for (const component of components.filter((item) => item.isActive)) {
      const deduction = component.payrollType === PayrollComponentType.Deduction;
      const additional = component.payrollType === PayrollComponentType.Additional || component.payrollType === PayrollComponentType.Seasonal;
      if (!additional && !(deduction && record && [AttendanceStatus.Late, AttendanceStatus.Absent, AttendanceStatus.EarlyLeave, AttendanceStatus.MissingClockOut].includes(record.status))) continue;
      let notes = 'Applied by payroll rule.';
      if (deduction && record) {
        if (record.status === AttendanceStatus.Late) notes = `Deduction applied for ${record.lateMinutes} late minutes.`;
        else if (record.status === AttendanceStatus.EarlyLeave) notes = `Deduction applied for ${record.earlyLeaveMinutes} early leave minutes.`;
        else if (record.status === AttendanceStatus.Absent) notes = 'Deduction applied for absence.';
        else if (record.status === AttendanceStatus.MissingClockOut) notes = 'Deduction applied for missing clock out.';
        else notes = 'Deduction applied by payroll rule.';
      }
      applied.push({ payrollComponentId: component.id, payrollName: component.payrollName, amount: component.amount, notes });
      if (deduction) totalDeduction += component.amount;
      else grossPay += component.amount;
    }
    return {
      clientContractId: contract.id, contractEmployeeId: employee.id, employeeName: employee.fullName,
      contractDay: day, basePay: employee.basePay, grossPay, totalDeduction,
      netPay: grossPay - totalDeduction, components: applied,
    };
  });
}
