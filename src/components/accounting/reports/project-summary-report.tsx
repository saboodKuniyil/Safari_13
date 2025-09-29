'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon, Briefcase, CheckSquare, AlertTriangle, Printer } from 'lucide-react';
import { DateRange } from 'react-day-picker';
import { format, startOfMonth } from 'date-fns';
import { cn } from '@/lib/utils';
import { getProjectSummaryData, type ProjectSummaryData } from '@/app/reports/actions';
import { useModules } from '@/context/modules-context';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getTasks, getIssues, getProjects } from '@/lib/db';
import type { Task, Issue, Project } from '@/lib/db';
import Link from 'next/link';
import ReactDOMServer from 'react-dom/server';
import { ProjectSummaryPrintLayout } from './project-summary-print-layout';

function ProjectSummaryTable({ data, isLoading, formatCurrency }: { data: ProjectSummaryData, isLoading: boolean, formatCurrency: (amount: number) => string }) {
    return (
        <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Project</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Tasks</TableHead>
                        <TableHead>Open Issues</TableHead>
                        <TableHead className="text-right">Budget</TableHead>
                        <TableHead className="text-right">Actual Cost</TableHead>
                        <TableHead className="text-right">Variance</TableHead>
                        <TableHead className="w-[150px]">Progress</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                {isLoading ? (
                     [...Array(5)].map((_, i) => (
                        <TableRow key={i}>
                            <TableCell colSpan={8}><Skeleton className="h-6 w-full" /></TableCell>
                        </TableRow>
                    ))
                ) : data?.length ? (
                    data.map((project) => (
                        <TableRow key={project.id}>
                            <TableCell className="font-medium">{project.title}</TableCell>
                            <TableCell>{project.customer}</TableCell>
                            <TableCell>{project.taskCount}</TableCell>
                            <TableCell className={cn(project.issueCount > 0 && "text-destructive font-bold")}>{project.issueCount}</TableCell>
                            <TableCell className="text-right font-mono">{formatCurrency(project.budget)}</TableCell>
                            <TableCell className="text-right font-mono">{formatCurrency(project.actualCost)}</TableCell>
                            <TableCell className={cn("text-right font-mono", project.variance < 0 ? 'text-red-600' : 'text-green-600')}>
                                {formatCurrency(project.variance)}
                            </TableCell>
                            <TableCell>
                                <div className="flex items-center gap-2">
                                    <Progress value={project.completionPercentage} className="h-2" />
                                    <span className="text-xs font-medium">{project.completionPercentage.toFixed(0)}%</span>
                                </div>
                            </TableCell>
                        </TableRow>
                    ))
                ) : (
                    <TableRow>
                        <TableCell colSpan={8} className="h-24 text-center">
                            No projects found for the selected period.
                        </TableCell>
                    </TableRow>
                )}
                </TableBody>
            </Table>
        </div>
    )
}

function TaskSummaryTable({ tasks, projects, isLoading, formatCurrency }: { tasks: Task[], projects: Project[], isLoading: boolean, formatCurrency: (amount: number) => string }) {
    return (
        <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Task</TableHead>
                        <TableHead>Project</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Priority</TableHead>
                        <TableHead className="text-right">Budget</TableHead>
                        <TableHead className="text-right">Actual</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                {isLoading ? (
                     [...Array(5)].map((_, i) => (
                        <TableRow key={i}>
                            <TableCell colSpan={6}><Skeleton className="h-6 w-full" /></TableCell>
                        </TableRow>
                    ))
                ) : tasks?.length ? (
                    tasks.map((task) => {
                        const project = projects.find(p => p.id === task.projectId);
                        return (
                            <TableRow key={task.id}>
                                <TableCell className="font-medium">
                                    <Link href={`/project-management/tasks/${task.id}`} className="hover:underline text-primary">{task.title}</Link>
                                </TableCell>
                                <TableCell>{project?.title}</TableCell>
                                <TableCell>{task.status}</TableCell>
                                <TableCell>{task.priority}</TableCell>
                                <TableCell className="text-right font-mono">{formatCurrency(task.budget || 0)}</TableCell>
                                <TableCell className="text-right font-mono">{formatCurrency(task.actualAmount || 0)}</TableCell>
                            </TableRow>
                        )
                    })
                ) : (
                    <TableRow>
                        <TableCell colSpan={6} className="h-24 text-center">
                            No tasks found for the selected period.
                        </TableCell>
                    </TableRow>
                )}
                </TableBody>
            </Table>
        </div>
    )
}

