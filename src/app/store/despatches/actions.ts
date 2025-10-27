
'use server';

import { z } from 'zod';
import { 
    createDespatch as createDbDespatch, 
    getDespatches, 
    getProducts, 
    updateProductStock, 
    getAdhocItems, 
    updateAdhocItem,
    updateDespatch as updateDbDespatch,
    deleteDespatch as deleteDbDespatch,
    getProductCategories,
} from '@/lib/db';
import { revalidatePath } from 'next/cache';
import type { Despatch, DespatchItem } from '@/lib/db';

const despatchItemSchema = z.object({
  productId: z.string(),
  quantity: z.coerce.number().min(0.001, "Quantity must be positive"),
  cost: z.coerce.number().min(0, "Cost must be a positive number"),
  name: z.string(),
});

const despatchSchema = z.object({
  id: z.string(),
  taskId: z.string().min(1, 'Task is required'),
  items: z.string()
    .min(1, 'At least one item is required')
    .transform(val => JSON.parse(val))
    .pipe(z.array(despatchItemSchema).min(1, 'At least one item is required')),
  despatchDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  notes: z.string().optional(),
  totalCost: z.coerce.number(),
});

export type DespatchFormState = {
  message: string;
  errors?: {
    id?: string[];
    taskId?: string[];
    items?: string[];
    despatchDate?: string[];
    notes?: string[];
  };
};

export async function getNextDespatchId(): Promise<string> {
    const despatches = await getDespatches();
    const prefix = 'DES-';
    if (despatches.length === 0) {
        return `${prefix}1001`;
    }
    const despatchIds = despatches
      .map(p => p.id)
      .filter(id => id.startsWith(prefix))
      .map(id => parseInt(id.replace(prefix, ''), 10))
      .filter(num => !isNaN(num));

    if (despatchIds.length === 0) {
        return `${prefix}1001`;
    }

    const lastNumber = Math.max(...despatchIds);
    const nextNumber = lastNumber + 1;
    return `${prefix}${nextNumber}`;
}

async function applyStockUpdates(items: DespatchItem[], operation: 'add' | 'subtract') {
    const allProducts = await getProducts();
    const allAdhocItems = await getAdhocItems();
    const productCategories = await getProductCategories();

    for (const item of items) {
        const product = allProducts.find(p => p.id === item.productId);
        if (product) {
            const change = operation === 'add' ? -item.quantity : item.quantity;
            const newStock = (product.stock || 0) + change;
            await updateProductStock(product.id, newStock);
        } else if (item.productId.startsWith('misc-cat-')) {
            // This is a consumable group despatch
            const categoryName = item.productId.replace('misc-cat-', '').replace(/-/g, ' ');
            const mainCategory = productCategories.find(c => c.name.toLowerCase() === categoryName.toLowerCase() && c.productType === 'Consumables');
            
            if (mainCategory && mainCategory.subcategories.length > 0) {
                const subcategoryValues: { name: string, totalValue: number }[] = mainCategory.subcategories.map(sub => {
                    const productsInSub = allProducts.filter(p => p.category === mainCategory.name && p.subcategory === sub.name);
                    const totalValue = productsInSub.reduce((acc, p) => acc + (p.stock * p.purchasePrice), 0);
                    return { name: sub.name, totalValue };
                });

                const groupTotalValue = subcategoryValues.reduce((acc, s) => acc + s.totalValue, 0);
                if (groupTotalValue === 0) {
                     console.warn(`Cannot reduce stock for ${mainCategory.name}: total stock value is zero.`);
                     continue;
                }

                for (const subcategory of subcategoryValues) {
                    if (subcategory.totalValue === 0) continue;
                    const proportionOfTotalCost = (item.cost / groupTotalValue) * subcategory.totalValue;

                    const productsInSubcategory = allProducts.filter(p => 
                        p.category === mainCategory.name && p.subcategory === subcategory.name
                    );

                    for (const product of productsInSubcategory) {
                         if (product.purchasePrice > 0) {
                            const productProportionOfSub = (product.stock * product.purchasePrice) / subcategory.totalValue;
                            const costToReduceForProduct = proportionOfTotalCost * productProportionOfSub;
                            const quantityToReduce = costToReduceForProduct / product.purchasePrice;
                            
                            const change = operation === 'add' ? -quantityToReduce : quantityToReduce;
                            const newStock = (product.stock || 0) + change;
                            await updateProductStock(product.id, newStock);
                        }
                    }
                }
            }
        } else {
            const adhocItem = allAdhocItems.find(a => a.id === item.productId);
            if (adhocItem) {
                const change = operation === 'add' ? -item.quantity : item.quantity;
                const newStock = (adhocItem.stock || 0) + change;
                await updateAdhocItem({ ...adhocItem, stock: newStock });
            } else {
                 console.warn(`Product or Item with ID ${item.productId} not found. Could not update stock.`);
            }
        }
    }
}


