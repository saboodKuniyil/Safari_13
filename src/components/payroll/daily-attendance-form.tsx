
'use client';

import * as React from 'react';
import { useActionState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon, Plus, Trash2, Save, Edit, X, LogOut } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import type { Employee, Project, Task, WorkHoursSettings } from '@/lib/db';
import { saveEmployeeAttendance } from '@/app/payroll/daily-entry/actions';
import { useToast } from '@/hooks/use-toast';
import { getAttendanceByDate } from '@/lib/db';
import type { Attendance, AttendanceEntry } from '@/lib/payroll';
import { Skeleton } from '../ui/skeleton';
import { Separator } from '../ui/separator';
import isEqual from 'lodash.isequal';

const initialState = { message: '', errors: {} };

interface DailyAttendanceFormProps {
    labourers: Employee[];
    projects: Project[];
    tasks: Task[];
    initialAttendance: Attendance[];
    workSchedules: WorkHoursSettings[];
}

type DailyLog = {
    startTime: string;
    endTime: string;
    breakHours: number;
    totalHours: number;
    overtimeHours: number;
    entries: AttendanceEntry[];
    onLeave: boolean;
}

const getInitialLogState = (initialAttendance?: Attendance, labourer?: Employee, workSchedules?: WorkHoursSettings[]): DailyLog => {
    if (initialAttendance) {
        return {
            startTime: initialAttendance.startTime,
            endTime: initialAttendance.endTime,
            breakHours: initialAttendance.breakHours,
            totalHours: initialAttendance.totalHours,
            overtimeHours: initialAttendance.overtimeHours,
            entries: initialAttendance.entries,
            onLeave: initialAttendance.onLeave,
        };
    }

    const schedule = workSchedules?.find(ws => ws.id === labourer?.workScheduleId);
    return {
        startTime: schedule?.startTime ?? '08:00',
        endTime: schedule?.endTime ?? '17:00',
        breakHours: schedule?.lunchHours ?? 1,
        totalHours: schedule?.dailyWorkingHours ?? 8,
        overtimeHours: 0,
        entries: [],
        onLeave: false,
    };
};

