
'use server';

import { z } from 'zod';
import { 
    getAppSettings, 
    updateAppSettings as updateDbAppSettings, 
    createWorkHoursPreference as createDbPreference,
    updateWorkHoursPreference as updateDbPreference,
    deleteWorkHoursPreference as deleteDbPreference,
    getWorkHoursPreferences,
} from '@/lib/db';
import { revalidatePath } from 'next/cache';
import type { AppSettings, WorkHoursSettings } from '@/lib/db';

const workHoursSettingsSchema = z.object({
  id: z.string(),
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
    id?: string[];
    name?: string[];
    dailyWorkingHours?: string[];
    weeklyHolidays?: string[];
    monthlyLeaveDates?: string[];
    startTime?: string[];
    endTime?: string[];
    lunchHours?: string[];
  };
};

export async function getNextWorkHoursPreferenceId(): Promise<string> {
    const preferences = await getWorkHoursPreferences();
    if (!preferences || preferences.length === 0) {
        return 'whp-1';
    }
    const ids = preferences.map(p => parseInt(p.id.replace('whp-', ''))).filter(num => !isNaN(num));
    if (ids.length === 0) {
        return 'whp-1';
    }
    const lastId = Math.max(...ids);
    return `whp-${lastId + 1}`;
}

export async function createWorkHoursPreference(
  prevState: WorkHoursFormState,
  formData: FormData
): Promise<WorkHoursFormState> {
  const validatedFields = workHoursSettingsSchema.safeParse({
    id: formData.get('id'),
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
      message: 'Failed to create preference.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  try {
    await createDbPreference(validatedFields.data);
    revalidatePath('/settings/preferences/work-hours');
    return { message: 'Work & Leave Preference created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create preference.' };
  }
}

export async function updateWorkHoursPreference(
  prevState: WorkHoursFormState,
  formData: FormData
): Promise<WorkHoursFormState> {
  const validatedFields = workHoursSettingsSchema.safeParse({
    id: formData.get('id'),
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
      message: 'Failed to update preference.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  try {
    await updateDbPreference(validatedFields.data);
    revalidatePath('/settings/preferences/work-hours');
    return { message: 'Work & Leave Preference updated successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to update preference.' };
  }
}

export async function deleteWorkHoursPreferenceAction(id: string): Promise<{ message: string }> {
    try {
        const settings = await getAppSettings();
        if (settings.defaultWorkHoursPreferenceId === id) {
            return { message: 'Cannot delete the default preference.' };
        }
        await deleteDbPreference(id);
        revalidatePath('/settings/preferences/work-hours');
        return { message: 'Preference deleted successfully.' };
    } catch (error: any) {
        return { message: `Failed to delete preference: ${error.message}` };
    }
}

export async function setDefaultWorkHoursPreference(id: string): Promise<{ message: string }> {
    try {
        await updateDbAppSettings({ defaultWorkHoursPreferenceId: id });
        revalidatePath('/settings/preferences/work-hours');
        return { message: 'Default work preference updated successfully.' };
    } catch (error: any) {
        return { message: `Failed to set default preference: ${error.message}` };
    }
}

    