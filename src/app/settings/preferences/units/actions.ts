

'use server';

import { z } from 'zod';
import { 
    createUnit,
    updateUnit,
    deleteUnit as deleteDbUnit,
    getUnits,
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
  conversionType: z.enum(['multiply', 'divide']).optional(),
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

export async function getNextUnitId(): Promise<string> {
    const units = await getUnits();
    if (!units || units.length === 0) {
        return 'unit-1';
    }
    const ids = units.map(p => parseInt(p.id.replace('unit-', ''))).filter(num => !isNaN(num));
    if (ids.length === 0) {
        return 'unit-1';
    }
    const lastId = Math.max(...ids);
    return `unit-${lastId + 1}`;
}


export async function createOrUpdateUnit(
  prevState: UnitFormState,
  formData: FormData
): Promise<UnitFormState> {
  
  const id = formData.get('id') as string;
  // A simple check if it's a pre-existing ID from the DB vs a newly generated one
  const isEditing = id ? !id.startsWith('unit-') && !Number.isNaN(parseInt(id.split('-')[1])) : false;

  const dataToValidate = {
    id: id,
    name: formData.get('name'),
    abbreviation: formData.get('abbreviation'),
    isBaseUnit: formData.get('isBaseUnit'),
    parentUnit: formData.get('isBaseUnit') === 'on' ? undefined : formData.get('parentUnit'),
    conversionFactor: formData.get('isBaseUnit') === 'on' ? undefined : formData.get('conversionFactor'),
    conversionType: formData.get('isBaseUnit') === 'on' ? undefined : formData.get('conversionType'),
  };

  const validatedFields = unitSchema.safeParse(dataToValidate);

  if (!validatedFields.success) {
    return {
      message: 'Failed to save unit.',
      errors: validatedFields.error.issues,
    };
  }

  try {
    const dataToSave: Omit<Unit, 'id'> & { id?: string } = {
        name: validatedFields.data.name,
        abbreviation: validatedFields.data.abbreviation,
        isBaseUnit: validatedFields.data.isBaseUnit,
    };
    
    if (!validatedFields.data.isBaseUnit) {
        dataToSave.parentUnit = validatedFields.data.parentUnit;
        dataToSave.conversionFactor = validatedFields.data.conversionFactor;
        dataToSave.conversionType = validatedFields.data.conversionType;
    }

    if (validatedFields.data.id && unitToEditExists(await getUnits(), validatedFields.data.id)) {
        await updateUnit({ id: validatedFields.data.id, ...dataToSave } as Unit);
    } else {
        await createUnit(dataToSave);
    }
    
    revalidatePath('/settings/preferences/purchase');
    return { message: `Unit saved successfully.` };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to save unit.' };
  }
}

function unitToEditExists(units: Unit[], id: string): boolean {
    return units.some(unit => unit.id === id);
}

export async function deleteUnitAction(unitId: string): Promise<{ message: string, success: boolean }> {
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
