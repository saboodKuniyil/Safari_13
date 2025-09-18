

import { TaskBlueprintsList } from "@/components/project-management/task-blueprints-list";
import { getTaskBlueprints as fetchTaskBlueprints } from '@/lib/db';
import type { TaskBlueprint } from '@/components/project-management/task-blueprints-list';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

async function getTaskBlueprints(): Promise<TaskBlueprint[]> {
  return fetchTaskBlueprints();
}

export default async function ProjectManagementPreferencesPage() {
  const blueprints = await getTaskBlueprints();
  
  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Project Management Preferences</h1>
      </div>
      <Tabs defaultValue="tasks" className="space-y-4">
          <TabsList>
            <TabsTrigger value="tasks">
              Task Preferences
            </TabsTrigger>
          </TabsList>
          <TabsContent value="tasks">
             <Card>
                <CardHeader>
                    <CardTitle>Task Blueprints</CardTitle>
                    <CardDescription>Manage the stages and completion percentages for your project tasks.</CardDescription>
                </CardHeader>
                <CardContent>
                    <TaskBlueprintsList data={blueprints} />
                </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
    </main>
  );
}
