
'use client';

import * as React from 'react';
import { eachDayOfInterval, eachMonthOfInterval, format, differenceInDays, startOfMonth, endOfMonth, addMonths, isToday, startOfDay, eachWeekOfInterval } from 'date-fns';
import type { Project } from './projects-list';
import type { Task } from './tasks-list';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import type { DateRange } from 'react-day-picker';

const DAY_WIDTH = 40; // width of a single day column in pixels

export type GanttView = 'Months' | 'Weeks' | 'Days';

interface GanttChartProps {
    projects: Project[];
    tasks: Task[];
    view: GanttView;
    dateRange: DateRange | undefined;
}

export function ProjectsGanttChart({ projects, tasks, view, dateRange }: GanttChartProps) {
    const [expandedProjects, setExpandedProjects] = React.useState<Set<string>>(new Set(projects.map(p => p.id)));
    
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
    const weeks = eachWeekOfInterval({ start: startDate, end: endDate }, { weekStartsOn: 1 });
    const days = eachDayOfInterval({ start: startDate, end: endDate });
    
    const ganttItems = projects.reduce((acc, project) => {
        acc.push({ type: 'project', data: project });
        if (expandedProjects.has(project.id)) {
            const projectTasks = tasks.filter(t => t.projectId === project.id);
            projectTasks.forEach(task => acc.push({ type: 'task', data: task }));
        }
        return acc;
    }, [] as ({ type: 'project', data: Project } | { type: 'task', data: Task })[]);

    const getHeader = () => {
        switch(view) {
            case 'Months':
                return (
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
                );
            case 'Weeks':
                 return (
                    <div className="sticky top-0 z-10 bg-card">
                        <div className="flex" style={{ width: days.length * DAY_WIDTH }}>
                           {weeks.map((weekStart, index) => {
                                const daysInWeek = 7;
                                return (
                                    <div key={index} className="h-8 flex items-center justify-center border-b border-r" style={{ width: daysInWeek * DAY_WIDTH }}>
                                        <span className="font-semibold text-sm">Week of {format(weekStart, 'MMM d')}</span>
                                    </div>
                                )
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
                );
            case 'Days':
            default:
                 return (
                    <div className="sticky top-0 z-10 bg-card">
                         <div className="flex" style={{ width: days.length * DAY_WIDTH }}>
                            {days.map(day => (
                                <div key={day.toString()} className="h-8 flex items-center justify-center border-b border-r text-xs" style={{ width: DAY_WIDTH, minWidth: DAY_WIDTH }}>
                                    <span className="font-semibold text-sm">{format(day, 'EEE d')}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                );
        }
    }

    return (
        <div className="w-full">
            <div className="border rounded-lg overflow-hidden">
                <div className="flex bg-card">
                    {/* Item List */}
                    <div className="w-80 border-r min-w-[20rem]">
                        <div className="h-16 flex items-center p-2 border-b font-semibold sticky top-0 bg-card z-20">
                            Project Name
                        </div>
                        <div className="divide-y divide-border">
                            {ganttItems.map((item) => {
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
                        {getHeader()}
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
