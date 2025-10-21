

'use server';

import { z } from 'zod';
import { getUnits, createUnit as createDbUnit, updateUnit as updateDbUnit, deleteUnit as deleteDbUnit, getProducts } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import type { Unit } from '@/components/purchase/products-list';

const unitSchema = z.object({
  name: z.string().min(1, 'Unit name is required'),
  abbreviation: z.string().min(1, 'Abbreviation is required'),
  isBaseUnit: z.coerce.boolean(),
  parentUnit: z.string().optional(),
  conversionFactor: z.coerce.number().optional(),
  conversionType: z.enum(['multiply', 'divide']).optional(),
}).refine(data => {
    if (!data.isBaseUnit) {
        return !!data.parentUnit && (data.conversionFactor ?? 0) > 0;
    }
    return true;
}, {
    message: 'Child units must have a parent unit and a conversion factor greater than 0.',
    path: ['parentUnit'], // You can associate the error with a specific field
});

export type UnitFormState = {
  message: string;
  errors?: {
    name?: string[];
    abbreviation?: string[];
    parentUnit?: string[];
    conversionFactor?: string[];
    conversionType?: string[];
  };
};

export async function createUnit(
  prevState: UnitFormState,
  formData: FormData
): Promise<UnitFormState> {
    const rawData = {
        name: formData.get('name'),
        abbreviation: formData.get('abbreviation'),
        isBaseUnit: formData.get('isBaseUnit'),
        parentUnit: formData.get('parentUnit') || undefined,
        conversionFactor: formData.get('conversionFactor') || undefined,
        conversionType: formData.get('conversionType') as 'multiply' | 'divide' | undefined,
    };

    // Correctly interpret the boolean value from the form
    const dataToValidate = {
        ...rawData,
        isBaseUnit: rawData.isBaseUnit === 'true',
    };

  const validatedFields = unitSchema.safeParse(dataToValidate);
  
  if (!validatedFields.success) {
    return {
      message: 'Failed to create unit.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  const { name, abbreviation, ...rest } = validatedFields.data;

  try {
    const units = await getUnits();
    const nameExists = units.some(u => u.name.toLowerCase() === name.toLowerCase());
    if (nameExists) {
        return { message: 'A unit with this name already exists.' };
    }
    const abbrExists = units.some(u => u.abbreviation.toLowerCase() === abbreviation.toLowerCase());
    if (abbrExists) {
        return { message: 'A unit with this abbreviation already exists.' };
    }

    await createDbUnit({ name, abbreviation, ...rest });
    revalidatePath('/settings/preferences/units');
    revalidatePath('/settings/preferences/purchase');
    return { message: 'Unit created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create unit.' };
  }
}

export async function updateUnit(
  prevState: UnitFormState,
  formData: FormData
): Promise<UnitFormState> {
    const originalName = formData.get('originalName') as string;
    const rawData = {
        name: formData.get('name'),
        abbreviation: formData.get('abbreviation'),
        isBaseUnit: formData.get('isBaseUnit'),
        parentUnit: formData.get('parentUnit') || undefined,
        conversionFactor: formData.get('conversionFactor') || undefined,
        conversionType: formData.get('conversionType') as 'multiply' | 'divide' | undefined,
    };
     const dataToValidate = {
        ...rawData,
        isBaseUnit: rawData.isBaseUnit === 'true',
    };
    const validatedFields = unitSchema.safeParse(dataToValidate);
    
    if (!validatedFields.success) {
        return {
            message: 'Failed to update unit.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }
    
    try {
        await updateDbUnit(originalName, validatedFields.data);
        revalidatePath('/settings/preferences/units');
        revalidatePath('/settings/preferences/purchase');
        return { message: 'Unit updated successfully.' };
    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to update unit.' };
    }
}


export async function deleteUnitAction(unitName: string): Promise<{ message: string }> {
    try {
        const products = await getProducts();
        const isUnitInUse = products.some(product => product.unit === unitName);
        if(isUnitInUse) {
            return { message: 'Cannot delete unit. It is currently in use by one or more products.' };
        }
        await deleteDbUnit(unitName);
        revalidatePath('/settings/preferences/units');
        revalidatePath('/settings/preferences/purchase');
        return { message: 'Unit deleted successfully.' };
    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to delete unit.' };
    }
}
