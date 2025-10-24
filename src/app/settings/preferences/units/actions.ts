

'use server';

import { z } from 'zod';
import { 
    createUnit as createDbUnit,
    updateUnit as updateDbUnit,
    deleteUnit as deleteDbUnit,
    getUnits,
} from '@/lib/db';
import { revalidatePath } from 'next/cache';
import type { Unit, UnitOfMeasure } from '@/lib/db';

const unitSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Unit name is required'),
  abbreviation: z.string().min(1, 'Abbreviation is required'),
  factor: z.coerce.number().min(0, "Factor must be non-negative"),
});

const uomSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'UoM name is required'),
  baseUnit: z.string().min(1, 'Base unit abbreviation is required'),
  units: z.string().transform(val => JSON.parse(val)).pipe(z.array(unitSchema)),
});

export type UomFormState = {
  message: string;
  errors?: z.ZodIssue[];
};

export async function createUnit(
  prevState: UomFormState,
  formData: FormData
): Promise<UomFormState> {
  const validatedFields = uomSchema.safeParse(Object.fromEntries(formData));

  if (!validatedFields.success) {
    return {
      message: 'Failed to create Unit of Measure.',
      errors: validatedFields.error.issues,
    };
  }

  try {
    const dataToSave: UnitOfMeasure = validatedFields.data;
    await createDbUnit(dataToSave);
    revalidatePath('/settings/preferences/purchase');
    return { message: 'Unit of Measure created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create Unit of Measure.' };
  }
}

export async function updateUnit(
  prevState: UomFormState,
  formData: FormData
): Promise<UomFormState> {
  const validatedFields = uomSchema.safeParse(Object.fromEntries(formData));

  if (!validatedFields.success) {
    return {
      message: 'Failed to update Unit of Measure.',
      errors: validatedFields.error.issues,
    };
  }

  try {
    const dataToSave: UnitOfMeasure = validatedFields.data;
    await updateDbUnit(dataToSave);
    revalidatePath('/settings/preferences/purchase');
    return { message: 'Unit of Measure updated successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to update Unit of Measure.' };
  }
}

export async function deleteUnit(uomId: string): Promise<{ success: boolean; message: string }> {
  try {
    const result = await deleteDbUnit(uomId);
     if (!result.success) {
      return { message: result.message, success: false };
    }
    revalidatePath('/settings/preferences/purchase');
    return { message: 'Unit of Measure group deleted successfully.', success: true };
  } catch (error: any) {
    return { message: `Failed to delete unit group: ${error.message}`, success: false };
  }
}
