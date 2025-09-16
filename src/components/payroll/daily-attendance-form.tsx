
'use client';

import * as React from 'react';
import { useActionState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon, Plus, Trash2, Clock, Minus, Divide } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import type { Employee, Project, Task } from '@/lib/db';
import { saveDailyAttendance } from '@/app/payroll/daily-entry/actions';
import { useToast } from '@/hooks/use-toast';
import { getAttendanceByDate } from '@/lib/db';
import type { Attendance, AttendanceEntry } from '@/lib/payroll';
import { Skeleton } from '../ui/skeleton';
import { Separator } from '../ui/separator';

const initialState = { message: '', errors: {} };

interface DailyAttendanceFormProps {
    labourers: Employee[];
    projects: Project[];
    tasks: Task[];
    initialAttendance: Attendance[];
}

type DailyLog = {
    startTime: string;
    endTime: string;
    breakHours: number;
    totalHours: number;
    entries: AttendanceEntry[];
}

export function DailyAttendanceForm({ labourers, projects, tasks, initialAttendance }: DailyAttendanceFormProps) {
    const [state, dispatch] = useActionState(saveDailyAttendance, initialState);
    const { toast } = useToast();
    
    const [date, setDate] = React.useState<Date>(new Date());
    const [attendanceLogs, setAttendanceLogs] = React.useState<Map<string, DailyLog>>(new Map());
    const [isLoading, setIsLoading] = React.useState(false);

    const initializeAttendance = React.useCallback((records: Attendance[]) => {
        const newAttendanceMap = new Map<string, DailyLog>();
        labourers.forEach(labourer => {
            const record = records.find(r => r.employeeId === labourer.id);
            newAttendanceMap.set(labourer.id, {
                startTime: record?.startTime ?? '08:00',
                endTime: record?.endTime ?? '17:00',
                breakHours: record?.breakHours ?? 1,
                totalHours: record?.totalHours ?? 8,
                entries: record ? record.entries : []
            });
        });
        setAttendanceLogs(newAttendanceMap);
    }, [labourers]);

    React.useEffect(() => {
        initializeAttendance(initialAttendance);
    }, [initialAttendance, initializeAttendance]);
    
     React.useEffect(() => {
        if (state.message) {
            if (state.errors && Object.keys(state.errors).length > 0) {
                toast({ variant: 'destructive', title: 'Error', description: state.message });
            } else {
                toast({ title: 'Success', description: state.message });
            }
        }
    }, [state, toast]);
    
    const handleDateChange = async (newDate: Date | undefined) => {
        if (newDate) {
            setIsLoading(true);
            setDate(newDate);
            const dateString = format(newDate, 'yyyy-MM-dd');
            const newAttendanceRecords = await getAttendanceByDate(dateString);
            initializeAttendance(newAttendanceRecords);
            setIsLoading(false);
        }
    };
    
    const updateLog = (employeeId: string, newLog: Partial<DailyLog>) => {
        setAttendanceLogs(prev => {
            const newMap = new Map(prev);
            const currentLog = newMap.get(employeeId) || { startTime: '08:00', endTime: '17:00', breakHours: 1, totalHours: 8, entries: [] };
            newMap.set(employeeId, { ...currentLog, ...newLog });
            return newMap;
        });
    };

    React.useEffect(() => {
        const newLogs = new Map(attendanceLogs);
        let hasChanged = false;

        newLogs.forEach((log, employeeId) => {
            try {
                const start = new Date(`1970-01-01T${log.startTime}:00`);
                const end = new Date(`1970-01-01T${log.endTime}:00`);
                if(isNaN(start.getTime()) || isNaN(end.getTime())) return;

                let diffHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
                if (diffHours < 0) diffHours += 24; // Handles overnight shifts
                
                const workHours = parseFloat(Math.max(0, diffHours - log.breakHours).toFixed(2));
                
                if (log.totalHours !== workHours) {
                    const currentLog = newLogs.get(employeeId);
                    if(currentLog){
                        newLogs.set(employeeId, { ...currentLog, totalHours: workHours });
                        hasChanged = true;
                    }
                }
            } catch(e) {
                 // Invalid time format, do nothing
            }
        });

        if (hasChanged) {
            setAttendanceLogs(newLogs);
        }
    }, [attendanceLogs]);


    const handleEntryChange = (employeeId: string, index: number, field: keyof AttendanceEntry, value: string | number) => {
        const log = attendanceLogs.get(employeeId);
        if (!log) return;
        const updatedEntries = [...log.entries];
        const entry = { ...updatedEntries[index] };
        (entry as any)[field] = value;
        if (field === 'projectId') entry.taskId = '';
        updatedEntries[index] = entry;
        updateLog(employeeId, { entries: updatedEntries });
    };

    const handleAddEntry = (employeeId: string) => {
        const log = attendanceLogs.get(employeeId);
        if (!log) return;
        const newEntry: AttendanceEntry = { projectId: '', taskId: '', hours: 0 };
        updateLog(employeeId, { entries: [...log.entries, newEntry] });
    };

    const handleRemoveEntry = (employeeId: string, index: number) => {
        const log = attendanceLogs.get(employeeId);
        if (!log) return;
        const updatedEntries = log.entries.filter((_, i) => i !== index);
        updateLog(employeeId, { entries: updatedEntries });
    };

    const getTasksForProject = (projectId: string) => {
        return tasks.filter(task => task.projectId === projectId);
    };

    const prepareFormData = () => {
        const dateString = format(date, 'yyyy-MM-dd');
        const attendanceData: Attendance[] = [];
        attendanceLogs.forEach((log, employeeId) => {
            if (log.totalHours > 0 || log.entries.length > 0) {
                 attendanceData.push({
                    id: `ATT-${dateString}-${employeeId}`,
                    date: dateString,
                    employeeId,
                    ...log,
                });
            }
        });
        const formData = new FormData();
        formData.append('date', dateString);
        formData.append('attendanceData', JSON.stringify(attendanceData));
        return formData;
    }

    return (
        <form action={() => dispatch(prepareFormData())}>
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle>Daily Work Log</CardTitle>
                            <CardDescription>Log working hours for labourers against projects and jobs.</CardDescription>
                        </div>
                        <div className="w-48">
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                    variant={'outline'}
                                    className={cn('w-full justify-start text-left font-normal', !date && 'text-muted-foreground')}
                                    >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {date ? format(date, 'PPP') : <span>Pick a date</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={date} onSelect={handleDateChange} initialFocus /></PopoverContent>
                            </Popover>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    {isLoading ? (
                         <div className="space-y-4">
                            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-40 w-full" />)}
                         </div>
                    ) : (
                        labourers.map(labourer => {
                            const log = attendanceLogs.get(labourer.id);
                            if (!log) return null;

                            const distributedHours = log.entries.reduce((sum, e) => sum + (Number(e.hours) || 0), 0);
                            const difference = log.totalHours - distributedHours;
                            
                            return (
                                <Card key={labourer.id} className="p-4">
                                    <h3 className="font-semibold text-lg">{labourer.name}</h3>
                                    <div className="grid grid-cols-4 gap-4 mt-2 border-b pb-4">
                                        <div className="space-y-1"><Label>Start Time</Label><Input type="time" value={log.startTime} onChange={e => updateLog(labourer.id, { startTime: e.target.value })} /></div>
                                        <div className="space-y-1"><Label>End Time</Label><Input type="time" value={log.endTime} onChange={e => updateLog(labourer.id, { endTime: e.target.value })} /></div>
                                        <div className="space-y-1"><Label>Break (hrs)</Label><Input type="number" step="0.5" value={log.breakHours} onChange={e => updateLog(labourer.id, { breakHours: Number(e.target.value) })} /></div>
                                        <div className="space-y-1"><Label>Total Hours</Label><div className="flex items-center justify-center h-10 rounded-md border bg-muted font-bold text-lg">{log.totalHours.toFixed(2)}</div></div>
                                    </div>
                                    
                                    <div className="space-y-2 mt-4">
                                        <h4 className="font-medium text-sm">Distribute Hours</h4>
                                        {log.entries.map((entry, index) => (
                                            <div key={index} className="grid grid-cols-[1fr_1fr_100px_40px] items-end gap-2">
                                                <div className="space-y-1">
                                                    {index === 0 && <Label className="text-xs">Project</Label>}
                                                    <Select value={entry.projectId} onValueChange={value => handleEntryChange(labourer.id, index, 'projectId', value)}>
                                                        <SelectTrigger><SelectValue placeholder="Select Project" /></SelectTrigger>
                                                        <SelectContent>
                                                            {projects.map(p => <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>)}
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                                <div className="space-y-1">
                                                    {index === 0 && <Label className="text-xs">Job/Task</Label>}
                                                    <Select value={entry.taskId} onValueChange={value => handleEntryChange(labourer.id, index, 'taskId', value)} disabled={!entry.projectId}>
                                                        <SelectTrigger><SelectValue placeholder="Select Task" /></SelectTrigger>
                                                        <SelectContent>
                                                            {getTasksForProject(entry.projectId).map(t => <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>)}
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                                <div className="space-y-1">
                                                    {index === 0 && <Label className="text-xs">Hours</Label>}
                                                    <Input type="number" step="0.5" placeholder="Hours" value={entry.hours || ''} onChange={e => handleEntryChange(labourer.id, index, 'hours', e.target.value)} />
                                                </div>
                                                <Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveEntry(labourer.id, index)}>
                                                    <Trash2 className="h-4 w-4 text-destructive" />
                                                </Button>
                                            </div>
                                        ))}
                                        <Button type="button" variant="outline" size="sm" onClick={() => handleAddEntry(labourer.id)}>
                                            <Plus className="h-4 w-4 mr-2"/> Add Distribution
                                        </Button>
                                    </div>
                                    <Separator className="my-4" />
                                    <div className="flex justify-end text-sm">
                                        <div className="grid grid-cols-3 gap-x-4 gap-y-1 w-80">
                                            <div className="font-medium">Total Calculated</div>
                                            <div className="font-medium text-right col-span-2">{log.totalHours.toFixed(2)} hrs</div>
                                            
                                            <div className="font-medium">Total Distributed</div>
                                            <div className="font-medium text-right col-span-2">{distributedHours.toFixed(2)} hrs</div>
                                            
                                            <div className={cn("font-bold", difference !== 0 && "text-destructive")}>Difference</div>
                                            <div className={cn("font-bold text-right col-span-2", difference !== 0 && "text-destructive")}>{difference.toFixed(2)} hrs</div>
                                        </div>
                                    </div>
                                </Card>
                            )
                        })
                    )}
                </CardContent>
                <CardFooter className="justify-end">
                    <Button type="submit" disabled={isLoading}>Save Attendance</Button>
                </CardFooter>
            </Card>
        </form>
    );
}

    
