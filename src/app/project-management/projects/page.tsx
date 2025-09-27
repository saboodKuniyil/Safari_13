
import { ProjectsGanttChart } from "@/components/project-management/projects-gantt-chart";
import { getProjects as fetchProjects, getTasks as fetchTasks, getTaskBlueprints as fetchTaskBlueprints } from '@/lib/db';
import type { Project } from "@/components/project-management/projects-list";
import type { Task } from "@/components/project-management/tasks-list";
import type { TaskBlueprint } from "@/components/project-management/task-blueprints-list";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GanttChart, List } from "lucide-react";
import { ProjectsList } from "@/components/project-management/projects-list";

async function getData() {
  const [projects, tasks, taskBlueprints] = await Promise.all([
    fetchProjects(),
    fetchTasks(),
    fetchTaskBlueprints(),
  ]);
  return { projects, tasks, taskBlueprints };
}

export default async function ProjectsPage() {
  const { projects, tasks, taskBlueprints } = await getData();

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
       <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Projects</h1>
      </div>
        <Tabs defaultValue="list">
            <TabsList>
                <TabsTrigger value="gantt"><GanttChart className="mr-2 h-4 w-4" />Gantt View</TabsTrigger>
                <TabsTrigger value="list"><List className="mr-2 h-4 w-4" />List View</TabsTrigger>
            </TabsList>
            <TabsContent value="gantt">
                 <Tabs defaultValue="active">
                    <TabsList>
                        <TabsTrigger value="active">Active Projects</TabsTrigger>
                        <TabsTrigger value="deactivated">Deactivated projects</TabsTrigger>
                    </TabsList>
                    <TabsContent value="active">
                        <ProjectsGanttChart 
                            projects={projects.filter(p => p.status !== 'completed' && p.status !== 'canceled')} 
                            tasks={tasks}
                        />
                    </TabsContent>
                    <TabsContent value="deactivated">
                        <ProjectsGanttChart 
                            projects={projects.filter(p => p.status === 'completed' || p.status === 'canceled')} 
                            tasks={tasks}
                        />
                    </TabsContent>
                </Tabs>
            </TabsContent>
            <TabsContent value="list">
                 <ProjectsList data={projects} tasks={tasks} taskBlueprints={taskBlueprints} />
            </TabsContent>
        </Tabs>
    </main>
  );
}
