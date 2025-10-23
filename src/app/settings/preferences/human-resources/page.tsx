'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DepartmentPreferences } from "@/components/settings/department-preferences";
import { WorkHoursPreferences } from "@/components/settings/work-hours-preferences";
import { getDepartments, getAppSettings, getWorkHoursPreferences, getPositions, type Position, type Department, type AppSettings, type WorkHoursSettings } from '@/lib/db';
import { PositionsList } from "@/components/payroll/positions-list";
import * as React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface HRSettingsData {
  departments: Department[];
  appSettings: AppSettings;
  workHoursPreferences: WorkHoursSettings[];
  positions: Position[];
}

export default function HumanResourcesPreferencesPage() {
  const [data, setData] = React.useState<HRSettingsData | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    async function fetchData() {
      setIsLoading(true);
      const [departments, appSettings, workHoursPreferences, positions] = await Promise.all([
        getDepartments(),
        getAppSettings(),
        getWorkHoursPreferences(),
        getPositions(),
      ]);
      setData({ departments, appSettings, workHoursPreferences, positions });
      setIsLoading(false);
    }
    fetchData();
  }, []);

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Human Resources Preferences</h1>
      </div>
      <Tabs defaultValue="departments" className="space-y-4">
          <TabsList>
            <TabsTrigger value="departments">Departments</TabsTrigger>
            <TabsTrigger value="positions">Positions</TabsTrigger>
            <TabsTrigger value="work_leave">Work & Leave</TabsTrigger>
          </TabsList>
          <TabsContent value="departments">
            <Card>
                <CardContent className="pt-6">
                    {isLoading ? <Skeleton className="h-48" /> : <DepartmentPreferences departments={data?.departments || []} />}
                </CardContent>
            </Card>
          </TabsContent>
           <TabsContent value="positions">
            <Card>
                <CardContent className="pt-6">
                    {isLoading ? <Skeleton className="h-48" /> : <PositionsList data={data?.positions || []} />}
                </CardContent>
            </Card>
          </TabsContent>
           <TabsContent value="work_leave">
            <Card>
                <CardContent className="pt-6">
                    {isLoading ? <Skeleton className="h-48" /> : <WorkHoursPreferences settings={data?.appSettings} preferences={data?.workHoursPreferences || []} />}
                </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
    </main>
  );
}
