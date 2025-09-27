
'use client';

import * as React from 'react';
import { eachDayOfInterval, eachMonthOfInterval, format, differenceInDays, startOfMonth, endOfMonth, isToday, startOfDay, eachWeekOfInterval, isPast, differenceInCalendarDays } from 'date-fns';
import type { Project } from './projects-list';
import type { Task } from './tasks-list';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import type { DateRange } from 'react-day-picker';
import { cn } from '@/lib/utils';
import { EditableDateCell } from './editable-date-cell';
import { EditableTaskDateCell } from './editable-task-date-cell';
import { Card } from '../ui/card';

const DAY_WIDTH = 20; // width of a single day column in pixels
const ROW_HEIGHT = 40; // height of a single row in pixels

export type GanttView = 'Months' | 'Weeks' | 'Days';

interface GanttChartProps {
    projects: Project[];
    tasks: Task[];
    view: GanttView;
    dateRange: DateRange | undefined;
    onDateChange: () => void;
    showStartDate: boolean;
    showEndDate: boolean;
}

export function ProjectsGanttChart({ projects, tasks, view, dateRange, onDateChange, showStartDate, showEndDate }: GanttChartProps) {
    const [expandedProjects, setExpandedProjects] = React.useState<Set<string>>(new Set(projects.map(p => p.id)));
    const leftPaneRef = React.useRef<HTMLDivElement>(null);
    const rightPaneRef = React.useRef<HTMLDivElement>(null);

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
    }, [dateRange, view]);

    const syncScroll = (source: EventTarget, target: HTMLDivElement | null) => {
        if (target) {
            target.scrollTop = (source as HTMLDivElement).scrollTop;
        }
    };
    
    React.useEffect(() => {
        const leftEl = leftPaneRef.current;
        const rightEl = rightPaneRef.current;

        const handleLeftScroll = (e: Event) => syncScroll(e.currentTarget!, rightEl);
        const handleRightScroll = (e: Event) => syncScroll(e.currentTarget!, leftEl);

        leftEl?.addEventListener('scroll', handleLeftScroll);
        rightEl?.addEventListener('scroll', handleRightScroll);

        return () => {
            leftEl?.removeEventListener('scroll', handleLeftScroll);
            rightEl?.removeEventListener('scroll', handleRightScroll);
        };
    }, []);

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
                                    <div key={month.toString()} className="h-7 flex items-center justify-center border-b border-r" style={{ width: daysInMonth * DAY_WIDTH }}>
                                        <span className="font-semibold text-sm">{format(month, 'MMM yyyy')}</span>
                                    </div>
                                );
                            })}
                        </div>
                         <div className="flex" style={{ width: days.length * DAY_WIDTH }}>
                            {days.map(day => (
                                <div key={day.toString()} className="h-7 flex items-center justify-center border-b border-r text-xs" style={{ width: DAY_WIDTH, minWidth: DAY_WIDTH }}>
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
                                    <div key={index} className="h-7 flex items-center justify-center border-b border-r" style={{ width: daysInWeek * DAY_WIDTH }}>
                                        <span className="font-semibold text-sm">Week of {format(weekStart, 'MMM d')}</span>
                                    </div>
                                )
                           })}
                        </div>
                        <div className="flex" style={{ width: days.length * DAY_WIDTH }}>
                            {days.map(day => (
                                <div key={day.toString()} className="h-7 flex items-center justify-center border-b border-r text-xs" style={{ width: DAY_WIDTH, minWidth: DAY_WIDTH }}>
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
                                <div key={day.toString()} className="h-7 flex items-center justify-center border-b border-r text-xs" style={{ width: DAY_WIDTH, minWidth: DAY_WIDTH }}>
                                    <span className="font-semibold text-sm">{format(day, 'EEE d')}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                );
        }
    }
    
    let gridTemplateColumns = '1fr';
    if (showStartDate) gridTemplateColumns += ' 120px';
    if (showEndDate) gridTemplateColumns += ' 120px';

    return (
        <div className="w-full grid" style={{gridTemplateColumns: 'auto 1fr'}}>
                {/* Item List Card */}
                <Card className={cn("rounded-r-none border-r-0 transition-all max-w-[200px]", 
                    showStartDate && showEndDate && "w-[450px] min-w-[450px]",
                    !showStartDate && !showEndDate && "w-[250px] min-w-[250px]",
                    ((showStartDate && !showEndDate) || (!showStartDate && showEndDate)) && "w-[350px] min-w-[350px]"
                )}>
                     <div className="h-14 flex items-center p-2 border-b font-semibold sticky top-0 bg-card z-20" style={{ display: 'grid', gridTemplateColumns }}>
                        <span className="truncate">Task Name</span>
                        {showStartDate && <span>Start Date</span>}
                        {showEndDate && <span>End Date</span>}
                    </div>
                    <div ref={leftPaneRef} className="overflow-y-auto" style={{ height: `${ganttItems.length * ROW_HEIGHT}px`, maxHeight: '70vh' }}>
                        <div className="divide-y divide-border">
                            {ganttItems.map((item, index) => {
                                const isProject = item.type === 'project';
                                const data = item.data;
                                const isTaskOverdue = !isProject && data.endDate && isPast(new Date(data.endDate)) && (data.completionPercentage ?? 0) < 100;

                                return (
                                    <div 
                                        key={`${item.type}-${data.id}`} 
                                        className={cn(
                                            "flex items-center",
                                            isProject ? 'bg-sky-500 text-white' : (index % 2 !== 0 && 'bg-blue-500/5'),
                                        )}
                                        style={{ height: ROW_HEIGHT, display: 'grid', gridTemplateColumns }}
                                    >
                                        {isProject ? (
                                            <>
                                                <div className="flex items-center gap-1 col-span-1 overflow-hidden" style={{paddingLeft: '0.5rem'}}>
                                                    <Button variant="ghost" size="icon" className="h-6 w-6 mr-1 hover:bg-sky-600" onClick={() => toggleProjectExpansion(data.id)}>
                                                        {expandedProjects.has(data.id) ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                                                    </Button>
                                                    <div className="truncate font-medium text-sm">
                                                        <Link href={`/project-management/projects/${data.id}`} className="hover:underline text-white">
                                                            {data.title}
                                                        </Link>
                                                    </div>
                                                </div>
                                                {showStartDate && <div className="col-span-1">
                                                    <EditableDateCell project={data} field="startDate" onDateChange={onDateChange} />
                                                </div>}
                                                 {showEndDate && <div className="col-span-1">
                                                     <EditableDateCell project={data} field="endDate" onDateChange={onDateChange} />
                                                </div>}
                                            </>
                                        ) : (
                                            <>
                                                <div className={cn("truncate text-xs col-span-1 overflow-hidden", isTaskOverdue && "text-red-500 font-semibold")} style={{paddingLeft: '2rem'}}>
                                                    <Link href={`/project-management/tasks/${data.id}`} className="hover:underline">
                                                        {data.title}
                                                    </Link>
                                                </div>
                                                 {showStartDate && <div className="col-span-1">
                                                    <EditableTaskDateCell task={data} field="startDate" onDateChange={onDateChange} />
                                                </div>}
                                                 {showEndDate && <div className="col-span-1">
                                                     <EditableTaskDateCell task={data} field="endDate" onDateChange={onDateChange} />
                                                </div>}
                                            </>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                </Card>

                {/* Gantt Timeline Card */}
                <div className="flex-1 overflow-x-auto">
                    <Card className="rounded-l-none h-full">
                        <div ref={timelineContainerRef} className="h-full">
                            {getHeader()}
                            <div ref={rightPaneRef} className="relative overflow-y-scroll" style={{ width: days.length * DAY_WIDTH, height: `${ganttItems.length * ROW_HEIGHT}px`, maxHeight: '70vh' }}>
                                {/* Grid lines */}
                                {days.map((day, index) => (
                                    <div key={`grid-${index}`} className="absolute top-0 bottom-0 border-r" style={{ left: (index + 1) * DAY_WIDTH }}></div>
                                ))}
                                {ganttItems.map((item, index) => (
                                    <div key={`row-line-${index}`} className={cn("absolute left-0 right-0 border-b", !item.data.startDate && "bg-transparent", item.type !== 'project' && index % 2 !== 0 && "bg-blue-500/5")} style={{ top: (index + 1) * ROW_HEIGHT }}></div>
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

                                {/* Bars */}
                                {ganttItems.map((item, index) => {
                                    const { data, type } = item;
                                    if(!data.startDate || !data.endDate) return null;
                                    
                                    const itemStartDate = startOfDay(new Date(data.startDate));
                                    const itemEndDate = startOfDay(new Date(data.endDate));
                                    const offset = differenceInDays(itemStartDate, startDate);
                                    const duration = differenceInDays(itemEndDate, itemStartDate) + 1;
                                    const left = offset * DAY_WIDTH;
                                    const width = duration * DAY_WIDTH;

                                    let progress = 0;
                                    let isBehindSchedule = false;

                                    if (type === 'project') {
                                        const projectTasks = tasks.filter(t => t.projectId === data.id);
                                        const totalCompletion = projectTasks.reduce((sum, task) => sum + (task.completionPercentage ?? 0), 0);
                                        progress = projectTasks.length > 0 ? totalCompletion / projectTasks.length : 0;
                                    } else {
                                        progress = data.completionPercentage ?? 0;
                                        const today = startOfDay(new Date());
                                        if (today > itemStartDate && today <= itemEndDate) {
                                            const totalDuration = differenceInCalendarDays(itemEndDate, itemStartDate);
                                            const elapsedDuration = differenceInCalendarDays(today, itemStartDate);
                                            const expectedProgress = totalDuration > 0 ? (elapsedDuration / totalDuration) * 100 : 0;
                                            if (progress < expectedProgress) {
                                                isBehindSchedule = true;
                                            }
                                        } else if (today > itemEndDate && progress < 100) {
                                            isBehindSchedule = true;
                                        }
                                    }

                                    return (
                                        <div key={`${type}-${data.id}`} className="absolute flex items-center" style={{ top: index * ROW_HEIGHT, left: left, width: width, height: ROW_HEIGHT }}>
                                            <TooltipProvider>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <div className={cn("absolute h-6 rounded-md flex items-center px-2 w-full", type === 'project' ? 'bg-sky-300' : 'bg-blue-300')}>
                                                            <div className={cn("absolute left-0 top-0 h-full rounded-md", type === 'project' ? 'bg-sky-500' : 'bg-blue-500')} style={{ width: `${progress}%` }} />
                                                            <span className={cn("relative text-white truncate z-10", type === 'project' ? 'font-medium text-sm' : 'text-xs', isBehindSchedule && 'text-red-600 font-bold')}>
                                                                {data.title} ({progress.toFixed(0)}%)
                                                            </span>
                                                        </div>
                                                    </TooltipTrigger>
                                                    <TooltipContent>
                                                        <p>{data.title}</p>
                                                        <p className="text-sm text-muted-foreground">{format(itemStartDate, 'MMM d')} - {format(itemEndDate, 'MMM d')}</p>
                                                        <p className="text-sm font-semibold">Progress: {progress.toFixed(0)}%</p>
                                                    </TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </Card>
                </div>
        </div>
    );
}
