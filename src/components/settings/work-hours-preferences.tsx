
'use client';

import * as React from 'react';
import { useActionState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import type { AppSettings, WorkHoursSettings } from '@/lib/db';
import { 
    createWorkHoursPreference, 
    updateWorkHoursPreference, 
    deleteWorkHoursPreferenceAction,
    setDefaultWorkHoursPreference,
    getNextWorkHoursPreferenceId
} from '@/app/settings/preferences/work-hours/actions';
import { Calendar } from '../ui/calendar';
import { format, parseISO } from 'date-fns';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { PlusCircle, Edit, Trash2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';

const formInitialState = { message: '', errors: {} };
const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

interface PreferenceFormDialogProps {
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
    preferenceToEdit?: WorkHoursSettings | null;
}

function PreferenceFormDialog({ isOpen, setIsOpen, preferenceToEdit }: PreferenceFormDialogProps) {
    const action = preferenceToEdit ? updateWorkHoursPreference : createWorkHoursPreference;
    const [state, dispatch] = useActionState(action, formInitialState);
    const { toast } = useToast();
    const formRef = React.useRef<HTMLFormElement>(null);
    const [nextId, setNextId] = React.useState('');

    const [startTime, setStartTime] = React.useState(preferenceToEdit?.startTime ?? '09:00');
    const [endTime, setEndTime] = React.useState(preferenceToEdit?.endTime ?? '18:00');
    const [lunchHours, setLunchHours] = React.useState(preferenceToEdit?.lunchHours ?? 1);
    const [dailyHours, setDailyHours] = React.useState(preferenceToEdit?.dailyWorkingHours ?? 8);
    const [holidays, setHolidays] = React.useState<string[]>(preferenceToEdit?.weeklyHolidays ?? ['sunday']);
    const [monthlyLeaves, setMonthlyLeaves] = React.useState<Date[]>(
        preferenceToEdit?.monthlyLeaveDates?.map(d => parseISO(d)) ?? []
    );

    React.useEffect(() => {
        if (state.message) {
            if (state.errors && Object.keys(state.errors).length > 0) {
                toast({ variant: 'destructive', title: 'Error', description: state.message });
            } else {
                toast({ title: 'Success', description: state.message });
                setIsOpen(false);
            }
        }
    }, [state, toast, setIsOpen]);

    React.useEffect(() => {
        if (isOpen && !preferenceToEdit) {
            getNextWorkHoursPreferenceId().then(setNextId);
            // Reset form for new entry
            setStartTime('09:00');
            setEndTime('18:00');
            setLunchHours(1);
            setHolidays(['sunday']);
            setMonthlyLeaves([]);
        } else if (preferenceToEdit) {
            setStartTime(preferenceToEdit.startTime);
            setEndTime(preferenceToEdit.endTime);
            setLunchHours(preferenceToEdit.lunchHours);
            setHolidays(preferenceToEdit.weeklyHolidays);
            setMonthlyLeaves(preferenceToEdit.monthlyLeaveDates?.map(d => parseISO(d)) ?? []);
        }
    }, [isOpen, preferenceToEdit]);
    
    React.useEffect(() => {
        const calculateWorkHours = () => {
            try {
                const start = new Date(`1970-01-01T${startTime}:00`);
                const end = new Date(`1970-01-01T${endTime}:00`);
                let diffHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
                if (diffHours < 0) diffHours += 24;
                const workHours = diffHours - lunchHours;
                setDailyHours(Math.max(0, parseFloat(workHours.toFixed(2))));
            } catch (e) { /* Invalid time format */ }
        };
        calculateWorkHours();
    }, [startTime, endTime, lunchHours]);
    
    const handleHolidayChange = (day: string) => {
        setHolidays(prev => prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]);
    };
    
    const disabledDays = { dayOfWeek: holidays.map(day => daysOfWeek.indexOf(day)) };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        monthlyLeaves.forEach(date => formData.append('monthlyLeaveDates', format(date, 'yyyy-MM-dd')));
        dispatch(formData);
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{preferenceToEdit ? 'Edit' : 'Create'} Work & Leave Preference</DialogTitle>
                </DialogHeader>
                <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
                    <input type="hidden" name="id" value={preferenceToEdit?.id || nextId} />
                    <input type="hidden" name="dailyWorkingHours" value={dailyHours} />
                    <div className="space-y-2">
                        <Label htmlFor="name">Preference Name</Label>
                        <Input id="name" name="name" defaultValue={preferenceToEdit?.name} />
                        {state.errors?.name && <p className="text-red-500 text-xs">{state.errors.name[0]}</p>}
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="space-y-2"><Label htmlFor="startTime">Start Time</Label><Input id="startTime" name="startTime" type="time" value={startTime} onChange={e => setStartTime(e.target.value)} /></div>
                        <div className="space-y-2"><Label htmlFor="endTime">End Time</Label><Input id="endTime" name="endTime" type="time" value={endTime} onChange={e => setEndTime(e.target.value)} /></div>
                        <div className="space-y-2"><Label htmlFor="lunchHours">Lunch (Hours)</Label><Input id="lunchHours" name="lunchHours" type="number" step="0.5" value={lunchHours} onChange={e => setLunchHours(Number(e.target.value))} /></div>
                        <div className="space-y-2"><Label>Work Hours</Label><Input value={`${dailyHours} hours`} readOnly className="font-semibold bg-muted" /></div>
                    </div>
                     <div className="space-y-3">
                        <Label>Weekly Holidays</Label>
                        <div className="grid grid-cols-4 lg:grid-cols-7 gap-2 rounded-lg border p-3">
                            {daysOfWeek.map(day => (
                                <div key={day} className="flex items-center space-x-2">
                                <Checkbox id={`holiday-${day}`} name="weeklyHolidays" value={day} checked={holidays.includes(day)} onCheckedChange={() => handleHolidayChange(day)} />
                                <Label htmlFor={`holiday-${day}`} className="capitalize font-normal">{day}</Label>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="space-y-3">
                        <Label>Monthly Holidays</Label>
                        <div className="p-4 flex justify-center border rounded-md"><Calendar mode="multiple" min={0} selected={monthlyLeaves} onSelect={setMonthlyLeaves} disabled={disabledDays} /></div>
                    </div>
                    <DialogFooter>
                        <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
                        <Button type="submit">{preferenceToEdit ? 'Save Changes' : 'Create Preference'}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}


interface WorkHoursPreferencesProps {
  settings: AppSettings;
  preferences: WorkHoursSettings[];
}

export function WorkHoursPreferences({ settings, preferences }: WorkHoursPreferencesProps) {
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [isAlertOpen, setIsAlertOpen] = React.useState(false);
  const [preferenceToEdit, setPreferenceToEdit] = React.useState<WorkHoursSettings | null>(null);
  const [preferenceToDelete, setPreferenceToDelete] = React.useState<WorkHoursSettings | null>(null);
  const [defaultPreferenceId, setDefaultPreferenceId] = React.useState(settings.defaultWorkHoursPreferenceId);
  const { toast } = useToast();

  const handleAddNew = () => {
    setPreferenceToEdit(null);
    setIsFormOpen(true);
  };

  const handleEdit = (preference: WorkHoursSettings) => {
    setPreferenceToEdit(preference);
    setIsFormOpen(true);
  };
  
  const handleDelete = (preference: WorkHoursSettings) => {
    setPreferenceToDelete(preference);
    setIsAlertOpen(true);
  };

  const confirmDelete = async () => {
    if (preferenceToDelete) {
      const result = await deleteWorkHoursPreferenceAction(preferenceToDelete.id);
      if (result.message.includes('success')) {
        toast({ title: 'Success', description: result.message });
      } else {
        toast({ variant: 'destructive', title: 'Error', description: result.message });
      }
      setIsAlertOpen(false);
      setPreferenceToDelete(null);
    }
  };

  const handleSetDefault = async (id: string) => {
    const result = await setDefaultWorkHoursPreference(id);
     if (result.message.includes('success')) {
        toast({ title: 'Success', description: result.message });
        setDefaultPreferenceId(id);
      } else {
        toast({ variant: 'destructive', title: 'Error', description: result.message });
      }
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Work & Leave Schedules</CardTitle>
            <CardDescription>Manage different work schedules and set a default for the company.</CardDescription>
          </div>
          <Button onClick={handleAddNew}><PlusCircle className="h-4 w-4 mr-2" /> Add New Schedule</Button>
        </CardHeader>
        <CardContent>
            <RadioGroup value={defaultPreferenceId} onValueChange={handleSetDefault}>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-[50px]"></TableHead>
                            <TableHead>Schedule Name</TableHead>
                            <TableHead>Work Hours</TableHead>
                            <TableHead>Weekly Holidays</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {preferences.map((pref) => (
                            <TableRow key={pref.id}>
                                <TableCell>
                                    <RadioGroupItem value={pref.id} id={pref.id} />
                                </TableCell>
                                <TableCell>
                                    <Label htmlFor={pref.id} className="font-bold text-base">{pref.name}</Label>
                                    <p className="text-xs text-muted-foreground">{pref.startTime} - {pref.endTime} ({pref.lunchHours}h lunch)</p>
                                </TableCell>
                                <TableCell>{pref.dailyWorkingHours} hours/day</TableCell>
                                <TableCell className="capitalize">{pref.weeklyHolidays.join(', ')}</TableCell>
                                <TableCell className="text-right">
                                    <Button variant="ghost" size="icon" onClick={() => handleEdit(pref)}><Edit className="h-4 w-4" /></Button>
                                    <Button variant="ghost" size="icon" onClick={() => handleDelete(pref)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </RadioGroup>
        </CardContent>
      </Card>
      <PreferenceFormDialog isOpen={isFormOpen} setIsOpen={setIsFormOpen} preferenceToEdit={preferenceToEdit} />
      <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete the 
                    <span className="font-bold"> "{preferenceToDelete?.name}"</span> schedule.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={confirmDelete} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
