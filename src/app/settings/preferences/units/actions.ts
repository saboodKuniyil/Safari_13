
'use server';

import { z } from 'zod';
import { getUnits, createUnit as createDbUnit, updateUnit as updateDbUnit, deleteUnit as deleteDbUnit } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import type { Unit } from '@/components/purchase/products-list';

const unitSchema = z.object({
  name: z.string().min(1, 'Unit name is required'),
  abbreviation: z.string().min(1, 'Abbreviation is required'),
});

export type UnitFormState = {
  message: string;
  errors?: {
    name?: string[];
    abbreviation?: string[];
  };
};

export async function createUnit(
  prevState: UnitFormState,
  formData: FormData
): Promise<UnitFormState> {
  const validatedFields = unitSchema.safeParse({
    name: formData.get('name'),
    abbreviation: formData.get('abbreviation'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to create unit.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  const { name, abbreviation } = validatedFields.data;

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

    await createDbUnit({ name, abbreviation });
    revalidatePath('/settings/preferences/units');
    return { message: 'Unit created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create unit.' };
  }
}

export async function deleteUnitAction(unitName: string): Promise<{ message: string }> {
    // In a real app, you might check if the unit is in use before deleting
    try {
        await deleteDbUnit(unitName);
        revalidatePath('/settings/preferences/units');
        return { message: 'Unit deleted successfully.' };
    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to delete unit.' };
    }
}
