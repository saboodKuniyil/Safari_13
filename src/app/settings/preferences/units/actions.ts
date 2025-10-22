
'use server';

import { z } from 'zod';
import { saveUnit as dbSaveUnit, deleteUnit as dbDeleteUnit, getUnits as dbGetUnits } from '@/lib/db';
import { revalidatePath } from 'next/cache';

const unitSchema = z.object({
  name: z.string().min(1, 'Unit name is required'),
  abbreviation: z.string().min(1, 'Abbreviation is required'),
  isBaseUnit: z.boolean(),
  parentUnit: z.string().optional(),
  conversionFactor: z.coerce.number().optional(),
}).refine(data => data.isBaseUnit || (data.parentUnit && data.conversionFactor), {
    message: 'Child units must have a parent unit and conversion factor.',
    path: ['parentUnit'],
});


export type UnitFormState = {
  message: string;
  errors?: z.ZodIssue[];
};

export async function saveUnit(prevState: UnitFormState, formData: FormData): Promise<UnitFormState> {
  const validatedFields = unitSchema.safeParse({
    name: formData.get('name'),
    abbreviation: formData.get('abbreviation'),
    isBaseUnit: formData.get('isBaseUnit') === 'true',
    parentUnit: formData.get('parentUnit'),
    conversionFactor: formData.get('conversionFactor'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to save unit.',
      errors: validatedFields.error.issues,
    };
  }

  try {
    await dbSaveUnit(validatedFields.data);
    revalidatePath('/settings/preferences/purchase');
    return { message: 'Unit saved successfully.' };
  } catch (error: any) {
    return { message: `Failed to save unit: ${error.message}` };
  }
}


export async function deleteUnit(unitName: string): Promise<{ message: string }> {
    // In a real app, you might check if the unit is in use before deleting.
    try {
        await dbDeleteUnit(unitName);
        revalidatePath('/settings/preferences/purchase');
        return { message: 'Unit deleted successfully.' };
    } catch (error: any) {
        return { message: `Failed to delete unit: ${error.message}` };
    }
}
