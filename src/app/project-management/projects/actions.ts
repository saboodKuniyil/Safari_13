

'use server';

import { z } from 'zod';
import { getProjects, createProject as createDbProject, updateProject as updateDbProject, deleteTask as deleteDbTask, getTaskBlueprints, getTasks, createTask as createDbTask, deleteProject as deleteDbProject, getEstimationById, updateTask as updateDbTask } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { Project, Task } from '@/lib/db';
import { format } from 'date-fns';
import { getNextTaskId } from '../tasks/actions';

const projectSchema = z.object({
  id: z.string(),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  manager: z.string().optional(),
  customer: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  status: z.enum(['in-progress', 'completed', 'on-hold', 'canceled']),
  taskBlueprintId: z.string().optional(),
});

export type ProjectFormState = {
  message: string;
  errors?: {
    id?: string[];
    title?: string[];
    description?: string[];
    manager?: string[];
    customer?: string[];
    startDate?: string[];
    endDate?: string[];
    status?: string[];
    taskBlueprintId?: string[];
  };
};

export async function getNextProjectId(): Promise<string> {
    const projects = await getProjects();
    const prIds = projects
      .map(p => p.id)
      .filter(id => id.startsWith('PR_'))
      .map(id => parseInt(id.replace('PR_', ''), 10))
      .filter(num => !isNaN(num));

    if (prIds.length === 0) {
        return 'PR_9001';
    }

    const lastNumber = Math.max(...prIds);
    const nextNumber = lastNumber + 1;
    return `PR_${nextNumber}`;
}

