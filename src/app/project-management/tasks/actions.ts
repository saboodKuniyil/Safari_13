

'use server';

import { z } from 'zod';
import { getTasks, createTask as createDbTask, updateTask as updateDbTask, deleteTask as deleteDbTask, getProjects, getTaskBlueprints, getEstimationById, getUsers, getProductById, getSalesOrderById, updateSalesOrder } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { BudgetItem, Task, SalesOrder, SalesOrderItem } from '@/lib/db';
import { format } from 'date-fns';

const budgetItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  quantity: z.coerce.number(),
  cost: z.coerce.number(),
  type: z.enum(['product', 'labor', 'expense', 'consumable']),
});

const taskSchema = z.object({
  id: z.string(),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  label: z.enum(['bug', 'feature', 'documentation']).optional(),
  status: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  assignee: z.string().optional(),
  projectId: z.string().min(1, 'Project is required'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  budget: z.coerce.number().optional(),
  budgetItems: z.string().transform(val => val ? JSON.parse(val) : []).pipe(z.array(budgetItemSchema)).optional(),
});

export type TaskFormState = {
  message: string;
  errors?: {
    id?: string[];
    title?: string[];
    description?: string[];
    label?: string[];
    status?: string[];
    priority?: string[];
    assignee?: string[];
    projectId?: string[];
    startDate?: string[];
    endDate?: string[];
    budget?: string[];
    budgetItems?: string[];
    completionPercentage?: string[];
  };
};

export async function getNextTaskId(): Promise<string> {
    const tasks = await getTasks();
    const taskIds = tasks
      .map(t => t.id)
      .filter(id => id.startsWith('TS_'))
      .map(id => parseInt(id.replace('TS_', ''), 10))
      .filter(num => !isNaN(num));

    if (taskIds.length === 0) {
        return 'TS_72001';
    }

    const lastNumber = Math.max(...taskIds);
    const nextNumber = lastNumber + 1;
    return `TS_${nextNumber}`;
}

async function getBlueprintInfo(projectId: string): Promise<{ firstStatus?: string; statuses?: {name: string, completionPercentage: number, assignee?: string}[] }> {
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


export async function createTask(
  prevState: TaskFormState,
  formData: FormData
): Promise<TaskFormState> {
  const rawData = {
    id: formData.get('id'),
    title: formData.get('title'),
    description: formData.get('description'),
    label: formData.get('label') || undefined,
    status: formData.get('status') || undefined,
    priority: formData.get('priority') || undefined,
    assignee: formData.get('assignee'),
    projectId: formData.get('projectId'),
    startDate: formData.get('startDate') || undefined,
    endDate: formData.get('endDate') || undefined,
    budget: formData.get('budget') || undefined,
    budgetItems: formData.get('budgetItems') || undefined,
  };

  // Handle empty strings for optional fields
  if (rawData.label === '') rawData.label = undefined;
  if (rawData.status === '') rawData.status = undefined;
  if (rawData.priority === '') rawData.priority = undefined;


  const validatedFields = taskSchema.safeParse(rawData);

  if (!validatedFields.success) {
    return {
      message: 'Failed to create task.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }
  
  const { id, projectId, ...taskData } = validatedFields.data;
  
  const blueprintInfo = await getBlueprintInfo(projectId);
  const status = taskData.status || blueprintInfo?.firstStatus || 'backlog';
  const completionPercentage = await getCompletionPercentageForStatus(projectId, status);


  try {
     const tasks = await getTasks();
     const idExists = tasks.some(p => p.id === id);

     if (idExists) {
        return { message: 'Failed to create task. The Task ID already exists.' };
     }

    await createDbTask({
        id,
        projectId,
        title: taskData.title,
        description: taskData.description,
        label: taskData.label ?? 'feature',
        status: status,
        priority: taskData.priority ?? 'medium',
        assignee: taskData.assignee || 'Unassigned',
        startDate: taskData.startDate,
        endDate: taskData.endDate,
        budget: taskData.budget,
        budgetItems: taskData.budgetItems,
        completionPercentage: completionPercentage ?? 0,
    });

    revalidatePath('/project-management/tasks');
    return { message: 'Task created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create task.' };
  }
}

export async function updateTask(
    prevState: TaskFormState,
    formData: FormData
): Promise<TaskFormState> {
    const rawData = {
        id: formData.get('id'),
        title: formData.get('title'),
        description: formData.get('description'),
        label: formData.get('label') || undefined,
        status: formData.get('status') || undefined,
        priority: formData.get('priority') || undefined,
        assignee: formData.get('assignee'),
        projectId: formData.get('projectId'),
        startDate: formData.get('startDate') || undefined,
        endDate: formData.get('endDate') || undefined,
        budget: formData.get('budget') || undefined,
        budgetItems: formData.get('budgetItems') || undefined,
    };

    if (rawData.label === '') rawData.label = undefined;
    if (rawData.status === '') rawData.status = undefined;
    if (rawData.priority === '') rawData.priority = undefined;

    const validatedFields = taskSchema.safeParse(rawData);

    if (!validatedFields.success) {
        return {
            message: 'Failed to update task.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    const { id, status, projectId, ...taskData } = validatedFields.data;
    
    const blueprintInfo = await getBlueprintInfo(projectId);
    const finalStatus = status || blueprintInfo?.firstStatus || 'backlog';
    const completionPercentage = await getCompletionPercentageForStatus(projectId, finalStatus);

    try {
        await updateDbTask({
            id,
            projectId,
            status: finalStatus,
            ...taskData,
            label: taskData.label ?? 'feature',
            priority: taskData.priority ?? 'medium',
            assignee: taskData.assignee || 'Unassigned',
            completionPercentage: completionPercentage ?? 0,
        });

        revalidatePath(`/project-management/tasks/${id}`);
        revalidatePath('/project-management/tasks');
        return { message: 'Task updated successfully.' };
    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to update task.' };
    }
}

export async function deleteTask(taskId: string): Promise<{ message: string }> {
    try {
        await deleteDbTask(taskId);
        revalidatePath('/project-management/tasks');
        revalidatePath('/project-management/projects'); // Also revalidate projects in case task lists are shown
    } catch (error: any) {
        console.error('Database Error:', error);
        return { message: 'Failed to delete task.' };
    }
    redirect('/project-management/tasks');
}


export async function updateTaskStatus(taskId: string, newStatus: string): Promise<{ message: string; success: boolean; }> {
    const tasks = await getTasks();
    const task = tasks.find(t => t.id === taskId);

    if (!task) {
        return { message: 'Task not found.', success: false };
    }

    const blueprintInfo = await getBlueprintInfo(task.projectId);
    const statusInfo = blueprintInfo?.statuses?.find(s => s.id === newStatus);
    
    if (!statusInfo) {
        return { message: 'Invalid status for this project\'s blueprint.', success: false };
    }

    const completionPercentage = statusInfo.completionPercentage;
    const newAssignee = statusInfo.assignee;
    
    const updatePayload: Partial<Task> = {
        status: newStatus,
        completionPercentage: completionPercentage,
    };
    
    if (newAssignee && newAssignee !== 'Unassigned') {
        const users = await getUsers();
        const userExists = users.some(u => u.name === newAssignee);
        if (userExists) {
            updatePayload.assignee = newAssignee;
        } else {
            console.warn(`Assignee "${newAssignee}" for status "${newStatus}" not found. Task will not be reassigned.`);
        }
    }


    try {
        await updateDbTask({
            id: taskId,
            ...updatePayload,
        });

        revalidatePath('/project-management/tasks');
        revalidatePath(`/project-management/tasks/${taskId}`);
        revalidatePath(`/project-management/projects/${task.projectId}`);
        return { message: 'Task status updated successfully.', success: true };
    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to update task status.', success: false };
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
        description: `Created from estimation ${estimationId}.`,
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
    
    revalidatePath(`/project-management/projects/${projectId}`);
    return { message: `${tasksToCreate.length} task(s) created successfully from estimation.`, success: true };
  } catch (error) {
    console.error("Error creating tasks from estimation:", error);
    return { message: 'Failed to create tasks from estimation.', success: false };
  }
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
        return { message: 'Task created successfully.' };
    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to create task.' };
    }
}

export async function updateTaskDates(
  taskId: string,
  field: 'startDate' | 'endDate',
  newDate: string
): Promise<{ success: boolean; message: string }> {
  try {
    const tasks = await getTasks();
    const taskToUpdate = tasks.find(t => t.id === taskId);
    
    if (!taskToUpdate) {
      return { success: false, message: 'Task not found.' };
    }
    
    const projects = await getProjects();
    const project = projects.find(p => p.id === taskToUpdate.projectId);
    
    if (!project) {
        return { success: false, message: 'Parent project not found.' };
    }
    
    const newDateObj = new Date(newDate);
    const projectStartDate = new Date(project.startDate);
    const projectEndDate = new Date(project.endDate);

    if (newDateObj < projectStartDate) {
        return { success: false, message: `Task date cannot be before project start date (${format(projectStartDate, 'MMM dd, yyyy')}).` };
    }
    if (newDateObj > projectEndDate) {
        return { success: false, message: `Task date cannot be after project end date (${format(projectEndDate, 'MMM dd, yyyy')}).` };
    }

    const updatedTask = {
      ...taskToUpdate,
      [field]: newDate,
    };
    
    // Basic validation
    if (field === 'startDate' && updatedTask.endDate && new Date(newDate) > new Date(updatedTask.endDate)) {
      return { success: false, message: 'Start date cannot be after end date.' };
    }
     if (field === 'endDate' && updatedTask.startDate && new Date(newDate) < new Date(updatedTask.startDate)) {
      return { success: false, message: 'End date cannot be before start date.' };
    }

    await updateDbTask(updatedTask);

    revalidatePath('/project-management/projects');
    revalidatePath('/project-management/tasks');
    return { success: true, message: 'Task date updated successfully.' };
  } catch (error) {
    console.error(`Failed to update task ${field}:`, error);
    return { success: false, message: `Failed to update task ${field}.` };
  }
}

export async function createTaskFromSalesOrderItem(
  projectId: string,
  salesOrderItemId: string,
  salesOrderId: string
): Promise<{ message: string, success: boolean }> {
  try {
    const salesOrder = await getSalesOrderById(salesOrderId);
    if (!salesOrder) {
      return { message: 'Sales Order not found.', success: false };
    }

    const orderItem = salesOrder.items.find(item => item.id === salesOrderItemId);
    if (!orderItem) {
        return { message: 'Sales Order item not found.', success: false };
    }
    if (orderItem.isTaskCreated) {
        return { message: 'A task has already been created for this item.', success: false };
    }

    const product = await getProductById(orderItem.id);
    if (!product || product.type !== 'Finished Good') {
      return { message: 'Can only create tasks for Finished Goods.', success: false };
    }

    const blueprintInfo = await getBlueprintInfo(projectId);
    const initialStatus = blueprintInfo?.firstStatus || 'todo';
    const initialCompletion = await getCompletionPercentageForStatus(projectId, initialStatus);

    const budgetItems: BudgetItem[] = [];
    if (product.billOfMaterials) {
        product.billOfMaterials.forEach(item => {
            budgetItems.push({
                id: item.productId,
                name: item.name,
                quantity: item.quantity,
                cost: item.cost,
                type: 'product',
            });
        });
    }
    if (product.billOfServices) {
        product.billOfServices.forEach(item => {
            budgetItems.push({
                id: item.productId,
                name: item.name,
                quantity: item.quantity,
                cost: item.cost,
                type: 'labor',
            });
        });
    }

    const nextTaskId = await getNextTaskId();
    const newTask: Task = {
        id: nextTaskId,
        title: `${product.name} for SO: ${salesOrder.id}`,
        description: `Manufacturing task for product ${product.name} (${product.id}).`,
        label: 'feature',
        status: initialStatus,
        priority: 'medium',
        assignee: 'Unassigned',
        projectId,
        budget: product.purchasePrice,
        budgetItems: budgetItems,
        completionPercentage: initialCompletion ?? 0,
    };
    await createDbTask(newTask);

    // Mark the item as converted
    const updatedItems = salesOrder.items.map(item =>
        item.id === salesOrderItemId ? { ...item, isTaskCreated: true } : item
    );
    await updateSalesOrder({ ...salesOrder, items: updatedItems });
    
    revalidatePath(`/project-management/projects/${projectId}`);
    revalidatePath(`/sales/sales-orders/${salesOrder.id}`);
    return { message: `Task for ${product.name} created successfully.`, success: true };
  } catch (error) {
    console.error("Error creating task from sales order item:", error);
    return { message: 'Failed to create task.', success: false };
  }
}

export async function deleteMultipleTasks(taskIds: string[]): Promise<{ message: string }> {
    try {
        const tasks = await getTasks();
        const tasksToDelete = tasks.filter(t => taskIds.includes(t.id));
        
        if(tasksToDelete.length !== taskIds.length) {
             console.warn("Some task IDs provided for deletion were not found.");
        }

        for (const taskId of taskIds) {
            // Re-using deleteTask action logic but calling db function directly
            await deleteDbTask(taskId);
        }

        revalidatePath('/project-management/tasks');
        revalidatePath('/project-management/projects');
        return { message: `${taskIds.length} task(s) deleted successfully.` };
    } catch (error: any) {
        console.error('Database Error:', error);
        return { message: 'Failed to delete tasks.' };
    }
}
