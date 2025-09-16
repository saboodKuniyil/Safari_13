
'use client';

import * as React from 'react';
import { useActionState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import type { AppSettings } from '@/lib/db';
import { useModules } from '@/context/modules-context';
import { updateWorkHoursSettings } from '@/app/settings/preferences/work-hours/actions';
import { Calendar } from '../ui/calendar';
import { format, parseISO } from 'date-fns';
import { Separator } from '../ui/separator';

const initialState = { message: '', errors: {} };

const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

interface WorkHoursPreferencesProps {
  settings: AppSettings;
}

export function WorkHoursPreferences({ settings }: WorkHoursPreferencesProps) {
  const [state, dispatch] = useActionState(updateWorkHoursSettings, initialState);
  const { toast } = useToast();
  const { appSettings, setAppSettings } = useModules();
  
  const [preferenceName, setPreferenceName] = React.useState(settings.workHoursSettings?.name ?? 'Default Schedule');
  const [dailyHours, setDailyHours] = React.useState(settings.workHoursSettings?.dailyWorkingHours ?? 8);
  const [startTime, setStartTime] = React.useState(settings.workHoursSettings?.startTime ?? '09:00');
  const [endTime, setEndTime] = React.useState(settings.workHoursSettings?.endTime ?? '18:00');
  const [lunchHours, setLunchHours] = React.useState(settings.workHoursSettings?.lunchHours ?? 1);
  const [holidays, setHolidays] = React.useState<string[]>(settings.workHoursSettings?.weeklyHolidays ?? ['sunday']);
  const [monthlyLeaves, setMonthlyLeaves] = React.useState<Date[]>(
    settings.workHoursSettings?.monthlyLeaveDates?.map(d => parseISO(d)) ?? []
  );

  React.useEffect(() => {
    if (state.message) {
      if (state.errors && Object.keys(state.errors).length > 0) {
        toast({ variant: 'destructive', title: 'Error', description: state.message });
      } else {
        toast({ title: 'Success', description: state.message });
        if (state.updatedSettings) {
          setAppSettings(state.updatedSettings);
        }
      }
    }
  }, [state, toast, setAppSettings]);

  const handleHolidayChange = (day: string) => {
    setHolidays(prev => 
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };
  
  React.useEffect(() => {
    const calculateWorkHours = () => {
        try {
            const start = new Date(`1970-01-01T${startTime}:00`);
            const end = new Date(`1970-01-01T${endTime}:00`);
            let diffHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);

            if (diffHours < 0) {
                diffHours += 24;
            }
            
            const workHours = diffHours - lunchHours;
            setDailyHours(Math.max(0, parseFloat(workHours.toFixed(2))));
        } catch (e) {
            // Invalid time format, do nothing
        }
    };
    calculateWorkHours();
  }, [startTime, endTime, lunchHours]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    monthlyLeaves.forEach(date => {
        formData.append('monthlyLeaveDates', format(date, 'yyyy-MM-dd'));
    });
    dispatch(formData);
  };
  
  const disabledDays = React.useMemo(() => {
    return [
        ...holidays.map(day => ({ dayOfWeek: daysOfWeek.indexOf(day) }))
    ];
  }, [holidays]);

  return (
    <form onSubmit={handleSubmit}>
      <Card>
        <CardHeader>
          <CardTitle>Working Hours &amp; Leave</CardTitle>
          <CardDescription>Set the standard working schedule for your company.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            <input type="hidden" name="dailyWorkingHours" value={dailyHours} />
            <div className="space-y-2">
                <Label htmlFor="preferenceName">Preference Name</Label>
                <Input id="preferenceName" name="name" value={preferenceName} onChange={e => setPreferenceName(e.target.value)} />
                {state.errors?.name && <p className="text-red-500 text-xs">{state.errors.name[0]}</p>}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="space-y-2">
                    <Label htmlFor="startTime">Start Time</Label>
                    <Input id="startTime" name="startTime" type="time" value={startTime} onChange={e => setStartTime(e.target.value)} />
                    {state.errors?.startTime && <p className="text-red-500 text-xs">{state.errors.startTime[0]}</p>}
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="endTime">End Time</Label>
                    <Input id="endTime" name="endTime" type="time" value={endTime} onChange={e => setEndTime(e.target.value)} />
                    {state.errors?.endTime && <p className="text-red-500 text-xs">{state.errors.endTime[0]}</p>}
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="lunchHours">Lunch (Hours)</Label>
                    <Input id="lunchHours" name="lunchHours" type="number" step="0.5" value={lunchHours} onChange={e => setLunchHours(Number(e.target.value))} />
                    {state.errors?.lunchHours && <p className="text-red-500 text-xs">{state.errors.lunchHours[0]}</p>}
                </div>
                <div className="space-y-2">
                    <Label>Calculated Work Hours</Label>
                    <Input value={`${dailyHours} hours`} readOnly className="font-semibold bg-muted" />
                </div>
            </div>

          <div className="space-y-3">
            <Label>Weekly Holidays</Label>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 rounded-lg border p-4">
              {daysOfWeek.map(day => (
                <div key={day} className="flex items-center space-x-2">
                  <Checkbox 
                    id={`holiday-${day}`} 
                    name="weeklyHolidays"
                    value={day}
                    checked={holidays.includes(day)}
                    onCheckedChange={() => handleHolidayChange(day)}
                  />
                  <Label htmlFor={`holiday-${day}`} className="capitalize font-normal">
                    {day}
                  </Label>
                </div>
              ))}
            </div>
             {state.errors?.weeklyHolidays && <p className="text-red-500 text-xs">{state.errors.weeklyHolidays[0]}</p>}
          </div>

          <Separator />

          <div className="space-y-3">
            <Label>Monthly Holidays</Label>
            <Card className="p-4 flex justify-center">
                <Calendar
                    mode="multiple"
                    min={1}
                    selected={monthlyLeaves}
                    onSelect={setMonthlyLeaves}
                    disabled={disabledDays}
                />
            </Card>
          </div>

          <div className="flex justify-end pt-4">
            <Button type="submit">Save Preferences</Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
