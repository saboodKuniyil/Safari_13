
'use server';

import { z } from 'zod';
import { createOrUpdateAttendance } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import type { AttendanceEntry, Attendance } from '@/lib/payroll';

const attendanceEntrySchema = z.object({
  projectId: z.string().min(1, "Project is required"),
  taskId: z.string().min(1, "Task is required"),
  hours: z.coerce.number().min(0, "Hours must be non-negative"),
});

const employeeAttendanceSchema = z.object({
    id: z.string(),
    date: z.string(),
    employeeId: z.string(),
    startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid start time"),
    endTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid end time"),
    breakHours: z.coerce.number().min(0, "Break hours must be non-negative"),
    totalHours: z.coerce.number(),
    entries: z.array(attendanceEntrySchema),
}).refine(data => {
    const distributedHours = data.entries.reduce((sum, entry) => sum + entry.hours, 0);
    // Allow for small floating point discrepancies
    return Math.abs(data.totalHours - distributedHours) < 0.01;
}, {
    message: "Distributed hours must equal total calculated hours.",
    path: ["entries"],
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
    console.error("Validation Errors:", validatedFields.error.flatten().fieldErrors);
    return {
      message: 'Failed to save attendance. Please check the highlighted fields.',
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

    