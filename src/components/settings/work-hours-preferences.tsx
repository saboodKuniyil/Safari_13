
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

const initialState = { message: '', errors: {} };

const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

interface WorkHoursPreferencesProps {
  settings: AppSettings;
}

export function WorkHoursPreferences({ settings }: WorkHoursPreferencesProps) {
  const [state, dispatch] = useActionState(updateWorkHoursSettings, initialState);
  const { toast } = useToast();
  const { appSettings, setAppSettings } = useModules();

  const [dailyHours, setDailyHours] = React.useState(settings.workHoursSettings?.dailyWorkingHours ?? 8);
  const [holidays, setHolidays] = React.useState<string[]>(settings.workHoursSettings?.weeklyHolidays ?? ['sunday']);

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

  return (
    <form action={dispatch}>
      <Card>
        <CardHeader>
          <CardTitle>Working Hours & Leave</CardTitle>
          <CardDescription>Set the standard working schedule for your company.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="dailyWorkingHours">Standard Daily Working Hours</Label>
            <Input 
              id="dailyWorkingHours" 
              name="dailyWorkingHours"
              type="number" 
              value={dailyHours}
              onChange={(e) => setDailyHours(Number(e.target.value))}
              className="w-48"
            />
            {state.errors?.dailyWorkingHours && <p className="text-red-500 text-xs">{state.errors.dailyWorkingHours[0]}</p>}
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

          <div className="flex justify-end pt-4">
            <Button type="submit">Save Preferences</Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
