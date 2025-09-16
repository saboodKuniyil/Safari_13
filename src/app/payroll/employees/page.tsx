
import { EmployeesList } from "@/components/payroll/employees-list";
import { getEmployees, getPositions } from "@/lib/db";
import type { Employee, Position } from "@/lib/db";

async function fetchEmployees(): Promise<Employee[]> {
    return getEmployees();
}

async function fetchPositions(): Promise<Position[]> {
    return getPositions();
}

export default async function EmployeesPage() {
    const [employees, positions] = await Promise.all([
        fetchEmployees(),
        fetchPositions()
    ]);

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Employees</h1>
      </div>
      <EmployeesList data={employees} positions={positions} />
    </main>
  );
}
