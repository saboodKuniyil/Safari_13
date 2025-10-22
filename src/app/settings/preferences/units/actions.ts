
'use server';

import { z } from 'zod';
import { getProductCategories, updateProductCategory } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import type { Unit, ProductCategory } from '@/lib/db';

const unitFormSchema = z.object({
  categoryName: z.string(),
  name: z.string().min(1, 'Unit name is required'),
  abbreviation: z.string().min(1, 'Abbreviation is required'),
  conversionFactor: z.coerce.number().min(0.001, 'Conversion factor must be positive'),
  conversionType: z.enum(['multiply', 'divide']),
});

export type UnitFormState = {
  message: string;
  errors?: z.ZodIssue[];
};

export async function saveUnit(prevState: UnitFormState, formData: FormData): Promise<UnitFormState> {
  const validatedFields = unitFormSchema.safeParse(Object.fromEntries(formData));

  if (!validatedFields.success) {
    return {
      message: 'Failed to save unit.',
      errors: validatedFields.error.issues,
    };
  }

  const { categoryName, ...unitData } = validatedFields.data;
  
  try {
    const categories = await getProductCategories();
    const categoryToUpdate = categories.find(c => c.name === categoryName);

    if (!categoryToUpdate) {
      return { message: 'Category not found.' };
    }
    
    const newUnit: Unit = {
        ...unitData,
        isBaseUnit: false,
        parentUnit: categoryToUpdate.baseUnit
    };

    const existingUnitIndex = categoryToUpdate.units.findIndex(u => u.name === newUnit.name);
    
    if (existingUnitIndex !== -1) {
        // Update existing unit
        categoryToUpdate.units[existingUnitIndex] = newUnit;
    } else {
        // Add new unit
        categoryToUpdate.units.push(newUnit);
    }
    
    await updateProductCategory(categoryName, categoryToUpdate);

    revalidatePath('/settings/preferences/purchase');
    return { message: `Unit '${newUnit.name}' saved successfully.` };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to save unit.' };
  }
}

export async function deleteUnit(categoryName: string, unitName: string): Promise<{ message: string }> {
    try {
        const categories = await getProductCategories();
        const categoryToUpdate = categories.find(c => c.name === categoryName);

        if (!categoryToUpdate) {
            return { message: 'Category not found.' };
        }
        
        categoryToUpdate.units = categoryToUpdate.units.filter(u => u.name !== unitName);
        
        await updateProductCategory(categoryName, categoryToUpdate);
        
        revalidatePath('/settings/preferences/purchase');
        return { message: `Unit '${unitName}' deleted successfully.` };

    } catch (error: any) {
        console.error('Delete Unit Error:', error);
        return { message: 'Failed to delete unit.' };
    }
}
