'use server';

import { z } from 'zod';
import { getAppSettings, updateAppSettings as updateDbAppSettings } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import type { AppSettings, WorkHoursSettings } from '@/lib/db';

const workHoursSettingsSchema = z.object({
  name: z.string().min(1, 'Preference name is required'),
  dailyWorkingHours: z.coerce.number().min(0, 'Daily working hours must be non-negative').max(24),
  weeklyHolidays: z.array(z.string()).optional(),
  monthlyLeaveDates: z.array(z.string()).optional(),
  startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid start time format"),
  endTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid end time format"),
  lunchHours: z.coerce.number().min(0, "Lunch hours must be non-negative"),
});

export type WorkHoursFormState = {
  message: string;
  errors?: {
    name?: string[];
    dailyWorkingHours?: string[];
    weeklyHolidays?: string[];
    monthlyLeaveDates?: string[];
    startTime?: string[];
    endTime?: string[];
    lunchHours?: string[];
  };
  updatedSettings?: AppSettings;
};

export async function updateWorkHoursSettings(
  prevState: WorkHoursFormState,
  formData: FormData
): Promise<WorkHoursFormState> {

  const validatedFields = workHoursSettingsSchema.safeParse({
    name: formData.get('name'),
    dailyWorkingHours: formData.get('dailyWorkingHours'),
    weeklyHolidays: formData.getAll('weeklyHolidays'),
    monthlyLeaveDates: formData.getAll('monthlyLeaveDates'),
    startTime: formData.get('startTime'),
    endTime: formData.get('endTime'),
    lunchHours: formData.get('lunchHours'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to update settings.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  try {
    const currentSettings = await getAppSettings();
    const newWorkHoursSettings: WorkHoursSettings = {
        name: validatedFields.data.name,
        dailyWorkingHours: validatedFields.data.dailyWorkingHours,
        weeklyHolidays: validatedFields.data.weeklyHolidays || [],
        monthlyLeaveDates: validatedFields.data.monthlyLeaveDates || [],
        startTime: validatedFields.data.startTime,
        endTime: validatedFields.data.endTime,
        lunchHours: validatedFields.data.lunchHours,
    };
    
    const newAppSettings = {
        ...currentSettings,
        workHoursSettings: newWorkHoursSettings
    };

    await updateDbAppSettings(newAppSettings);
    
    revalidatePath('/settings/preferences/work-hours');

    return { message: 'Work and leave preferences updated successfully.', updatedSettings: newAppSettings };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to update settings.' };
  }
}
