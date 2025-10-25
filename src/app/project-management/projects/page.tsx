
'use client';

import * as React from 'react';
import { ProjectsClientPage } from "@/components/project-management/projects-client-page";
import { getProjects as fetchProjects, getTasks as fetchTasks, getTaskBlueprints as fetchTaskBlueprints } from '@/lib/db';
import type { Project } from "@/components/project-management/projects-list";
import type { Task } from "@/components/project-management/tasks-list";
import type { TaskBlueprint } from "@/components/project-management/task-blueprints-list";
import { getEstimations } from "@/lib/db";
import type { Estimation } from "@/lib/db";
import { Skeleton } from '@/components/ui/skeleton';

export default function ProjectsPage() {
  const [projects, setProjects] = React.useState<Project[]>([]);
  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [taskBlueprints, setTaskBlueprints] = React.useState<TaskBlueprint[]>([]);
  const [estimations, setEstimations] = React.useState<Estimation[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    async function getData() {
      setIsLoading(true);
      const [projectsData, tasksData, blueprintsData, estimationsData] = await Promise.all([
        fetchProjects(),
        fetchTasks(),
        fetchTaskBlueprints(),
        getEstimations(),
      ]);
      setProjects(projectsData);
      setTasks(tasksData);
      setTaskBlueprints(blueprintsData);
      setEstimations(estimationsData);
      setIsLoading(false);
    }
    getData();
  }, []);

  return (
    <div className="flex-1 space-y-4 p-2 md:p-4 pt-4">
       <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Projects</h1>
      </div>
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      ) : (
        <ProjectsClientPage 
          initialProjects={projects}
          initialTasks={tasks}
          initialTaskBlueprints={taskBlueprints}
          estimations={estimations}
        />
      )}
    </div>
  );
}
