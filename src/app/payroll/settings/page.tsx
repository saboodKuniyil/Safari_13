
import { DepartmentPreferences } from "@/components/settings/department-preferences";
import { WorkHoursPreferences } from "@/components/settings/work-hours-preferences";
import { getDepartments, getAppSettings, getWorkHoursPreferences } from '@/lib/db';
import type { Department, AppSettings, WorkHoursSettings } from "@/lib/db";

async function fetchData() {
  const [departments, appSettings, workHoursPreferences] = await Promise.all([
    getDepartments(),
    getAppSettings(),
    getWorkHoursPreferences(),
  ]);
  return { departments, appSettings, workHoursPreferences };
}

export default async function PayrollSettingsPage() {
  const { departments, appSettings, workHoursPreferences } = await fetchData();
  
  return (
    <div className="space-y-6">
      <DepartmentPreferences departments={departments} />
      <WorkHoursPreferences settings={appSettings} preferences={workHoursPreferences} />
    </div>
  );
}
