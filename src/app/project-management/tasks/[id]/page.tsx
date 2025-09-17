
import { getTaskById, getProjects as fetchProjects, getIssuesByTaskId, getTaskBlueprints as fetchTaskBlueprints, getDespatches, getAttendance, getEmployees, getWorkHoursPreferences, getExpenses } from '@/lib/db';
import type { Task } from "@/components/project-management/tasks-list";
import type { Project } from "@/components/project-management/projects-list";
import type { Issue } from "@/components/project-management/issues-list";
import type { TaskBlueprint } from '@/components/project-management/task-blueprints-list';
import type { Despatch, Employee, WorkHoursSettings, Attendance, Expense } from '@/lib/db';
import { notFound } from 'next/navigation';
import { TaskDetailView, type CostDetails } from '@/components/project-management/task-detail-view';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ChevronLeft } from 'lucide-react';

async function getTask(id: string): Promise<Task | undefined> {
  return await getTaskById(id);
}

async function getProjects(): Promise<Project[]> {
    return await fetchProjects();
}

async function getIssues(taskId: string): Promise<Issue[]> {
    return await getIssuesByTaskId(taskId);
}

async function getTaskBlueprints(): Promise<TaskBlueprint[]> {
    return await fetchTaskBlueprints();
}

async function getTaskDespatches(taskId: string): Promise<Despatch[]> {
    const allDespatches = await getDespatches();
    return allDespatches.filter(d => d.taskId === taskId);
}

async function getTaskExpenses(taskId: string): Promise<Expense[]> {
    const allExpenses = await getExpenses();
    return allExpenses.filter(e => e.taskId === taskId);
}

function calculateEmployeeHourlyRate(employee: Employee, workSchedules: WorkHoursSettings[]): number {
    const schedule = workSchedules.find(ws => ws.id === employee.workScheduleId);
    if (!schedule) return 0;
    
    const totalSalary = (employee.baseSalary || 0) + (employee.allowances || 0);
    const dailyHours = schedule.dailyWorkingHours;
    
    const weeklyHolidaysCount = schedule.weeklyHolidays?.length ?? 0;
    const monthlyWorkingDays = (365.25 / 12) - (weeklyHolidaysCount * 4.33);

    if (dailyHours <= 0 || monthlyWorkingDays <= 0) return 0;

    const hourlyRate = totalSalary / (monthlyWorkingDays * dailyHours);
    return hourlyRate;
};


export default async function TaskDetailPage({ params }: { params: { id: string } }) {
  const task = await getTask(params.id);
  
  if (!task) {
    notFound();
  }
  
  const [projects, issues, taskBlueprints, despatches, allAttendance, allEmployees, workSchedules, otherExpenses] = await Promise.all([
    getProjects(),
    getIssues(task.id),
    getTaskBlueprints(),
    getTaskDespatches(task.id),
    getAttendance(),
    getEmployees(),
    getWorkHoursPreferences(),
    getTaskExpenses(task.id),
  ]);
  
  const project = projects.find(p => p.id === task.projectId);
  
  // Calculate Budget Costs
  const budgetProducts = task.budgetItems?.filter(i => i.type === 'product').reduce((s, i) => s + i.cost * i.quantity, 0) ?? 0;
  const budgetLabor = task.budgetItems?.filter(i => i.type === 'labor').reduce((s, i) => s + i.cost * i.quantity, 0) ?? 0;
  const budgetConsumables = task.budgetItems?.filter(i => i.id.startsWith('misc-')).reduce((s, i) => s + i.cost * i.quantity, 0) ?? 0;
  const budgetOtherExpenses = task.budgetItems?.filter(i => i.type === 'expense').reduce((s, i) => s + i.cost * i.quantity, 0) ?? 0;
  
  // Calculate Actual Costs
  const actualMaterialCost = despatches.flatMap(d => d.items).filter(i => !i.productId.startsWith('misc-cat-')).reduce((sum, item) => sum + item.cost * item.quantity, 0);
  const actualConsumableCost = despatches.flatMap(d => d.items).filter(i => i.productId.startsWith('misc-cat-')).reduce((sum, item) => sum + item.cost * item.quantity, 0);
  
  const employeeRates: Record<string, number> = allEmployees.reduce((acc, emp) => {
    acc[emp.id] = calculateEmployeeHourlyRate(emp, workSchedules);
    return acc;
  }, {} as Record<string, number>);

  const actualLaborCost = allAttendance.reduce((total, attendanceRecord) => {
    const taskEntries = attendanceRecord.entries.filter(entry => entry.taskId === task.id);
    const employeeRate = employeeRates[attendanceRecord.employeeId] || 0;
    const costForRecord = taskEntries.reduce((sum, entry) => sum + (entry.hours * employeeRate), 0);
    return total + costForRecord;
  }, 0);

  const actualOtherExpenseCost = otherExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  
  const actualAmount = actualMaterialCost + actualLaborCost + actualConsumableCost + actualOtherExpenseCost;

  const costDetails: CostDetails = {
    budget: {
        product: budgetProducts,
        labor: budgetLabor,
        consumable: budgetConsumables,
        expense: budgetOtherExpenses,
        total: task.budget ?? 0,
    },
    actual: {
        product: actualMaterialCost,
        labor: actualLaborCost,
        consumable: actualConsumableCost,
        expense: actualOtherExpenseCost,
        total: actualAmount,
    }
  };


  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
         <Button asChild variant="outline" size="sm">
            <Link href="/project-management/tasks">
                <ChevronLeft className="mr-2 h-4 w-4" />
                Back to Tasks
            </Link>
        </Button>
      </div>
      <TaskDetailView task={task} project={project} issues={issues} projects={projects} taskBlueprints={taskBlueprints} costDetails={costDetails} />
    </main>
  );
}
