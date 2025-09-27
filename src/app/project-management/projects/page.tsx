
'use client';

import * as React from 'react';
import { ProjectsGanttChart, GanttView } from "@/components/project-management/projects-gantt-chart";
import { getProjects as fetchProjects, getTasks as fetchTasks, getTaskBlueprints as fetchTaskBlueprints } from '@/lib/db';
import type { Project } from "@/components/project-management/projects-list";
import type { Task } from "@/components/project-management/tasks-list";
import type { TaskBlueprint } from "@/components/project-management/task-blueprints-list";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GanttChart, List } from "lucide-react";
import { ProjectsList } from "@/components/project-management/projects-list";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Filter } from "lucide-react";
import { cn } from "@/lib/utils";
import { DateRange } from "react-day-picker";
import { addMonths, format, startOfMonth, endOfMonth } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AddProjectDialog } from '@/components/project-management/add-project-dialog';

async function getData() {
  const [projects, tasks, taskBlueprints] = await Promise.all([
    fetchProjects(),
    fetchTasks(),
    fetchTaskBlueprints(),
  ]);
  return { projects, tasks, taskBlueprints };
}

export default function ProjectsPage() {
  const [projects, setProjects] = React.useState<Project[]>([]);
  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [taskBlueprints, setTaskBlueprints] = React.useState<TaskBlueprint[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  const [ganttView, setGanttView] = React.useState<GanttView>('Months');
  const [dateRange, setDateRange] = React.useState<DateRange | undefined>({
    from: startOfMonth(new Date()),
    to: endOfMonth(addMonths(new Date(), 2)),
  });

  React.useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      const { projects, tasks, taskBlueprints } = await getData();
      setProjects(projects);
      setTasks(tasks);
      setTaskBlueprints(taskBlueprints);
      setIsLoading(false);
    }
    loadData();
  }, []);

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
                <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Controls</CardTitle>
                      <CardDescription>Adjust the Gantt chart view.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                       <div className="space-y-2">
                          <label className="text-sm font-medium">Date Range</label>
                          <Popover>
                              <PopoverTrigger asChild>
                                  <Button id="date" variant={"outline"} className={cn("w-full justify-start text-left font-normal", !dateRange && "text-muted-foreground")}>
                                      <CalendarIcon className="mr-2 h-4 w-4" />
                                      {dateRange?.from ? (dateRange.to ? (<>{format(dateRange.from, "LLL dd, y")} - {format(dateRange.to, "LLL dd, y")}</>) : (format(dateRange.from, "LLL dd, y"))) : (<span>Pick a date</span>)}
                                  </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0" align="start">
                                  <Calendar initialFocus mode="range" defaultMonth={dateRange?.from} selected={dateRange} onSelect={setDateRange} numberOfMonths={2} />
                              </PopoverContent>
                          </Popover>
                       </div>
                       <div className="space-y-2">
                          <label className="text-sm font-medium">View</label>
                          <Select value={ganttView} onValueChange={(v) => setGanttView(v as GanttView)}>
                              <SelectTrigger><SelectValue/></SelectTrigger>
                              <SelectContent>
                                  <SelectItem value="Days">Days</SelectItem>
                                  <SelectItem value="Weeks">Weeks</SelectItem>
                                  <SelectItem value="Months">Months</SelectItem>
                              </SelectContent>
                          </Select>
                       </div>
                       <Button variant="outline" className="w-full">Automation</Button>
                       <AddProjectDialog taskBlueprints={taskBlueprints} />
                       <Button variant="outline" size="icon" className="w-full"><Filter className="h-4 w-4 mr-2"/> Filter</Button>
                    </CardContent>
                  </Card>
                   <ProjectsGanttChart projects={projects} tasks={tasks} view={ganttView} dateRange={dateRange} />
                </div>
            </TabsContent>
            <TabsContent value="list">
                 <ProjectsList data={projects} tasks={tasks} taskBlueprints={taskBlueprints} />
            </TabsContent>
        </Tabs>
    </main>
  );
}