function IssueSummaryTable({ issues, tasks, projects, isLoading }: { issues: Issue[], tasks: Task[], projects: Project[], isLoading: boolean }) {
    const openIssues = issues.filter(i => i.status === 'open');
    return (
        <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Issue</TableHead>
                        <TableHead>Task</TableHead>
                        <TableHead>Project</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Priority</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                {isLoading ? (
                     [...Array(5)].map((_, i) => (
                        <TableRow key={i}>
                            <TableCell colSpan={5}><Skeleton className="h-6 w-full" /></TableCell>
                        </TableRow>
                    ))
                ) : openIssues?.length ? (
                    openIssues.map((issue) => {
                        const task = tasks.find(t => t.id === issue.taskId);
                        const project = projects.find(p => p.id === task?.projectId);
                        return (
                            <TableRow key={issue.id}>
                                <TableCell className="font-medium">
                                     <Link href={`/project-management/issues/${issue.id}`} className="hover:underline text-primary">{issue.title}</Link>
                                </TableCell>
                                <TableCell>{task?.title}</TableCell>
                                <TableCell>{project?.title}</TableCell>
                                <TableCell>{issue.status}</TableCell>
                                <TableCell>{issue.priority}</TableCell>
                            </TableRow>
                        )
                    })
                ) : (
                    <TableRow>
                        <TableCell colSpan={5} className="h-24 text-center">
                            No open issues found.
                        </TableCell>
                    </TableRow>
                )}
                </TableBody>
            </Table>
        </div>
    )
}

export function ProjectSummaryReport() {
    const [date, setDate] = React.useState<DateRange | undefined>({
        from: startOfMonth(new Date()),
        to: new Date(),
    });
    const [projectData, setProjectData] = React.useState<ProjectSummaryData | null>(null);
    const [allTasks, setAllTasks] = React.useState<Task[]>([]);
    const [allIssues, setAllIssues] = React.useState<Issue[]>([]);
    const [allProjects, setAllProjects] = React.useState<Project[]>([]);

    const [isLoading, setIsLoading] = React.useState(false);
    const { currency, companyProfile } = useModules();
    
    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);

    const handleFetchReport = React.useCallback(async () => {
        if (!date?.from || !date?.to) return;
        setIsLoading(true);
        const fromDate = format(date.from, 'yyyy-MM-dd');
        const toDate = format(date.to, 'yyyy-MM-dd');
        
        const [
            summaryData,
            tasksData,
            issuesData,
            projectsData
        ] = await Promise.all([
            getProjectSummaryData({ from: fromDate, to: toDate }),
            getTasks(),
            getIssues(),
            getProjects()
        ]);
        
        setProjectData(summaryData);
        setAllTasks(tasksData);
        setAllIssues(issuesData);
        setAllProjects(projectsData);
        setIsLoading(false);
    }, [date]);

    React.useEffect(() => {
        handleFetchReport();
    }, [handleFetchReport]);

    const handlePrint = () => {
        if (!projectData || !date?.from) return;
        const printWindow = window.open('', '_blank', 'height=800,width=800');
        if (printWindow) {
        const printContent = ReactDOMServer.renderToString(
            <ProjectSummaryPrintLayout
                data={projectData}
                fromDate={format(date.from, 'PPP')}
                toDate={date.to ? format(date.to, 'PPP') : ''}
                companyProfile={companyProfile}
                currency={currency}
            />
        );
        printWindow.document.write(printContent);
        printWindow.document.close();
        printWindow.focus();
        }
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
                    <div>
                        <CardTitle>Project Summary Report</CardTitle>
                        <CardDescription>A financial and progress overview of all projects, tasks and issues.</CardDescription>
                    </div>
                     <div className="flex gap-2 items-center">
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button id="date" variant={"outline"} className={cn("w-[300px] justify-start text-left font-normal", !date && "text-muted-foreground")}>
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {date?.from ? (date.to ? (<>{format(date.from, "LLL dd, y")} - {format(date.to, "LLL dd, y")}</>) : (format(date.from, "LLL dd, y"))) : (<span>Pick a date</span>)}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="end">
                                <Calendar initialFocus mode="range" defaultMonth={date?.from} selected={date} onSelect={setDate} numberOfMonths={2} />
                            </PopoverContent>
                        </Popover>
                         <Button onClick={handleFetchReport} disabled={isLoading}>
                            {isLoading ? 'Generating...' : 'Generate Report'}
                        </Button>
                        <Button variant="outline" size="icon" onClick={handlePrint} disabled={!projectData}>
                            <Printer className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                 <Tabs defaultValue="project-summary">
                    <TabsList>
                        <TabsTrigger value="project-summary"><Briefcase className="mr-2 h-4 w-4"/>Project Summary</TabsTrigger>
                        <TabsTrigger value="task-summary"><CheckSquare className="mr-2 h-4 w-4"/>Task Summary</TabsTrigger>
                        <TabsTrigger value="issue-summary"><AlertTriangle className="mr-2 h-4 w-4"/>Issue Summary</TabsTrigger>
                    </TabsList>
                    <TabsContent value="project-summary" className="mt-4">
                        <ProjectSummaryTable data={projectData || []} isLoading={isLoading} formatCurrency={formatCurrency} />
                    </TabsContent>
                    <TabsContent value="task-summary" className="mt-4">
                        <TaskSummaryTable tasks={allTasks} projects={allProjects} isLoading={isLoading} formatCurrency={formatCurrency} />
                    </TabsContent>
                    <TabsContent value="issue-summary" className="mt-4">
                        <IssueSummaryTable issues={allIssues} tasks={allTasks} projects={allProjects} isLoading={isLoading} />
                    </TabsContent>
                 </Tabs>
            </CardContent>
        </Card>
    );
}
