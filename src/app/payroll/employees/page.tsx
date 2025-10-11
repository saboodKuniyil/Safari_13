

import { EmployeesList } from "@/components/payroll/employees-list";
import { getEmployees, getPositions, getWorkHoursPreferences, getDepartments } from "@/lib/db";
import type { Employee, Position, WorkHoursSettings, Department } from "@/lib/db";

async function fetchData() {
    const [employees, positions, workSchedules, departments] = await Promise.all([
        getEmployees(),
        getPositions(),
        getWorkHoursPreferences(),
        getDepartments(),
    ]);
    return { employees, positions, workSchedules, departments };
}


export default async function EmployeesPage() {
    const { employees, positions, workSchedules, departments } = await fetchData();

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Employees</h1>
      </div>
      <EmployeesList data={employees} positions={positions} workSchedules={workSchedules} departments={departments} />
    </main>
  );
}
