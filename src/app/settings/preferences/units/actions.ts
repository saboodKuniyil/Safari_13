

'use server';

import { z } from 'zod';
import { 
    getUnits,
    createUnit,
    updateUnit,
    deleteUnit as deleteDbUnit,
} from '@/lib/db';
import { revalidatePath } from 'next/cache';
import type { Unit } from '@/lib/db';

const unitSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'Unit name is required'),
  abbreviation: z.string().min(1, 'Abbreviation is required'),
  isBaseUnit: z.preprocess((val) => val === 'on' || val === true, z.boolean()),
  parentUnit: z.string().optional(),
  conversionFactor: z.coerce.number().optional(),
}).refine(data => {
    if (!data.isBaseUnit) {
        return !!data.parentUnit && !!data.conversionFactor && data.conversionFactor > 0;
    }
    return true;
}, {
    message: "Sub-units must have a base unit and a positive conversion factor.",
    path: ["parentUnit"], 
});

export type UnitFormState = {
  message: string;
  errors?: z.ZodIssue[];
};

export async function createOrUpdateUnit(
  prevState: UnitFormState,
  formData: FormData
): Promise<UnitFormState> {
  
  const validatedFields = unitSchema.safeParse({
    id: formData.get('id'),
    name: formData.get('name'),
    abbreviation: formData.get('abbreviation'),
    isBaseUnit: formData.get('isBaseUnit'),
    parentUnit: formData.get('isBaseUnit') === 'on' ? undefined : formData.get('parentUnit'),
    conversionFactor: formData.get('isBaseUnit') === 'on' ? undefined : formData.get('conversionFactor'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to save unit.',
      errors: validatedFields.error.issues,
    };
  }

  try {
    const dataToSave = {
        ...validatedFields.data,
        isBaseUnit: validatedFields.data.isBaseUnit
    };

    if (validatedFields.data.id) {
        await updateUnit(dataToSave as Unit);
    } else {
        await createUnit(dataToSave as Omit<Unit, 'id'>);
    }
    revalidatePath('/settings/preferences/purchase');
    return { message: `Unit saved successfully.` };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to save unit.' };
  }
}

export async function deleteUnit(unitId: string): Promise<{ message: string, success: boolean }> {
  try {
    const result = await deleteDbUnit(unitId);
     if (!result.success) {
      return { message: result.message, success: false };
    }
    revalidatePath('/settings/preferences/purchase');
    return { message: 'Unit deleted successfully.', success: true };
  } catch (error: any) {
    return { message: `Failed to delete unit: ${error.message}`, success: false };
  }
}

