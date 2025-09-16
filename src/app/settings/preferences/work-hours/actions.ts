
'use server';

import { z } from 'zod';
import { getAppSettings, updateAppSettings as updateDbAppSettings } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import type { AppSettings, WorkHoursSettings } from '@/lib/db';

const workHoursSettingsSchema = z.object({
  dailyWorkingHours: z.coerce.number().min(1, 'Daily working hours must be positive').max(24),
  weeklyHolidays: z.array(z.string()).optional(),
});

export type WorkHoursFormState = {
  message: string;
  errors?: {
    dailyWorkingHours?: string[];
    weeklyHolidays?: string[];
  };
  updatedSettings?: AppSettings;
};

export async function updateWorkHoursSettings(
  prevState: WorkHoursFormState,
  formData: FormData
): Promise<WorkHoursFormState> {

  const validatedFields = workHoursSettingsSchema.safeParse({
    dailyWorkingHours: formData.get('dailyWorkingHours'),
    weeklyHolidays: formData.getAll('weeklyHolidays'),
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
        dailyWorkingHours: validatedFields.data.dailyWorkingHours,
        weeklyHolidays: validatedFields.data.weeklyHolidays || [],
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
