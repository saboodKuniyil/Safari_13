

'use server';

import { z } from 'zod';
import { getProductCategories, createProductCategory as createDbProductCategory, updateProductCategory as updateDbProductCategory, deleteProductCategory as deleteDbProductCategory } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import type { Unit } from '@/lib/db';

const subcategorySchema = z.object({
  name: z.string().min(1, 'Subcategory name cannot be empty'),
  abbreviation: z.string().min(1, 'Subcategory abbreviation cannot be empty').max(3, 'Abbreviation cannot exceed 3 characters'),
});

const unitSchema = z.object({
    name: z.string().min(1, 'Unit name cannot be empty'),
    abbreviation: z.string().min(1, 'Abbreviation cannot be empty'),
    conversionFactor: z.coerce.number().optional(),
    conversionType: z.enum(['multiply', 'divide']).optional(),
    isBaseUnit: z.boolean().optional(),
    parentUnit: z.string().optional(),
});

const categorySchema = z.object({
  name: z.string().min(1, 'Category name is required'),
  abbreviation: z.string().min(1, 'Abbreviation is required').max(3, 'Abbreviation cannot exceed 3 characters'),
  productType: z.enum(['Raw Material', 'Miscellaneous Product', 'Finished Good', 'Service']),
  baseUnit: z.string().min(1, "Base unit is required."),
  subcategories: z.string()
    .transform((val) => val ? JSON.parse(val) : [])
    .pipe(z.array(subcategorySchema)),
  units: z.string()
    .transform((val) => val ? JSON.parse(val) : [])
    .pipe(z.array(unitSchema)),
});

export type CategoryFormState = {
  message: string;
  errors?: {
    name?: string[];
    abbreviation?: string[];
    productType?: string[];
    baseUnit?: string[];
    subcategories?: string[];
    units?: string[];
  };
};

export async function createProductCategory(
  prevState: CategoryFormState,
  formData: FormData
): Promise<CategoryFormState> {
  const validatedFields = categorySchema.safeParse({
    name: formData.get('name'),
    abbreviation: formData.get('abbreviation'),
    productType: formData.get('productType'),
    baseUnit: formData.get('baseUnit'),
    subcategories: formData.get('subcategories'),
    units: formData.get('units'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to create category.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  const { name, abbreviation, productType, subcategories, baseUnit, units } = validatedFields.data;

  try {
    const categories = await getProductCategories();
    const nameExists = categories.some(c => c.name.toLowerCase() === name.toLowerCase());
    if (nameExists) {
        return { message: 'A category with this name already exists.' };
    }
    const abbrExists = categories.some(c => c.abbreviation.toLowerCase() === abbreviation.toLowerCase());
    if (abbrExists) {
        return { message: 'A category with this abbreviation already exists.' };
    }

    await createDbProductCategory({ name, abbreviation, productType, subcategories, baseUnit, units: units || [] });
    revalidatePath('/settings/preferences/product');
    revalidatePath('/settings/preferences/purchase');
    return { message: 'Category created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create category.' };
  }
}

export async function updateProductCategory(
  prevState: CategoryFormState,
  formData: FormData
): Promise<CategoryFormState> {
  const originalName = formData.get('originalName') as string;
   const validatedFields = categorySchema.safeParse({
    name: formData.get('name'),
    abbreviation: formData.get('abbreviation'),
    productType: formData.get('productType'),
    baseUnit: formData.get('baseUnit'),
    subcategories: formData.get('subcategories'),
    units: formData.get('units'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to update category.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }
  
  try {
    const { name, abbreviation, productType, subcategories, baseUnit, units } = validatedFields.data;
    await updateDbProductCategory(originalName, { name, abbreviation, productType, subcategories, baseUnit, units: units || [] });
    revalidatePath('/settings/preferences/product');
    revalidatePath('/settings/preferences/purchase');
    return { message: 'Category updated successfully.' };
  } catch (error) {
     console.error('Database Error:', error);
    return { message: 'Failed to update category.' };
  }
}

export async function deleteProductCategory(categoryName: string): Promise<{ message: string }> {
    try {
        await deleteDbProductCategory(categoryName);
        revalidatePath('/settings/preferences/product');
        revalidatePath('/settings/preferences/purchase');
        return { message: 'Category deleted successfully.' };
    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to delete category.' };
    }
}
