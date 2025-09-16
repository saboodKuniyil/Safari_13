
import { DepartmentPreferences } from "@/components/settings/department-preferences";
import { getDepartments } from '@/lib/db';
import type { Department } from "@/lib/db";

async function fetchDepartments(): Promise<Department[]> {
  return getDepartments();
}

export default async function DepartmentPreferencePage() {
  const departments = await fetchDepartments();
  
  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Department Preferences</h1>
      </div>
      <div className="grid gap-6 lg:grid-cols-1">
        <DepartmentPreferences departments={departments} />
      </div>
    </main>
  );
}
