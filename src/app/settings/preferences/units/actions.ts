
'use server';

import { z } from 'zod';
import { saveUnit as dbSaveUnit, deleteUnit as dbDeleteUnit } from '@/lib/db';
import { revalidatePath } from 'next/cache';

const unitSchema = z.object({
  id: z.string().optional(),
  originalName: z.string().optional(),
  name: z.string().min(1, 'Unit name is required'),
  abbreviation: z.string().min(1, 'Abbreviation is required'),
  isBaseUnit: z.boolean(),
  parentUnit: z.string().optional(),
  conversionFactor: z.coerce.number().optional(),
  conversionType: z.enum(['multiply', 'divide']).optional(),
}).refine(data => data.isBaseUnit || (data.parentUnit && data.conversionFactor), {
    message: 'Child units must have a parent unit and conversion factor.',
    path: ['parentUnit'],
});


export type UnitFormState = {
  message: string;
  errors?: z.ZodIssue[];
};

export async function saveUnit(prevState: UnitFormState, formData: FormData): Promise<UnitFormState> {
  const rawData = {
    id: formData.get('id') as string || undefined,
    originalName: formData.get('originalName') as string || undefined,
    name: formData.get('name'),
    abbreviation: formData.get('abbreviation'),
    isBaseUnit: formData.get('isBaseUnit') === 'true',
    parentUnit: formData.get('parentUnit'),
    conversionFactor: formData.get('conversionFactor'),
    conversionType: formData.get('conversionType'),
  };
  
  const validatedFields = unitSchema.safeParse(rawData);

  if (!validatedFields.success) {
    return {
      message: 'Failed to save unit.',
      errors: validatedFields.error.issues,
    };
  }

  try {
    const { originalName, ...unitData } = validatedFields.data;
    
    await dbSaveUnit(unitData, originalName);
    revalidatePath('/settings/preferences/purchase');
    return { message: 'Unit saved successfully.' };
  } catch (error: any) {
    return { message: `Failed to save unit: ${error.message}` };
  }
}


export async function deleteUnitAction(unitId: string): Promise<{ message: string }> {
    try {
        const result = await dbDeleteUnit(unitId);
        if (!result.success) {
            return { message: result.message };
        }
        revalidatePath('/settings/preferences/purchase');
        return { message: 'Unit deleted successfully.' };
    } catch (error: any) {
        return { message: `Failed to delete unit: ${error.message}` };
    }
}
