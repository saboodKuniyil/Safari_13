
'use server';

import { z } from 'zod';
import { createOrUpdateAttendance } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import type { Attendance } from '@/lib/payroll';

const attendanceEntrySchema = z.object({
  projectId: z.string().min(1),
  taskId: z.string().min(1),
  hours: z.coerce.number().min(0.1, "Hours must be positive"),
});

const employeeAttendanceSchema = z.object({
    id: z.string(),
    date: z.string(),
    employeeId: z.string(),
    entries: z.array(attendanceEntrySchema),
});

const formSchema = z.object({
    date: z.string(),
    attendanceData: z.string().transform(val => JSON.parse(val)).pipe(z.array(employeeAttendanceSchema)),
});

export type AttendanceFormState = {
  message: string;
  errors?: {
    date?: string[];
    attendanceData?: string[];
  };
};

export async function saveDailyAttendance(
  prevState: AttendanceFormState,
  formData: FormData
): Promise<AttendanceFormState> {
  const validatedFields = formSchema.safeParse({
    date: formData.get('date'),
    attendanceData: formData.get('attendanceData'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to save attendance.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  const { attendanceData } = validatedFields.data;

  try {
    await createOrUpdateAttendance(attendanceData);
    revalidatePath('/payroll/daily-entry');
    return { message: 'Attendance saved successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to save attendance.' };
  }
}

    