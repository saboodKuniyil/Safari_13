
'use client';

import * as React from 'react';
import { eachDayOfInterval, eachMonthOfInterval, format, differenceInDays, startOfMonth, endOfMonth, addMonths, isToday, startOfDay } from 'date-fns';
import type { Project } from './projects-list';
import type { Task } from './tasks-list';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AddProjectDialog } from './add-project-dialog';
import { getTaskBlueprints } from '@/lib/db';
import { Filter, ChevronDown, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import type { TaskBlueprint } from './task-blueprints-list';
import Link from 'next/link';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { DateRange } from 'react-day-picker';
import { cn } from '@/lib/utils';


const DAY_WIDTH = 40; // width of a single day column in pixels

type GanttView = 'Months' | 'Weeks' | 'Days';

interface GanttChartProps {
    projects: Project[];
    tasks: Task[];
}

export function ProjectsGanttChart({ projects, tasks }: GanttChartProps) {
    const [view, setView] = React.useState<GanttView>('Months');
    
    const [dateRange, setDateRange] = React.useState<DateRange | undefined>({
      from: startOfMonth(new Date()),
      to: endOfMonth(addMonths(new Date(), 2)),
    });

    const [taskBlueprints, setTaskBlueprints] = React.useState<TaskBlueprint[]>([]);
    const [expandedProjects, setExpandedProjects] = React.useState<Set<string>>(new Set(projects.map(p => p.id)));
    
    React.useEffect(() => {
        getTaskBlueprints().then(setTaskBlueprints);
    }, []);
    
    const toggleProjectExpansion = (projectId: string) => {
        setExpandedProjects(prev => {
            const newSet = new Set(prev);
            if (newSet.has(projectId)) {
                newSet.delete(projectId);
            } else {
                newSet.add(projectId);
            }
            return newSet;
        });
    };

    const timelineContainerRef = React.useRef<HTMLDivElement>(null);
    const todayRef = React.useRef<HTMLDivElement>(null);
    
     React.useEffect(() => {
        if(todayRef.current && timelineContainerRef.current) {
            const container = timelineContainerRef.current;
            const todayMarker = todayRef.current;
            const containerRect = container.getBoundingClientRect();
            const todayRect = todayMarker.getBoundingClientRect();
            const scrollLeft = todayRect.left - containerRect.left - (containerRect.width / 2) + (todayRect.width / 2);
            container.scrollLeft = scrollLeft;
        }
    }, [dateRange]);

    const startDate = dateRange?.from || new Date();
    const endDate = dateRange?.to || new Date();

    const months = eachMonthOfInterval({ start: startDate, end: endDate });
    const days = eachDayOfInterval({ start: startDate, end: endDate });
    
    const ganttItems = projects.reduce((acc, project) => {
        acc.push({ type: 'project', data: project });
        if (expandedProjects.has(project.id)) {
            const projectTasks = tasks.filter(t => t.projectId === project.id);
            projectTasks.forEach(task => acc.push({ type: 'task', data: task }));
        }
        return acc;
    }, [] as ({ type: 'project', data: Project } | { type: 'task', data: Task })[]);

    return (
        <div className="w-full">
            <div className="flex justify-between items-center mb-4">
                 <div className="flex gap-2">
                    <Button variant="outline">All Projects</Button>
                </div>
                 <div className="flex gap-2 items-center">
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                id="date"
                                variant={"outline"}
                                className={cn(
                                "w-[300px] justify-start text-left font-normal",
                                !dateRange && "text-muted-foreground"
                                )}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {dateRange?.from ? (
                                dateRange.to ? (
                                    <>
                                    {format(dateRange.from, "LLL dd, y")} -{" "}
                                    {format(dateRange.to, "LLL dd, y")}
                                    </>
                                ) : (
                                    format(dateRange.from, "LLL dd, y")
                                )
                                ) : (
                                <span>Pick a date</span>
                                )}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="end">
                            <Calendar
                                initialFocus
                                mode="range"
                                defaultMonth={dateRange?.from}
                                selected={dateRange}
                                onSelect={setDateRange}
                                numberOfMonths={2}
                            />
                        </PopoverContent>
                    </Popover>
                    <Select value={view} onValueChange={(v) => setView(v as GanttView)}>
                        <SelectTrigger className="w-32"><SelectValue/></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="Days">Days</SelectItem>
                            <SelectItem value="Weeks">Weeks</SelectItem>
                            <SelectItem value="Months">Months</SelectItem>
                        </SelectContent>
                    </Select>
                     <Button variant="outline">Automation</Button>
                    <AddProjectDialog taskBlueprints={taskBlueprints} />
                     <Button variant="outline" size="icon"><Filter className="h-4 w-4"/></Button>
                </div>
            </div>

            <div className="border rounded-lg overflow-hidden">
                <div className="flex bg-card">
                    {/* Item List */}
                    <div className="w-80 border-r min-w-[20rem]">
                        <div className="h-16 flex items-center p-2 border-b font-semibold">
                            Project Name
                        </div>
                        <div className="divide-y divide-border">
                            {ganttItems.map((item, index) => {
                                const isProject = item.type === 'project';
                                const data = item.data;
                                return (
                                    <div 
                                        key={`${item.type}-${data.id}`} 
                                        className="h-12 flex items-center p-2"
                                        style={{ paddingLeft: isProject ? '0.5rem' : '2rem' }}
                                    >
                                        {isProject && (
                                            <Button variant="ghost" size="icon" className="h-6 w-6 mr-1" onClick={() => toggleProjectExpansion(data.id)}>
                                                {expandedProjects.has(data.id) ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                                            </Button>
                                        )}
                                        <div className="text-sm truncate font-medium">
                                             <Link href={isProject ? `/project-management/projects/${data.id}`: `/project-management/tasks/${data.id}`} className="hover:underline">
                                                {data.title}
                                            </Link>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>

                    {/* Gantt Timeline */}
                    <div ref={timelineContainerRef} className="flex-1 overflow-x-auto relative">
                        {/* Header */}
                        <div className="sticky top-0 z-10 bg-card">
                             <div className="flex" style={{ width: days.length * DAY_WIDTH }}>
                                {months.map(month => {
                                    const monthStart = startOfMonth(month);
                                    const monthEnd = endOfMonth(month);
                                    const daysInMonth = differenceInDays(monthEnd, monthStart) + 1;
                                    return (
                                        <div key={month.toString()} className="h-8 flex items-center justify-center border-b border-r" style={{ width: daysInMonth * DAY_WIDTH }}>
                                            <span className="font-semibold text-sm">{format(month, 'MMM yyyy')}</span>
                                        </div>
                                    );
                                })}
                            </div>
                             <div className="flex" style={{ width: days.length * DAY_WIDTH }}>
                                {days.map(day => (
                                    <div key={day.toString()} className="h-8 flex items-center justify-center border-b border-r text-xs" style={{ width: DAY_WIDTH, minWidth: DAY_WIDTH }}>
                                        {format(day, 'd')}
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Body */}
                        <div className="relative" style={{ width: days.length * DAY_WIDTH, height: ganttItems.length * 48 }}>
                             {days.map((day, index) => (
                                <div key={`grid-${index}`} className="absolute top-0 bottom-0 border-r" style={{ left: (index + 1) * DAY_WIDTH }}></div>
                             ))}
                             {ganttItems.map((_, index) => (
                                 <div key={`row-line-${index}`} className="absolute left-0 right-0 border-b" style={{ top: (index + 1) * 48 }}></div>
                             ))}
                             {isToday(new Date()) && days.some(d => isToday(d)) && days.map((day, index) => {
                                if (isToday(day)) {
                                    return (
                                        <div 
                                            key="today-marker"
                                            ref={todayRef}
                                            className="absolute top-0 bottom-0 w-px bg-red-500 z-10"
                                            style={{ left: index * DAY_WIDTH + (DAY_WIDTH / 2) }}
                                        >
                                            <div className="absolute -top-4 left-1/2 -translate-x-1/2 h-4 w-4 rounded-full bg-red-500" />
                                        </div>
                                    )
                                }
                                return null;
                            })}

                            {ganttItems.map((item, index) => {
                                const { data, type } = item;
                                if(!data.startDate || !data.endDate) return null;
                                
                                const itemStartDate = startOfDay(new Date(data.startDate));
                                const itemEndDate = startOfDay(new Date(data.endDate));
                                const offset = differenceInDays(itemStartDate, startDate);
                                const duration = differenceInDays(itemEndDate, itemStartDate) + 1;
                                const left = offset * DAY_WIDTH;
                                const width = duration * DAY_WIDTH;

                                return (
                                    <div key={`${type}-${data.id}`} className="absolute h-12 flex items-center" style={{ top: index * 48, left: left, width: width }}>
                                        <TooltipProvider>
                                             <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <div 
                                                        className={`absolute h-8 rounded-md flex items-center px-2 w-full ${type === 'project' ? 'bg-purple-600' : 'bg-blue-500'}`}
                                                    >
                                                        <span className="text-xs font-medium text-white truncate">
                                                            {type === 'task' ? `${data.title} (${(data as Task).assignee})` : data.title}
                                                        </span>
                                                    </div>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <p>{data.title}</p>
                                                    <p className="text-sm text-muted-foreground">{format(itemStartDate, 'MMM d')} - {format(itemEndDate, 'MMM d')}</p>
                                                </TooltipContent>
                                            </Tooltip>
                                        </TooltipProvider>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
                 <div className="p-2 border-t flex justify-between items-center text-sm">
                    <span>Total Count: {projects.length}</span>
                </div>
            </div>
        </div>
    );
}
