
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Briefcase, CheckSquare, AlertTriangle, Settings, Home } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import ProjectsPage from "../projects/page";
import TasksPage from "../tasks/page";
import IssuesPage from "../issues/page";
import ProjectManagementSettingsPage from "../settings/page";

export default function ProjectManagementDashboardPage() {

    const stats = [
        {
            title: "Active Projects",
            value: "12",
            Icon: Briefcase,
        },
        {
            title: "Tasks Completed",
            value: "234",
            Icon: CheckSquare,
        },
        {
            title: "Open Issues",
            value: "15",
            Icon: AlertTriangle,
        },
    ];

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Project Management</h1>
      </div>
       <Tabs defaultValue="dashboard" className="space-y-4">
          <TabsList>
             <TabsTrigger value="dashboard">
              <Home className="mr-2 h-4 w-4" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="projects">
              <Briefcase className="mr-2 h-4 w-4" />
              Projects
            </TabsTrigger>
            <TabsTrigger value="tasks">
              <CheckSquare className="mr-2 h-4 w-4" />
              Tasks
            </TabsTrigger>
            <TabsTrigger value="issues">
              <AlertTriangle className="mr-2 h-4 w-4" />
              Issues
            </TabsTrigger>
            <TabsTrigger value="settings">
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </TabsTrigger>
          </TabsList>
          <TabsContent value="dashboard">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {stats.map((stat) => (
                        <Card key={stat.title} className="hover:shadow-lg transition-shadow duration-300">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                                <stat.Icon className={`h-4 w-4 text-muted-foreground`} />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{stat.value}</div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
          </TabsContent>
          <TabsContent value="projects">
            <ProjectsPage />
          </TabsContent>
          <TabsContent value="tasks">
            <TasksPage />
          </TabsContent>
          <TabsContent value="issues">
            <IssuesPage />
          </TabsContent>
          <TabsContent value="settings">
            <ProjectManagementSettingsPage />
          </TabsContent>
        </Tabs>
    </main>
  );
}
