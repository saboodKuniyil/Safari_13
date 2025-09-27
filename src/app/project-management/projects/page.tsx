
import { ProjectsClientPage } from "@/components/project-management/projects-client-page";
import { getProjects as fetchProjects, getTasks as fetchTasks, getTaskBlueprints as fetchTaskBlueprints } from '@/lib/db';
import type { Project } from "@/components/project-management/projects-list";
import type { Task } from "@/components/project-management/tasks-list";
import type { TaskBlueprint } from "@/components/project-management/task-blueprints-list";
import { getEstimations } from "@/lib/db";
import type { Estimation } from "@/lib/db";

async function getData() {
    const [projects, tasks, taskBlueprints, estimations] = await Promise.all([
      fetchProjects(),
      fetchTasks(),
      fetchTaskBlueprints(),
      getEstimations(),
    ]);
    return { projects, tasks, taskBlueprints, estimations };
}


export default async function ProjectsPage() {
  const { projects, tasks, taskBlueprints, estimations } = await getData();

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
       <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Projects</h1>
      </div>
      <ProjectsClientPage 
        initialProjects={projects}
        initialTasks={tasks}
        initialTaskBlueprints={taskBlueprints}
        estimations={estimations}
      />
    </main>
  );
}

