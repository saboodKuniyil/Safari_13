
'use client'

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { Project } from "./projects-list"
import type { Task } from "./tasks-list"
import type { Issue } from "./issues-list"
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar"
import { Button } from "../ui/button"
import { Pencil, Trash2, Briefcase, AlertTriangle, PlusCircle, DollarSign, Check } from "lucide-react"
import React from "react"
import Link from "next/link"
import { EditTaskDialog } from "./edit-task-dialog"
import { DeleteTaskDialog } from "./delete-task-dialog"
import { AddIssueDialog } from "./add-issue-dialog"
import { TaskBlueprint } from "./task-blueprints-list"
import { useModules } from "@/context/modules-context"
import { cn } from "@/lib/utils"
import { parseISO, format } from 'date-fns';
import { useToast } from "@/hooks/use-toast"
import { updateTaskStatus } from "@/app/project-management/tasks/actions"

export type CostDetails = {
    budget: { product: number; labor: number; consumable: number; expense: number; total: number };
    actual: { product: number; labor: number; consumable: number; expense: number; total: number };
};

interface TaskDetailViewProps {
    task: Task
    project?: Project
    issues: Issue[]
    projects: Project[]
    taskBlueprints: TaskBlueprint[]
    costDetails: CostDetails
}

const statusColors: Record<string, string> = {
    'in-progress': 'bg-blue-500/20 text-blue-700 dark:text-blue-300',
    'done': 'bg-green-500/20 text-green-700 dark:text-green-300',
    'backlog': 'bg-gray-500/20 text-gray-700 dark:text-gray-300',
    'todo': 'bg-purple-500/20 text-purple-700 dark:text-purple-300',
    'canceled': 'bg-red-500/20 text-red-700 dark:text-red-300',
    'in-development': 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-300',
    'in-review': 'bg-indigo-500/20 text-indigo-700 dark:text-indigo-300',
    'merged': 'bg-pink-500/20 text-pink-700 dark:text-pink-300',
};

const issueStatusColors: Record<Issue['status'], string> = {
    'open': 'bg-red-500/20 text-red-700 dark:text-red-300',
    'in-progress': 'bg-blue-500/20 text-blue-700 dark:text-blue-300',
    'closed': 'bg-green-500/20 text-green-700 dark:text-green-300',
}

const priorityColors: Record<Task['priority'], string> = {
    'low': 'text-green-600',
    'medium': 'text-yellow-600',
    'high': 'text-red-600',
};

const labelColors: Record<Task['label'], string> = {
    'bug': 'bg-red-500/20 text-red-700 dark:text-red-300',
    'feature': 'bg-blue-500/20 text-blue-700 dark:text-blue-300',
    'documentation': 'bg-gray-500/20 text-gray-700 dark:text-gray-300',
}

const formatDate = (dateString: string | undefined) => {
    if (!dateString) return 'Not set';
    const date = parseISO(dateString);
    return format(date, 'MMM dd, yyyy');
};

