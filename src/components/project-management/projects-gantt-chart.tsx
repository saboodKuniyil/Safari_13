
'use client';

import * as React from 'react';
import { eachDayOfInterval, eachMonthOfInterval, format, differenceInDays, startOfMonth, endOfMonth, addMonths, isToday, startOfDay } from 'date-fns';
import type { Project } from './projects-list';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AddProjectDialog } from './add-project-dialog';
import { getTaskBlueprints } from '@/lib/db';
import { Filter } from 'lucide-react';
import type { TaskBlueprint } from './task-blueprints-list';
import Link from 'next/link';
import { Checkbox } from '@/components/ui/checkbox';

const DAY_WIDTH = 30; // width of a single day column in pixels

type GanttView = 'Months' | 'Weeks' | 'Days';

export function ProjectsGanttChart({ projects }: { projects: Project[] }) {
    const [view, setView] = React.useState<GanttView>('Months');
    const [startDate, setStartDate] = React.useState(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1));
    const [endDate, setEndDate] = React.useState(new Date(new Date().getFullYear(), new Date().getMonth() + 4, 1));
    const [taskBlueprints, setTaskBlueprints] = React.useState<TaskBlueprint[]>([]);
    const [selectedProjectIds, setSelectedProjectIds] = React.useState<string[]>(() => projects.map(p => p.id));
    
    React.useEffect(() => {
        getTaskBlueprints().then(setTaskBlueprints);
    }, []);

    const timelineContainerRef = React.useRef<HTMLDivElement>(null);
    const todayRef = React.useRef<HTMLDivElement>(null);
    
    React.useEffect(() => {
        if(todayRef.current && timelineContainerRef.current) {
            const container = timelineContainerRef.current;
            const todayMarker = todayRef.current;
            const containerRect = container.getBoundingClientRect();
            const todayRect = todayMarker.getBoundingClientRect();

            // Center the today marker in the view
            const scrollLeft = todayRect.left - containerRect.left - (containerRect.width / 2) + (todayRect.width / 2);
            container.scrollLeft = scrollLeft;
        }
    }, [startDate, endDate, selectedProjectIds]);

    const months = eachMonthOfInterval({ start: startDate, end: endDate });
    const days = eachDayOfInterval({ start: startDate, end: endDate });
    
    const handlePrev = () => {
        setStartDate(addMonths(startDate, -1));
        setEndDate(addMonths(endDate, -1));
    };

    const handleNext = () => {
        setStartDate(addMonths(startDate, 1));
        setEndDate(addMonths(endDate, 1));
    };
    
    const handleSelectAll = (checked: boolean | 'indeterminate') => {
        if (checked === true) {
            setSelectedProjectIds(projects.map(p => p.id));
        } else {
            setSelectedProjectIds([]);
        }
    };

    const handleSelectProject = (projectId: string, checked: boolean) => {
        if (checked) {
            setSelectedProjectIds(prev => [...prev, projectId]);
        } else {
            setSelectedProjectIds(prev => prev.filter(id => id !== projectId));
        }
    };
    
    const visibleProjects = projects.filter(p => selectedProjectIds.includes(p.id));

    return (
        <div className="w-full">
            <div className="flex justify-between items-center mb-4">
                 <div className="flex gap-2">
                    <Button variant="outline">All Projects</Button>
                </div>
                 <div className="flex gap-2">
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
                    {/* Project List */}
                    <div className="w-64 border-r">
                        <div className="h-16 flex items-center p-2 border-b font-semibold">
                            <div className="w-8 flex items-center justify-center">
                                <Checkbox 
                                    checked={selectedProjectIds.length === projects.length ? true : (selectedProjectIds.length > 0 ? 'indeterminate' : false)}
                                    onCheckedChange={handleSelectAll}
                                />
                            </div>
                            <div className="w-16">ID</div>
                            <div>Project Name</div>
                        </div>
                        <div className="divide-y">
                            {projects.map(project => (
                                <div key={project.id} className="h-12 flex items-center p-2 hover:bg-muted/50">
                                    <div className="w-8 flex items-center justify-center">
                                         <Checkbox 
                                            checked={selectedProjectIds.includes(project.id)}
                                            onCheckedChange={(checked) => handleSelectProject(project.id, checked as boolean)}
                                        />
                                    </div>
                                    <div className="w-16 text-sm">{project.id}</div>
                                    <div className="text-sm truncate font-medium">
                                        <Link href={`/project-management/projects/${project.id}`} className="hover:underline">
                                            {project.title}
                                        </Link>
                                    </div>
                                </div>
                            ))}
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
                        <div className="relative" style={{ width: days.length * DAY_WIDTH, height: projects.length * 48 }}>
                             {/* Today Marker */}
                             {days.map((day, index) => {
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

                            {projects.map((project, index) => {
                                const projStartDate = startOfDay(new Date(project.startDate));
                                const projEndDate = startOfDay(new Date(project.endDate));
                                const offset = differenceInDays(projStartDate, startDate);
                                const duration = differenceInDays(projEndDate, projStartDate) + 1;
                                const left = offset * DAY_WIDTH;
                                const width = duration * DAY_WIDTH;

                                return (
                                    <div key={project.id} className="absolute h-12 flex items-center" style={{ top: index * 48, left: 0, width: '100%' }}>
                                         <Link 
                                            href={`/project-management/projects/${project.id}`} 
                                            className="absolute h-8 bg-primary/80 rounded-md flex items-center px-2 hover:bg-primary"
                                            style={{ 
                                                left, 
                                                width,
                                                display: selectedProjectIds.includes(project.id) ? 'flex' : 'none'
                                            }}
                                            title={`${project.title}: ${format(projStartDate, 'MMM d')} - ${format(projEndDate, 'MMM d')}`}
                                        >
                                            <span className="text-xs font-medium text-primary-foreground truncate">{project.title}</span>
                                        </Link>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
                 <div className="p-2 border-t flex justify-between items-center text-sm">
                    <span>Total Count: {projects.length}</span>
                    <div>
                         <Button variant="ghost" size="sm" onClick={handlePrev}>&lt;</Button>
                         <Button variant="ghost" size="sm" onClick={handleNext}>&gt;</Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
