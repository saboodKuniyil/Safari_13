
import { getProjects, getTasks } from '@/lib/db';
import type { Project, Task } from '@/lib/db';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { BarChart, Briefcase, DollarSign, Percent } from "lucide-react";
import { ProjectsByStatusChart } from '@/components/project-management/projects-by-status-chart';
import { ProjectsByManagerChart } from '@/components/project-management/projects-by-manager-chart';
import { ProjectsByPriorityChart } from '@/components/project-management/projects-by-priority-chart';

async function getProjectData() {
    const [projects, tasks] = await Promise.all([
        getProjects(),
        getTasks(),
    ]);
    return { projects, tasks };
}

function formatCurrency(amount: number, compact = false) {
    if (compact) {
        if (amount >= 1000000) return `$${(amount / 1000000).toFixed(1)}M`;
        if (amount >= 1000) return `$${(amount / 1000).toFixed(1)}K`;
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

export default async function ProjectManagementDashboardPage() {
    const { projects, tasks } = await getProjectData();

    const totalProjects = projects.length;
    const totalBudget = tasks.reduce((acc, task) => acc + (task.budget || 0), 0);
    const totalExpense = tasks.reduce((acc, task) => acc + (task.actualAmount || 0), 0);
    const budgetUtilization = totalBudget > 0 ? (totalExpense / totalBudget) * 100 : 0;

    const stats = [
        {
            title: "Total Projects",
            value: totalProjects.toString(),
            Icon: Briefcase,
        },
        {
            title: "Total Expense",
            value: formatCurrency(totalExpense, true),
            Icon: DollarSign,
        },
        {
            title: "Total Budget",
            value: formatCurrency(totalBudget, true),
            Icon: DollarSign,
        },
        {
            title: "Budget Utilization",
            value: `${budgetUtilization.toFixed(1)}%`,
            Icon: Percent,
        },
    ];

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
        <div className="flex items-center justify-between space-y-2">
            <h1 className="text-3xl font-bold tracking-tight font-headline">Project Management Summary</h1>
        </div>
         <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => (
                <Card key={stat.title} className="hover:shadow-lg transition-shadow duration-300">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                        <BarChart className={`h-4 w-4 text-muted-foreground`} />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stat.value}</div>
                    </CardContent>
                </Card>
            ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ProjectsByStatusChart projects={projects} />
            <ProjectsByManagerChart projects={projects} />
        </div>
         <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
             <ProjectsByPriorityChart tasks={tasks} />
        </div>
    </main>
  );
}
