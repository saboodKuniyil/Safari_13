

import { EmployeesList } from "@/components/payroll/employees-list";
import { getEmployees, getPositions, getWorkHoursPreferences } from "@/lib/db";
import type { Employee, Position, WorkHoursSettings } from "@/lib/db";

async function fetchEmployees(): Promise<Employee[]> {
    return getEmployees();
}

async function fetchPositions(): Promise<Position[]> {
    return getPositions();
}

async function fetchWorkSchedules(): Promise<WorkHoursSettings[]> {
    return getWorkHoursPreferences();
}

export default async function EmployeesPage() {
    const [employees, positions, workSchedules] = await Promise.all([
        fetchEmployees(),
        fetchPositions(),
        fetchWorkSchedules()
    ]);

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Employees</h1>
      </div>
      <EmployeesList data={employees} positions={positions} workSchedules={workSchedules} />
    </main>
  );
}
