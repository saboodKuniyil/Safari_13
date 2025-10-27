
'use server';

import { z } from 'zod';
import { 
    getProductCategories, 
    createProductCategory as createDbProductCategory, 
    updateProductCategory as updateDbProductCategory, 
    deleteProductCategory as deleteDbProductCategory,
    getAdhocItems,
    createAdhocItem as createDbAdhocItem,
    updateAdhocItem as updateDbAdhocItem,
    deleteAdhocItem as deleteDbAdhocItem,
} from '@/lib/db';
import { revalidatePath } from 'next/cache';

const subcategorySchema = z.object({
  name: z.string().min(1, 'Subcategory name cannot be empty'),
  abbreviation: z.string().min(1, 'Subcategory abbreviation cannot be empty').max(3, 'Abbreviation cannot exceed 3 characters'),
});

const categorySchema = z.object({
  name: z.string().min(1, 'Category name is required'),
  abbreviation: z.string().min(1, 'Abbreviation is required').max(3, 'Abbreviation cannot exceed 3 characters'),
  productType: z.enum(['Raw Material', 'Miscellaneous Product', 'Finished Good', 'Service']),
  subcategories: z.string()
    .transform((val) => val ? JSON.parse(val) : [])
    .pipe(z.array(subcategorySchema)),
});

export type CategoryFormState = {
  message: string;
  errors?: {
    name?: string[];
    abbreviation?: string[];
    productType?: string[];
    subcategories?: string[];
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
    subcategories: formData.get('subcategories'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to create category.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  const { name, abbreviation, productType, subcategories } = validatedFields.data;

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

    await createDbProductCategory({ name, abbreviation, productType, subcategories });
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
    subcategories: formData.get('subcategories'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to update category.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }
  
  try {
    await updateDbProductCategory(originalName, validatedFields.data);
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

const adhocItemSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Item name is required'),
  defaultCost: z.coerce.number().min(0, 'Default cost must be a positive number'),
  stock: z.coerce.number().int().min(0, 'Stock must be non-negative').optional(),
});

export type AdhocItemFormState = {
  message: string;
  errors?: z.ZodIssue[];
};

export async function getNextAdhocItemId(): Promise<string> {
    const items = await getAdhocItems();
    const prefix = 'ADHOC-';
    if (!items || items.length === 0) {
        return `${prefix}1`;
    }
    const ids = items.map(p => parseInt(p.id.replace(prefix, ''), 10)).filter(num => !isNaN(num));

    if (ids.length === 0) {
        return `${prefix}1`;
    }
    const lastNumber = Math.max(...ids);
    return `${prefix}${lastNumber + 1}`;
}


export async function createAdhocItem(
  prevState: AdhocItemFormState,
  formData: FormData
): Promise<AdhocItemFormState> {
  const validatedFields = adhocItemSchema.safeParse({
    id: formData.get('id'),
    name: formData.get('name'),
    defaultCost: formData.get('defaultCost'),
    stock: formData.get('stock') || 0,
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to create ad-hoc item.',
      errors: validatedFields.error.issues,
    };
  }
  try {
    await createDbAdhocItem(validatedFields.data);
    revalidatePath('/settings/preferences/purchase');
    return { message: 'Ad-hoc item created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create ad-hoc item.' };
  }
}

export async function updateAdhocItem(
  prevState: AdhocItemFormState,
  formData: FormData
): Promise<AdhocItemFormState> {
  const validatedFields = adhocItemSchema.safeParse({
    id: formData.get('id'),
    name: formData.get('name'),
    defaultCost: formData.get('defaultCost'),
    stock: formData.get('stock') || 0,
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to update ad-hoc item.',
      errors: validatedFields.error.issues,
    };
  }

  try {
    await updateDbAdhocItem(validatedFields.data);
    revalidatePath('/settings/preferences/purchase');
    return { message: 'Ad-hoc item updated successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to update ad-hoc item.' };
  }
}

export async function deleteAdhocItem(itemId: string): Promise<{ message: string }> {
    try {
        await deleteDbAdhocItem(itemId);
        revalidatePath('/settings/preferences/purchase');
        return { message: 'Ad-hoc item deleted successfully.' };
    } catch (error: any) {
        return { message: `Failed to delete item: ${error.message}` };
    }
}