function EmployeeAttendanceCard({
    labourer,
    projects,
    tasks,
    date,
    initialAttendanceForDate,
    workSchedules,
}: {
    labourer: Employee;
    projects: Project[];
    tasks: Task[];
    date: Date;
    initialAttendanceForDate?: Attendance;
    workSchedules: WorkHoursSettings[];
}) {
    const [actionState, dispatch] = useActionState(saveEmployeeAttendance, initialState);
    const { toast } = useToast();
    
    const [initialAttendance, setInitialAttendance] = React.useState(initialAttendanceForDate);
    const [log, setLog] = React.useState<DailyLog>(() => getInitialLogState(initialAttendanceForDate, labourer, workSchedules));
    const [isEditing, setIsEditing] = React.useState(!initialAttendanceForDate);
    const [originalLogOnEdit, setOriginalLogOnEdit] = React.useState<DailyLog | null>(null);
    
    const isDirty = React.useMemo(() => {
        if (!isEditing || !originalLogOnEdit) return false;
        return !isEqual(log, originalLogOnEdit);
    }, [log, originalLogOnEdit, isEditing]);
    
    const distributedHours = log.entries.reduce((sum, e) => sum + (Number(e.hours) || 0), 0);
    const difference = log.totalHours - distributedHours;
    const isBalanced = Math.abs(difference) < 0.01;
    const isSaved = !!initialAttendance;
    const isFrozen = log.onLeave;

    React.useEffect(() => {
        setInitialAttendance(initialAttendanceForDate);
        const currentLogState = getInitialLogState(initialAttendanceForDate, labourer, workSchedules);
        setLog(currentLogState);
        setIsEditing(!initialAttendanceForDate);
    }, [initialAttendanceForDate, labourer, workSchedules]);


     React.useEffect(() => {
        if (actionState.message) {
            if (actionState.errors && Object.keys(actionState.errors).length > 0) {
                toast({ variant: 'destructive', title: 'Error', description: actionState.message });
            } else {
                toast({ title: 'Success', description: actionState.message });
                setIsEditing(false);
                // The log is now the "saved" state. Update initialAttendance to reflect this.
                const newSavedAttendance: Attendance = {
                    id: `ATT-${format(date, 'yyyy-MM-dd')}-${labourer.id}`,
                    date: format(date, 'yyyy-MM-dd'),
                    employeeId: labourer.id,
                    ...log
                };
                setInitialAttendance(newSavedAttendance);
            }
        }
    }, [actionState, date, labourer.id, log, toast]);


    const handleTimeChange = (field: 'startTime' | 'endTime' | 'breakHours', value: any) => {
        const newLog = { ...log, [field]: value };

        if (newLog.onLeave) {
            setLog(newLog);
            return;
        }

        try {
            const start = new Date(`1970-01-01T${newLog.startTime}:00`);
            const end = new Date(`1970-01-01T${newLog.endTime}:00`);
            if(isNaN(start.getTime()) || isNaN(end.getTime())) {
                setLog(newLog); // Update time input but don't calculate
                return;
            }

            let diffHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
            if (diffHours < 0) diffHours += 24; 
            
            const totalWorkHours = parseFloat(Math.max(0, diffHours - Number(newLog.breakHours)).toFixed(2));
            
            const currentSchedule = workSchedules.find(ws => ws.id === labourer.workScheduleId);
            const currentStandardHours = currentSchedule?.dailyWorkingHours ?? 8;
            const overtime = parseFloat(Math.max(0, totalWorkHours - currentStandardHours).toFixed(2));
            
            setLog({
                ...newLog,
                totalHours: totalWorkHours,
                overtimeHours: overtime
            });
        } catch(e) {
            setLog(newLog); // Invalid time format, just update the input
        }
    };

    const handleLogChange = (field: keyof DailyLog, value: any) => {
        setLog(prev => ({ ...prev, [field]: value }));
    };

    const handleEntryChange = (index: number, field: keyof AttendanceEntry, value: string | number) => {
        const updatedEntries = [...log.entries];
        const entry = { ...updatedEntries[index] };
        (entry as any)[field] = value;
        if (field === 'projectId') entry.taskId = '';
        updatedEntries[index] = entry;
        handleLogChange('entries', updatedEntries);
    };

     const handleAddEntry = () => {
        const newEntry: AttendanceEntry = { projectId: '', taskId: '', hours: 0 };
        handleLogChange('entries', [...log.entries, newEntry]);
    };

    const handleRemoveEntry = (index: number) => {
        const updatedEntries = log.entries.filter((_, i) => i !== index);
        handleLogChange('entries', updatedEntries);
    };

    const getTasksForProject = (projectId: string) => {
        return tasks.filter(task => task.projectId === projectId);
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        formData.set('attendanceData', JSON.stringify(log));
        dispatch(formData);
    };
    
    const handleEditClick = () => {
        setOriginalLogOnEdit(JSON.parse(JSON.stringify(log)));
        setIsEditing(true);
    };
    
    const handleUndoLeave = () => {
        const newLog = getInitialLogState(undefined, labourer, workSchedules);
        newLog.onLeave = false;
        setLog(newLog);
        setIsEditing(true);
        setOriginalLogOnEdit(JSON.parse(JSON.stringify(newLog)));
    };


    const handleCancelEdit = () => {
        if(originalLogOnEdit) {
            setLog(originalLogOnEdit); 
        }
        setIsEditing(false);
    };

    const handleMarkAsLeave = () => {
        const leaveLog: DailyLog = { ...getInitialLogState(undefined, labourer, workSchedules), onLeave: true };
        
        const formData = new FormData();
        formData.set('date', format(date, 'yyyy-MM-dd'));
        formData.set('employeeId', labourer.id);
        formData.set('attendanceData', JSON.stringify(leaveLog));
        
        // Directly update state before dispatching for immediate feedback
        setLog(leaveLog);
        
        dispatch(formData);
    };

    return (
        <form onSubmit={handleSubmit}>
            <input type="hidden" name="date" value={format(date, 'yyyy-MM-dd')} />
            <input type="hidden" name="employeeId" value={labourer.id} />
            <Card className={cn("p-4 transition-colors duration-300", 
                isSaved && !isEditing && !isFrozen && "bg-green-500/10 border-green-500/30",
                isFrozen && "bg-orange-500/10 border-orange-500/30"
            )}>
                <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-lg">{labourer.name}</h3>
                    <div className="flex gap-2">
                         {isEditing ? (
                            <>
                                <Button type="button" variant="outline" size="sm" onClick={handleMarkAsLeave}>
                                    <LogOut className="mr-2 h-4 w-4" /> Mark as Leave
                                </Button>
                                {isSaved && <Button type="button" variant="outline" size="sm" onClick={handleCancelEdit}>
                                    <X className="mr-2 h-4 w-4" />
                                    Cancel
                                </Button>}
                                <Button type="submit" disabled={!isBalanced || (log.totalHours === 0 && !log.onLeave) || !isDirty} size="sm">
                                    <Save className="mr-2 h-4 w-4" />
                                    {isSaved ? 'Update' : 'Save'}
                                </Button>
                            </>
                        ) : (
                            <Button type="button" variant="outline" size="sm" onClick={isFrozen ? handleUndoLeave : handleEditClick}>
                                <Edit className="mr-2 h-4 w-4" />
                                {isFrozen ? 'Undo Leave' : 'Edit'}
                            </Button>
                        )}
                    </div>
                </div>
                 {isFrozen && !isEditing ? (
                    <div className="text-center py-12">
                        <p className="text-lg font-semibold text-orange-600">ON LEAVE</p>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-5 gap-4 mt-2 border-b pb-4">
                            <div className="space-y-1">
                                <Label>Start Time</Label>
                                {isEditing ? <Input type="time" value={log.startTime} onChange={e => handleTimeChange('startTime', e.target.value)} /> : <p className="font-semibold text-sm pt-2">{log.startTime}</p>}
                            </div>
                            <div className="space-y-1">
                                <Label>End Time</Label>
                                {isEditing ? <Input type="time" value={log.endTime} onChange={e => handleTimeChange('endTime', e.target.value)} /> : <p className="font-semibold text-sm pt-2">{log.endTime}</p>}
                            </div>
                            <div className="space-y-1">
                                <Label>Break (hrs)</Label>
                                {isEditing ? <Input type="number" step="0.5" value={log.breakHours} onChange={e => handleTimeChange('breakHours', e.target.value)} /> : <p className="font-semibold text-sm pt-2">{log.breakHours}</p>}
                            </div>
                            <div className="space-y-1">
                                <Label>Overtime</Label>
                                <div className="flex items-center justify-center h-10 rounded-md border bg-muted font-bold text-base">{(log.overtimeHours || 0).toFixed(2)}</div>
                            </div>
                            <div className="space-y-1">
                                <Label>Total Hours</Label>
                                <div className="flex items-center justify-center h-10 rounded-md border bg-muted font-bold text-lg">{(log.totalHours || 0).toFixed(2)}</div>
                            </div>
                        </div>
                        
                        <div className="space-y-2 mt-4">
                            <h4 className="font-medium text-sm">Distribute Hours</h4>
                            {log.entries.map((entry, index) => (
                                <div key={index} className="grid grid-cols-[1fr_1fr_100px_40px] items-end gap-2">
                                    {isEditing ? (
                                        <>
                                            <div className="space-y-1">
                                                {index === 0 && <Label className="text-xs">Project</Label>}
                                                <Select value={entry.projectId} onValueChange={value => handleEntryChange(index, 'projectId', value)}>
                                                    <SelectTrigger><SelectValue placeholder="Select Project" /></SelectTrigger>
                                                    <SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>)}</SelectContent>
                                                </Select>
                                            </div>
                                            <div className="space-y-1">
                                                {index === 0 && <Label className="text-xs">Job/Task</Label>}
                                                <Select value={entry.taskId} onValueChange={value => handleEntryChange(index, 'taskId', value)} disabled={!entry.projectId}>
                                                    <SelectTrigger><SelectValue placeholder="Select Task" /></SelectTrigger>
                                                    <SelectContent>{getTasksForProject(entry.projectId).map(t => <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>)}</SelectContent>
                                                </Select>
                                            </div>
                                            <div className="space-y-1">
                                                {index === 0 && <Label className="text-xs">Hours</Label>}
                                                <Input type="number" step="0.5" placeholder="Hours" value={entry.hours || ''} onChange={e => handleEntryChange(index, 'hours', Number(e.target.value))} />
                                            </div>
                                            <Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveEntry(index)}>
                                                <Trash2 className="h-4 w-4 text-destructive" />
                                            </Button>
                                        </>
                                    ) : (
                                        <>
                                            <div className="space-y-1">
                                                <p className="text-sm font-semibold">{projects.find(p => p.id === entry.projectId)?.title}</p>
                                                <p className="text-xs text-muted-foreground">{tasks.find(t => t.id === entry.taskId)?.title}</p>
                                            </div>
                                            <div/>
                                            <div className="text-right">
                                                <p className="text-sm font-semibold">{entry.hours} hrs</p>
                                            </div>
                                            <div/>
                                        </>
                                    )}
                                </div>
                            ))}
                            {isEditing && (
                                <Button type="button" variant="outline" size="sm" onClick={() => handleAddEntry()}>
                                    <Plus className="h-4 w-4 mr-2"/> Add Distribution
                                </Button>
                            )}
                        </div>
                        <Separator className="my-4" />
                        <div className="flex justify-end text-sm">
                            <div className="grid grid-cols-2 gap-x-4 gap-y-1 w-80">
                                <div className="font-medium">Total Regular Hours</div>
                                <div className="font-medium text-right">{((log.totalHours || 0) - (log.overtimeHours || 0)).toFixed(2)} hrs</div>

                                <div className="font-medium">Total Overtime Hours</div>
                                <div className="font-medium text-right">{(log.overtimeHours || 0).toFixed(2)} hrs</div>
                                
                                <div className="font-medium">Total Distributed</div>
                                <div className="font-medium text-right">{distributedHours.toFixed(2)} hrs</div>
                                
                                <div className={cn("font-bold", !isBalanced && "text-destructive")}>Difference</div>
                                <div className={cn("font-bold text-right", !isBalanced && "text-destructive")}>{difference.toFixed(2)} hrs</div>
                            </div>
                        </div>
                    </>
                )}
            </Card>
        </form>
    );
}


export function DailyAttendanceForm({ labourers, projects, tasks, initialAttendance, workSchedules }: DailyAttendanceFormProps) {
    const [date, setDate] = React.useState<Date>(new Date());
    const [attendanceData, setAttendanceData] = React.useState(initialAttendance);
    const [isLoading, setIsLoading] = React.useState(false);
    
    const handleDateChange = async (newDate: Date | undefined) => {
        if (newDate) {
            setIsLoading(true);
            setDate(newDate);
            const dateString = format(newDate, 'yyyy-MM-dd');
            const newAttendanceRecords = await getAttendanceByDate(dateString);
            setAttendanceData(newAttendanceRecords);
            setIsLoading(false);
        }
    };
    
    return (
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
                        const record = attendanceData.find(r => r.employeeId === labourer.id);
                        return (
                           <EmployeeAttendanceCard 
                                key={`${labourer.id}-${date.toISOString()}`} // Force re-render on date change
                                labourer={labourer}
                                projects={projects}
                                tasks={tasks}
                                date={date}
                                initialAttendanceForDate={record}
                                workSchedules={workSchedules}
                           />
                        )
                    })
                )}
            </CardContent>
        </Card>
    );
}
