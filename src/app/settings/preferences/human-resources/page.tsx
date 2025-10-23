import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DepartmentPreferences } from "@/components/settings/department-preferences";
import { WorkHoursPreferences } from "@/components/settings/work-hours-preferences";
import { getDepartments, getAppSettings, getWorkHoursPreferences } from '@/lib/db';
import type { Department, AppSettings, WorkHoursSettings } from "@/lib/db";
import { Card, CardContent } from "@/components/ui/card";

async function fetchData() {
  const [departments, appSettings, workHoursPreferences] = await Promise.all([
    getDepartments(),
    getAppSettings(),
    getWorkHoursPreferences(),
  ]);
  return { departments, appSettings, workHoursPreferences };
}

export default async function HumanResourcesPreferencesPage() {
  const { departments, appSettings, workHoursPreferences } = await fetchData();
  
  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Human Resources Preferences</h1>
      </div>
      <Tabs defaultValue="departments" className="space-y-4">
          <TabsList>
            <TabsTrigger value="departments">Departments</TabsTrigger>
            <TabsTrigger value="work_leave">Work & Leave</TabsTrigger>
          </TabsList>
          <TabsContent value="departments">
            <Card>
                <CardContent className="pt-6">
                    <DepartmentPreferences departments={departments} />
                </CardContent>
            </Card>
          </TabsContent>
           <TabsContent value="work_leave">
            <Card>
                <CardContent className="pt-6">
                    <WorkHoursPreferences settings={appSettings} preferences={workHoursPreferences} />
                </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
    </main>
  );
}
