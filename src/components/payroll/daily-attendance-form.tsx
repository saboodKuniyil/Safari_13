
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
import { CalendarIcon, Plus, Trash2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import type { Employee, Project, Task, Attendance as AttendanceRecord } from '@/lib/db';
import { saveDailyAttendance } from '@/app/payroll/daily-entry/actions';
import { useToast } from '@/hooks/use-toast';
import { getAttendanceByDate } from '@/lib/db';
import type { Attendance, AttendanceEntry } from '@/lib/payroll';
import { Skeleton } from '../ui/skeleton';

const initialState = { message: '', errors: {} };

interface DailyAttendanceFormProps {
    labourers: Employee[];
    projects: Project[];
    tasks: Task[];
    initialAttendance: AttendanceRecord[];
}

export function DailyAttendanceForm({ labourers, projects, tasks, initialAttendance }: DailyAttendanceFormProps) {
    const [state, dispatch] = useActionState(saveDailyAttendance, initialState);
    const { toast } = useToast();
    
    const [date, setDate] = React.useState<Date>(new Date());
    const [attendance, setAttendance] = React.useState<Map<string, AttendanceEntry[]>>(new Map());
    const [isLoading, setIsLoading] = React.useState(false);

    const initializeAttendance = React.useCallback((records: AttendanceRecord[]) => {
        const newAttendanceMap = new Map<string, AttendanceEntry[]>();
        labourers.forEach(labourer => {
            const record = records.find(r => r.employeeId === labourer.id);
            newAttendanceMap.set(labourer.id, record ? record.entries : []);
        });
        setAttendance(newAttendanceMap);
    }, [labourers]);

    React.useEffect(() => {
        initializeAttendance(initialAttendance);
    }, [initialAttendance, initializeAttendance]);
    
     React.useEffect(() => {
        if (state.message) {
            if (state.errors) {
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

    const handleAddEntry = (employeeId: string) => {
        const currentEntries = attendance.get(employeeId) || [];
        const newEntry: AttendanceEntry = { projectId: '', taskId: '', hours: 0 };
        setAttendance(new Map(attendance.set(employeeId, [...currentEntries, newEntry])));
    };

    const handleRemoveEntry = (employeeId: string, index: number) => {
        const currentEntries = attendance.get(employeeId) || [];
        const updatedEntries = currentEntries.filter((_, i) => i !== index);
        setAttendance(new Map(attendance.set(employeeId, updatedEntries)));
    };

    const handleEntryChange = (employeeId: string, index: number, field: keyof AttendanceEntry, value: string | number) => {
        const currentEntries = attendance.get(employeeId) || [];
        const updatedEntries = [...currentEntries];
        const entry = { ...updatedEntries[index] };
        (entry as any)[field] = value;
        // Reset task if project changes
        if (field === 'projectId') {
            entry.taskId = '';
        }
        updatedEntries[index] = entry;
        setAttendance(new Map(attendance.set(employeeId, updatedEntries)));
    };
    
    const getTasksForProject = (projectId: string) => {
        return tasks.filter(task => task.projectId === projectId);
    };

    const prepareFormData = () => {
        const dateString = format(date, 'yyyy-MM-dd');
        const attendanceData: Attendance[] = [];
        attendance.forEach((entries, employeeId) => {
            if (entries.length > 0) {
                 attendanceData.push({
                    id: `ATT-${dateString}-${employeeId}`,
                    date: dateString,
                    employeeId,
                    entries,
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
                            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
                         </div>
                    ) : (
                        labourers.map(labourer => (
                        <Card key={labourer.id} className="p-4">
                            <h3 className="font-semibold">{labourer.name}</h3>
                            <div className="space-y-2 mt-2">
                                {attendance.get(labourer.id)?.map((entry, index) => (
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
                                            <Input type="number" step="0.5" placeholder="Hours" value={entry.hours} onChange={e => handleEntryChange(labourer.id, index, 'hours', e.target.value)} />
                                        </div>
                                        <Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveEntry(labourer.id, index)}>
                                            <Trash2 className="h-4 w-4 text-destructive" />
                                        </Button>
                                    </div>
                                ))}
                                <Button type="button" variant="outline" size="sm" onClick={() => handleAddEntry(labourer.id)}>
                                    <Plus className="h-4 w-4 mr-2"/> Add Work Entry
                                </Button>
                            </div>
                        </Card>
                        ))
                    )}
                </CardContent>
                <CardFooter className="justify-end">
                    <Button type="submit" disabled={isLoading}>Save Attendance</Button>
                </CardFooter>
            </Card>
        </form>
    );
}

    