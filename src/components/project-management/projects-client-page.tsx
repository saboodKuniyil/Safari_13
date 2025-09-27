

'use client';

import * as React from 'react';
import { ProjectsGanttChart, GanttView } from "@/components/project-management/projects-gantt-chart";
import { getProjects as fetchProjects, getTasks as fetchTasks, getTaskBlueprints as fetchTaskBlueprints, getEstimations } from '@/lib/db';
import type { Project } from "@/components/project-management/projects-list";
import type { Task } from "@/components/project-management/tasks-list";
import type { TaskBlueprint } from "@/components/project-management/task-blueprints-list";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GanttChart, List, Filter, CalendarIcon, ChevronDownIcon } from "lucide-react";
import { ProjectsList } from "@/components/project-management/projects-list";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { DateRange } from "react-day-picker";
import { addMonths, format, startOfMonth, endOfMonth } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import { AddProjectDialog } from '@/components/project-management/add-project-dialog';
import { useRouter } from 'next/navigation';
import { DropdownMenu, DropdownMenuContent, DropdownMenuCheckboxItem, DropdownMenuTrigger, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import type { Estimation } from '@/lib/db';

interface ProjectsClientPageProps {
    initialProjects: Project[];
    initialTasks: Task[];
    initialTaskBlueprints: TaskBlueprint[];
    estimations: Estimation[];
}

export function ProjectsClientPage({ 
    initialProjects, 
    initialTasks, 
    initialTaskBlueprints,
    estimations,
}: ProjectsClientPageProps) {
  const [projects, setProjects] = React.useState<Project[]>(initialProjects);
  const [tasks, setTasks] = React.useState<Task[]>(initialTasks);
  const [taskBlueprints, setTaskBlueprints] = React.useState<TaskBlueprint[]>(initialTaskBlueprints);
  const [isLoading, setIsLoading] = React.useState(false);
  const router = useRouter();

  const [activeTab, setActiveTab] = React.useState('gantt');
  const [ganttView, setGanttView] = React.useState<GanttView>('Months');
  const [dateRange, setDateRange] = React.useState<DateRange | undefined>({
    from: startOfMonth(new Date()),
    to: endOfMonth(addMonths(new Date(), 2)),
  });
  
  const [showStartDate, setShowStartDate] = React.useState(true);
  const [showEndDate, setShowEndDate] = React.useState(true);
  const [filteredProjectIds, setFilteredProjectIds] = React.useState<string[]>([]);
  
  const refreshData = React.useCallback(async () => {
      setIsLoading(true);
      const { projects, tasks, taskBlueprints, estimations: fetchedEstimations } = await getData();
      setProjects(projects);
      setTasks(tasks);
      setTaskBlueprints(taskBlueprints);
      // We may not need to update estimations if they are static for the page load
      setIsLoading(false);
  }, []);

  React.useEffect(() => {
    setProjects(initialProjects);
    setTasks(initialTasks);
    setTaskBlueprints(initialTaskBlueprints);
  }, [initialProjects, initialTasks, initialTaskBlueprints]);
  
  const filteredProjects = React.useMemo(() => {
    if (filteredProjectIds.length === 0) {
      return projects;
    }
    return projects.filter(p => filteredProjectIds.includes(p.id));
  }, [projects, filteredProjectIds]);

  const filteredTasks = React.useMemo(() => {
    if (filteredProjectIds.length === 0) {
      return tasks;
    }
    const selectedProjectIds = new Set(filteredProjectIds);
    return tasks.filter(t => selectedProjectIds.has(t.projectId));
  }, [tasks, filteredProjectIds]);

  async function getData() {
    const [projects, tasks, taskBlueprints, estimations] = await Promise.all([
      fetchProjects(),
      fetchTasks(),
      fetchTaskBlueprints(),
      getEstimations(),
    ]);
    return { projects, tasks, taskBlueprints, estimations };
  }

  return (
    <>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
            <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-sm -mx-4 px-4 pt-2 -mt-2">
                <Card className="mb-4">
                    <CardContent className="p-2 flex items-center gap-2">
                      <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                              <Button variant="outline" size="sm"><Filter className="h-4 w-4 mr-2"/> Filter ({filteredProjectIds.length > 0 ? filteredProjectIds.length : 'All'})</Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent>
                              <DropdownMenuLabel>Filter Projects</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              {projects.map(project => (
                                  <DropdownMenuCheckboxItem
                                      key={project.id}
                                      checked={filteredProjectIds.includes(project.id)}
                                      onCheckedChange={(checked) => {
                                          setFilteredProjectIds(current => 
                                              checked 
                                              ? [...current, project.id]
                                              : current.filter(id => id !== project.id)
                                          )
                                      }}
                                  >
                                      {project.title}
                                  </DropdownMenuCheckboxItem>
                              ))}
                          </DropdownMenuContent>
                      </DropdownMenu>
                       <AddProjectDialog taskBlueprints={taskBlueprints} />
                       <TabsList>
                            <TabsTrigger value="gantt"><GanttChart className="mr-2 h-4 w-4" />Gantt</TabsTrigger>
                            <TabsTrigger value="list"><List className="mr-2 h-4 w-4" />List</TabsTrigger>
                        </TabsList>
                       {activeTab === 'gantt' && (
                         <>
                           <Select value={ganttView} onValueChange={(v) => setGanttView(v as GanttView)}>
                              <SelectTrigger className="w-[120px] h-9">
                                <SelectValue/>
                              </SelectTrigger>
                              <SelectContent>
                                  <SelectItem value="Days">Days</SelectItem>
                                  <SelectItem value="Weeks">Weeks</SelectItem>
                                  <SelectItem value="Months">Months</SelectItem>
                              </SelectContent>
                          </Select>
                          <Popover>
                              <PopoverTrigger asChild>
                                  <Button id="date" variant={"outline"} className={cn("w-auto justify-start text-left font-normal h-9", !dateRange && "text-muted-foreground")}>
                                      <CalendarIcon className="mr-2 h-4 w-4" />
                                      {dateRange?.from ? (dateRange.to ? (<>{format(dateRange.from, "LLL dd, y")} - {format(dateRange.to, "LLL dd, y")}</>) : (format(dateRange.from, "LLL dd, y"))) : (<span>Pick a date</span>)}
                                  </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0" align="end">
                                  <Calendar initialFocus mode="range" defaultMonth={dateRange?.from} selected={dateRange} onSelect={setDateRange} numberOfMonths={2} />
                              </PopoverContent>
                          </Popover>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="outline" size="sm">
                                Columns <ChevronDownIcon className="ml-2 h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                              <DropdownMenuCheckboxItem
                                checked={showStartDate}
                                onCheckedChange={setShowStartDate}
                              >
                                Start Date
                              </DropdownMenuCheckboxItem>
                              <DropdownMenuCheckboxItem
                                checked={showEndDate}
                                onCheckedChange={setShowEndDate}
                              >
                                End Date
                              </DropdownMenuCheckboxItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                         </>
                       )}
                    </CardContent>
                </Card>
            </div>
            <TabsContent value="gantt">
                   <ProjectsGanttChart 
                        projects={filteredProjects} 
                        tasks={filteredTasks} 
                        view={ganttView} 
                        dateRange={dateRange} 
                        onDateChange={refreshData}
                        showStartDate={showStartDate}
                        showEndDate={showEndDate}
                    />
            </TabsContent>
            <TabsContent value="list">
                 <ProjectsList 
                    data={filteredProjects} 
                    tasks={filteredTasks} 
                    taskBlueprints={taskBlueprints} 
                    onDataChange={refreshData} 
                />
            </TabsContent>
        </Tabs>
    </>
  );
}