export async function createProject(
  prevState: ProjectFormState,
  formData: FormData
): Promise<ProjectFormState> {
  const validatedFields = projectSchema.safeParse({
    id: formData.get('id'),
    title: formData.get('title'),
    description: formData.get('description'),
    manager: formData.get('manager'),
    customer: formData.get('customer'),
    startDate: formData.get('startDate'),
    endDate: formData.get('endDate'),
    status: formData.get('status'),
    taskBlueprintId: formData.get('taskBlueprintId'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to create project.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  const { id, title, description, manager, customer, startDate, endDate, status, taskBlueprintId } = validatedFields.data;

  try {
     const projects = await getProjects();
     const idExists = projects.some(p => p.id === id);

     if (idExists) {
        return { message: 'Failed to create project. The Project ID already exists.' };
     }

    await createDbProject({
        id,
        title,
        description: description || '',
        manager: manager || 'Unassigned',
        customer: customer || 'Unassigned',
        startDate: startDate || new Date().toISOString(),
        endDate: endDate || new Date().toISOString(),
        status,
        taskBlueprintId: taskBlueprintId || 'bp-default'
    });

    revalidatePath('/project-management/projects');
    return { message: 'Project created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create project.' };
  }
}

export async function updateProject(
    prevState: ProjectFormState,
    formData: FormData
): Promise<ProjectFormState> {
    const validatedFields = projectSchema.safeParse({
        id: formData.get('id'),
        title: formData.get('title'),
        description: formData.get('description'),
        manager: formData.get('manager'),
        customer: formData.get('customer'),
        startDate: formData.get('startDate'),
        endDate: formData.get('endDate'),
        status: formData.get('status'),
        taskBlueprintId: formData.get('taskBlueprintId'),
    });

    if (!validatedFields.success) {
        return {
            message: 'Failed to update project.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    const { id, ...projectData } = validatedFields.data;

    try {
        const allProjects = await getProjects();
        const originalProject = allProjects.find(p => p.id === id);

        if (originalProject && originalProject.taskBlueprintId !== projectData.taskBlueprintId) {
            const allTasks = await getTasks();
            const projectTasks = allTasks.filter(t => t.projectId === id);
            const allBlueprints = await getTaskBlueprints();
            const newBlueprint = allBlueprints.find(bp => bp.id === projectData.taskBlueprintId);
            
            if (newBlueprint && newBlueprint.statuses.length > 0) {
                const firstStatus = newBlueprint.statuses[0];
                for (const task of projectTasks) {
                    const updatedTask = {
                        ...task,
                        status: firstStatus.id,
                        completionPercentage: firstStatus.completionPercentage,
                    };
                    await updateDbTask(updatedTask);
                }
            }
        }
        
        await updateDbProject({
            id,
            ...projectData
        });

        revalidatePath(`/project-management/projects/${id}`);
        revalidatePath('/project-management/projects');
        revalidatePath('/project-management/tasks');
        return { message: 'Project updated successfully.' };
    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to update project.' };
    }
}

export async function deleteProject(projectId: string): Promise<{ success: boolean; message: string }> {
  try {
    const allTasks = await getTasks();
    const projectTasks = allTasks.filter(t => t.projectId === projectId);

    if (projectTasks.length > 0) {
      // If tasks exist, deactivate the project instead of deleting
      const projects = await getProjects();
      const projectToUpdate = projects.find(p => p.id === projectId);
      if (projectToUpdate) {
        await updateDbProject({ ...projectToUpdate, status: 'canceled' });
        revalidatePath('/project-management/projects');
        return { success: true, message: 'Project has been deactivated because it contains tasks.' };
      } else {
        return { success: false, message: 'Project not found.' };
      }
    } else {
      // If no tasks, delete the project
      await deleteDbProject(projectId);
      revalidatePath('/project-management/projects');
      // Using a success message instead of redirect to allow the dialog to close gracefully
      return { success: true, message: 'Project deleted successfully.' };
    }
  } catch (error: any) {
    console.error('Database Error:', error);
    return { success: false, message: 'Failed to process project.' };
  }
}

const quickCreateProjectSchema = z.object({
  title: z.string().min(1, 'Title is required'),
});

export async function createQuickProject(
  prevState: { message: string, errors?: any },
  formData: FormData
): Promise<{ message: string, errors?: any }> {
    const validatedFields = quickCreateProjectSchema.safeParse({
        title: formData.get('title'),
    });

    if (!validatedFields.success) {
        return {
            message: 'Failed to create project.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    try {
        const id = await getNextProjectId();
        const today = format(new Date(), 'yyyy-MM-dd');
        
        const newProject: Project = {
            id,
            title: validatedFields.data.title,
            description: '',
            manager: 'Unassigned',
            customer: 'Unassigned',
            startDate: today,
            endDate: today,
            status: 'in-progress',
            taskBlueprintId: 'bp-default' // Default blueprint
        };

        await createDbProject(newProject);
        revalidatePath('/project-management/projects');
        return { message: 'Project created successfully.' };
    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to create project.' };
    }
}


async function getBlueprintInfo(projectId: string): Promise<{ firstStatus?: string; statuses?: {name: string, completionPercentage: number}[] }> {
    const projects = await getProjects();
    const project = projects.find(p => p.id === projectId);
    if (!project) return {};

    const blueprints = await getTaskBlueprints();
    const blueprint = blueprints.find(b => b.id === project.taskBlueprintId);
    if (!blueprint || !blueprint.statuses || blueprint.statuses.length === 0) return {};
    
    return {
      firstStatus: blueprint.statuses[0].id.toLowerCase().replace(/\s/g, '-'),
      statuses: blueprint.statuses,
    };
}

async function getCompletionPercentageForStatus(projectId: string, status: string): Promise<number | undefined> {
    const projects = await getProjects();
    const project = projects.find(p => p.id === projectId);
    if (!project) return undefined;

    const blueprints = await getTaskBlueprints();
    const blueprint = blueprints.find(b => b.id === project.taskBlueprintId);
    if (!blueprint) return undefined;
    
    const statusObj = blueprint.statuses.find(s => s.id.toLowerCase().replace(/\s/g, '-') === status);
    return statusObj?.completionPercentage;
}

const quickCreateTaskSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  projectId: z.string().min(1, 'Project is required'),
});

export async function createQuickTask(
  prevState: { message: string, errors?: any },
  formData: FormData
): Promise<{ message: string, errors?: any }> {
    const validatedFields = quickCreateTaskSchema.safeParse({
        title: formData.get('title'),
        projectId: formData.get('projectId'),
    });

    if (!validatedFields.success) {
        return {
            message: 'Failed to create task.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    try {
        const { title, projectId } = validatedFields.data;
        const id = await getNextTaskId();
        const today = format(new Date(), 'yyyy-MM-dd');

        const blueprintInfo = await getBlueprintInfo(projectId);
        const initialStatus = blueprintInfo?.firstStatus || 'todo';
        const initialCompletion = await getCompletionPercentageForStatus(projectId, initialStatus) ?? 0;
        
        const newTask: Task = {
            id,
            title,
            description: '',
            status: initialStatus,
            label: 'feature',
            priority: 'medium',
            assignee: 'Unassigned',
            projectId,
            startDate: today,
            endDate: today,
            completionPercentage: initialCompletion,
        };

        await createDbTask(newTask);
        revalidatePath('/project-management/tasks');
        revalidatePath('/project-management/projects');
        return { message: 'Task created successfully.' };
    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to create task.' };
    }
}

export async function updateProjectDates(
  projectId: string,
  field: 'startDate' | 'endDate',
  newDate: string
): Promise<{ success: boolean; message: string }> {
  try {
    const projects = await getProjects();
    const projectToUpdate = projects.find(p => p.id === projectId);
    
    if (!projectToUpdate) {
      return { success: false, message: 'Project not found.' };
    }

    const updatedProject = {
      ...projectToUpdate,
      [field]: newDate,
    };
    
    // Basic validation
    if (field === 'startDate' && new Date(newDate) > new Date(updatedProject.endDate)) {
      return { success: false, message: 'Start date cannot be after end date.' };
    }
     if (field === 'endDate' && new Date(newDate) < new Date(updatedProject.startDate)) {
      return { success: false, message: 'End date cannot be before start date.' };
    }

    await updateDbProject(updatedProject);

    revalidatePath('/project-management/projects');
    return { success: true, message: 'Project date updated successfully.' };
  } catch (error) {
    console.error(`Failed to update project ${'${field}'}:`, error);
    return { success: false, message: `Failed to update project ${'${field}'}.` };
  }
}

export async function createTasksFromEstimation(projectId: string, estimationId: string, selectedTaskIds: string[]): Promise<{ message: string, success: boolean }> {
  try {
    const estimation = await getEstimationById(estimationId);
    if (!estimation) {
      return { message: 'Estimation not found.', success: false };
    }

    const blueprintInfo = await getBlueprintInfo(projectId);
    const initialStatus = blueprintInfo?.firstStatus || 'todo';
    const initialCompletion = await getCompletionPercentageForStatus(projectId, initialStatus);

    const tasksToCreate = estimation.tasks.filter(task => selectedTaskIds.includes(task.id));

    if (tasksToCreate.length === 0) {
      return { message: 'No tasks were selected to import.', success: false };
    }

    for (const estTask of tasksToCreate) {
      const nextTaskId = await getNextTaskId();
      const newTask: Task = {
        id: nextTaskId,
        title: estTask.title,
        description: `Created from estimation ${'${estimationId}'}.`,
        label: 'feature',
        status: initialStatus,
        priority: 'medium',
        assignee: 'Unassigned',
        projectId,
        budget: estTask.items.reduce((sum, item) => sum + (item.cost * item.quantity), 0),
        budgetItems: estTask.items,
        completionPercentage: initialCompletion ?? 0,
      };
      await createDbTask(newTask);
    }
    
    revalidatePath(`/project-management/projects/${'${projectId}'}`);
    return { message: `${'${tasksToCreate.length}'} task(s) created successfully from estimation.`, success: true };
  } catch (error) {
    console.error("Error creating tasks from estimation:", error);
    return { message: 'Failed to create tasks from estimation.', success: false };
  }
}

export async function updateProjectStatus(projectId: string, status: Project['status']): Promise<{ success: boolean, message: string }> {
    try {
        const project = await getProjectById(projectId);
        if (!project) {
            return { success: false, message: "Project not found." };
        }
        await updateDbProject({ ...project, status });
        revalidatePath('/project-management/projects');
        revalidatePath(`/project-management/projects/${projectId}`);
        return { success: true, message: `Project status updated to ${status}.` };
    } catch (error) {
        console.error("Error updating project status:", error);
        return { success: false, message: 'Failed to update project status.' };
    }
}
    

    