export function TaskDetailView({ task, project, issues, projects, taskBlueprints, costDetails }: TaskDetailViewProps) {
    const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
    const { currency } = useModules();
    const [isPending, startTransition] = React.useTransition();
    const { toast } = useToast();

    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);
    
    const costData = [
        { category: 'Products / Materials', budget: costDetails.budget.product, actual: costDetails.actual.product },
        { category: 'Labor', budget: costDetails.budget.labor, actual: costDetails.actual.labor },
        { category: 'Consumable Materials', budget: costDetails.budget.consumable, actual: costDetails.actual.consumable },
        { category: 'Other Expenses', budget: costDetails.budget.expense, actual: costDetails.actual.expense },
    ];
    const totalVariance = costDetails.budget.total - costDetails.actual.total;

    const selectedProject = projects.find(p => p.id === task.projectId);
    const selectedBlueprint = taskBlueprints.find(b => b.id === selectedProject?.taskBlueprintId);
    const availableStatuses = selectedBlueprint?.statuses ?? [];
    
    const currentStatusIndex = availableStatuses.findIndex(s => s.name.toLowerCase().replace(/\s/g, '-') === task.status);

    const handleStatusChange = (newStatus: string) => {
        startTransition(async () => {
            const result = await updateTaskStatus(task.id, newStatus);
            if(result.message.includes('success')) {
                toast({
                    title: 'Success',
                    description: result.message,
                });
            } else {
                toast({
                    variant: 'destructive',
                    title: 'Error',
                    description: result.message,
                });
            }
        })
    };

    return (
        <div className="space-y-6">
             <Card>
                <CardHeader className="p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="text-3xl font-bold font-headline">{task.title}</CardTitle>
                            <CardDescription>{task.id}</CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                             <Button variant="outline" size="icon" onClick={() => setIsEditDialogOpen(true)}>
                                <Pencil className="h-4 w-4" />
                                <span className="sr-only">Edit Task</span>
                            </Button>
                            <Button variant="destructive" size="icon" onClick={() => setIsDeleteDialogOpen(true)}>
                                <Trash2 className="h-4 w-4" />
                                <span className="sr-only">Delete Task</span>
                            </Button>
                        </div>
                    </div>
                     <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t">
                        {availableStatuses.map((status, index) => {
                            const statusId = status.name.toLowerCase().replace(/\s/g, '-');
                            const isCurrent = index === currentStatusIndex;
                            const isPast = index < currentStatusIndex;
                            const isNext = index === currentStatusIndex + 1;

                            if (isPast) {
                                return <Button key={statusId} variant="secondary" size="sm" className="cursor-not-allowed"><Check className="mr-2 h-4 w-4"/>{status.name}</Button>
                            }
                            if (isCurrent) {
                                return <Button key={statusId} size="sm" className="bg-primary hover:bg-primary cursor-default" disabled>{status.name}</Button>
                            }
                            if (isNext) {
                                return <Button key={statusId} size="sm" variant="default" className="bg-green-600 hover:bg-green-700" onClick={() => handleStatusChange(statusId)} disabled={isPending}>{status.name}</Button>
                            }
                            return <Button key={statusId} size="sm" variant="outline" onClick={() => handleStatusChange(statusId)} disabled={isPending}>{status.name}</Button>
                        })}
                    </div>
                </CardHeader>
                <CardContent className="space-y-6 p-4 pt-0">
                    {task.description && <p className="text-muted-foreground">{task.description}</p>}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                            <p className="font-semibold">Assignee</p>
                             <div className="flex items-center gap-2">
                                <Avatar className="h-6 w-6">
                                    <AvatarImage src={`https://placehold.co/100x100.png?text=${task.assignee.charAt(0)}`} />
                                    <AvatarFallback>{task.assignee.charAt(0)}</AvatarFallback>
                                </Avatar>
                                {task.assignee}
                            </div>
                        </div>
                        <div>
                            <p className="font-semibold">Priority</p>
                            <p className={`capitalize font-medium ${priorityColors[task.priority]}`}>{task.priority}</p>
                        </div>
                        <div>
                            <p className="font-semibold">Start Date</p>
                            <p>{formatDate(task.startDate)}</p>
                        </div>
                        <div>
                            <p className="font-semibold">End Date</p>
                            <p>{formatDate(task.endDate)}</p>
                        </div>
                         <div>
                            <p className="font-semibold">Label</p>
                             <Badge variant="outline" className={`capitalize border-0 ${labelColors[task.label]}`}>{task.label}</Badge>
                        </div>
                        {project && (
                             <div>
                                <p className="font-semibold">Project</p>
                                <Button variant="link" asChild className="p-0 h-auto">
                                    <Link href={`/project-management/projects/${project.id}`} className="flex items-center gap-1">
                                        <Briefcase className="h-4 w-4" />
                                        {project.title}
                                    </Link>
                                </Button>
                            </div>
                        )}
                    </div>

                    <div>
                        <p className="font-semibold text-sm mb-1">Completion</p>
                        <div className="flex items-center gap-2">
                             <Progress value={task.completionPercentage} className="h-2" />
                             <span className="text-sm font-medium text-muted-foreground">{task.completionPercentage}%</span>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="p-4">
                    <CardTitle className="flex items-center"><DollarSign className="mr-2 h-5 w-5" />Budget vs. Actual</CardTitle>
                    <CardDescription>A breakdown of the financial performance for this task.</CardDescription>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Category</TableHead>
                                <TableHead className="text-right">Budget</TableHead>
                                <TableHead className="text-right">Actual</TableHead>
                                <TableHead className="text-right">Variance</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {costData.map(item => {
                                const variance = item.budget - item.actual;
                                return (
                                    <TableRow key={item.category}>
                                        <TableCell className="font-medium">{item.category}</TableCell>
                                        <TableCell className="text-right font-mono">{formatCurrency(item.budget)}</TableCell>
                                        <TableCell className="text-right font-mono">{formatCurrency(item.actual)}</TableCell>
                                        <TableCell className={cn("text-right font-mono", variance < 0 ? 'text-red-600' : 'text-green-600')}>
                                            {formatCurrency(variance)}
                                        </TableCell>
                                    </TableRow>
                                )
                            })}
                        </TableBody>
                        <TableRow className="font-bold border-t-2">
                            <TableCell>Total</TableCell>
                            <TableCell className="text-right font-mono">{formatCurrency(costDetails.budget.total)}</TableCell>
                            <TableCell className="text-right font-mono">{formatCurrency(costDetails.actual.total)}</TableCell>
                            <TableCell className={cn("text-right font-mono", totalVariance < 0 ? 'text-red-600' : 'text-green-600')}>
                                {formatCurrency(totalVariance)}
                            </TableCell>
                        </TableRow>
                    </Table>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="p-4">
                    <div className="flex items-center justify-between">
                        <div className="space-y-1">
                            <CardTitle className="flex items-center"><AlertTriangle className="mr-2 h-5 w-5" />Related Issues</CardTitle>
                            <CardDescription>A list of issues associated with this task.</CardDescription>
                        </div>
                        <AddIssueDialog 
                            tasks={[task]} 
                            defaultTaskId={task.id}
                            trigger={
                                <Button size="sm">
                                    <PlusCircle className="mr-2 h-4 w-4" />
                                    Add Issue
                                </Button>
                            }
                        />
                    </div>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="p-2">Issue ID</TableHead>
                                <TableHead className="p-2">Title</TableHead>
                                <TableHead className="p-2">Status</TableHead>
                                <TableHead className="p-2">Priority</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {issues.map((issue) => (
                                <TableRow key={issue.id}>
                                    <TableCell className="p-2">
                                         <Link href={`/project-management/issues/${issue.id}`} className="hover:underline font-medium">
                                            {issue.id}
                                        </Link>
                                    </TableCell>
                                    <TableCell className="max-w-xs truncate p-2">
                                        <Link href={`/project-management/issues/${issue.id}`} className="hover:underline">
                                            {issue.title}
                                        </Link>
                                    </TableCell>
                                    <TableCell className="p-2"><Badge variant="outline" className={`capitalize border-0 ${issueStatusColors[issue.status]}`}>{issue.status}</Badge></TableCell>
                                    <TableCell className="p-2"><div className={`capitalize font-medium ${priorityColors[issue.priority as keyof typeof priorityColors]}`}>{issue.priority}</div></TableCell>
                                </TableRow>
                            ))}
                            {issues.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-24 text-center p-2">No issues for this task.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
            <EditTaskDialog task={task} projects={projects} taskBlueprints={taskBlueprints} isOpen={isEditDialogOpen} setIsOpen={setIsEditDialogOpen} />
            <DeleteTaskDialog task={task} isOpen={isDeleteDialogOpen} setIsOpen={setIsDeleteDialogOpen} />
        </div>
    )
}