export async function createDespatch(
  prevState: DespatchFormState,
  formData: FormData
): Promise<DespatchFormState> {

  const validatedFields = despatchSchema.safeParse({
    id: formData.get('id'),
    taskId: formData.get('taskId'),
    items: formData.get('items'),
    despatchDate: formData.get('despatchDate'),
    notes: formData.get('notes'),
    totalCost: formData.get('totalCost'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to create despatch.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }
  
  try {
    const allProducts = await getProducts();
    const itemsWithCorrectCost = validatedFields.data.items.map(item => {
        if (!item.productId.startsWith('misc-cat-')) {
            const product = allProducts.find(p => p.id === item.productId);
            return { ...item, cost: product?.purchasePrice ?? item.cost };
        }
        return item;
    });

    const totalCost = itemsWithCorrectCost.reduce((sum, item) => sum + (item.quantity * item.cost), 0);

    const dataToSave: Despatch = {
        id: validatedFields.data.id,
        taskId: validatedFields.data.taskId,
        items: itemsWithCorrectCost,
        despatchDate: validatedFields.data.despatchDate,
        notes: validatedFields.data.notes,
        totalCost: totalCost,
    };
    
    await createDbDespatch(dataToSave);
    await applyStockUpdates(dataToSave.items, 'add');


    revalidatePath('/store/despatches');
    revalidatePath('/purchase/products');
    revalidatePath('/settings/preferences/purchase');
    revalidatePath(`/project-management/tasks/${validatedFields.data.taskId}`);
    return { message: 'Despatch created and stock updated successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create despatch.' };
  }
}

export async function updateDespatch(
  prevState: DespatchFormState,
  formData: FormData
): Promise<DespatchFormState> {
  const validatedFields = despatchSchema.safeParse({
    id: formData.get('id'),
    taskId: formData.get('taskId'),
    items: formData.get('items'),
    despatchDate: formData.get('despatchDate'),
    notes: formData.get('notes'),
    totalCost: formData.get('totalCost'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to update despatch.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }
  
  try {
    const allDespatches = await getDespatches();
    const originalDespatch = allDespatches.find(d => d.id === validatedFields.data.id);
    if (!originalDespatch) {
        return { message: 'Original despatch not found.' };
    }

    // Reverse old stock changes
    await applyStockUpdates(originalDespatch.items, 'subtract');

    const allProducts = await getProducts();
    const itemsWithCorrectCost = validatedFields.data.items.map(item => {
        if (!item.productId.startsWith('misc-cat-')) {
            const product = allProducts.find(p => p.id === item.productId);
            return { ...item, cost: product?.purchasePrice ?? item.cost };
        }
        return item;
    });
    
    const totalCost = itemsWithCorrectCost.reduce((sum, item) => sum + (item.quantity * item.cost), 0);

    const dataToSave: Despatch = {
        ...validatedFields.data,
        items: itemsWithCorrectCost,
        totalCost: totalCost,
    };
    
    await updateDbDespatch(dataToSave);
    
    // Apply new stock changes
    await applyStockUpdates(dataToSave.items, 'add');

    revalidatePath('/store/despatches');
    revalidatePath('/purchase/products');
    revalidatePath('/settings/preferences/purchase');
    revalidatePath(`/project-management/tasks/${validatedFields.data.taskId}`);
    return { message: 'Despatch updated and stock adjusted successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to update despatch.' };
  }
}

export async function deleteDespatchAction(despatchId: string): Promise<{ success: boolean; message: string }> {
  try {
    const allDespatches = await getDespatches();
    const despatchToDelete = allDespatches.find(d => d.id === despatchId);
    if (!despatchToDelete) {
      return { success: false, message: 'Despatch not found.' };
    }

    // Reverse stock changes
    await applyStockUpdates(despatchToDelete.items, 'subtract');

    // Delete the despatch record
    await deleteDbDespatch(despatchId);

    revalidatePath('/store/despatches');
    revalidatePath('/purchase/products');
    revalidatePath('/settings/preferences/purchase');
    if (despatchToDelete.taskId) {
        revalidatePath(`/project-management/tasks/${despatchToDelete.taskId}`);
    }
    return { success: true, message: 'Despatch deleted and stock restored.' };
  } catch (error) {
    console.error("Delete Despatch Error:", error);
    return { success: false, message: 'Failed to delete despatch.' };
  }
}
