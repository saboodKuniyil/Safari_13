
'use server';

import { z } from 'zod';
import { createDespatch as createDbDespatch, getDespatches, getProducts, updateProductStock, getAdhocItems, updateAdhocItem } from '@/lib/db';
import { revalidatePath } from 'next/cache';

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
    const { items } = validatedFields.data;

    // Start transaction: Create despatch and update stock
    await createDbDespatch({
        id: validatedFields.data.id,
        taskId: validatedFields.data.taskId,
        items: validatedFields.data.items,
        despatchDate: validatedFields.data.despatchDate,
        notes: validatedFields.data.notes,
        totalCost: validatedFields.data.totalCost,
    });
    
    // Update stock levels
    const allProducts = await getProducts();
    const allAdhocItems = await getAdhocItems();

    for (const item of items) {
        // Check if it's a regular product
        const product = allProducts.find(p => p.id === item.productId);
        if (product) {
            const newStock = product.stock - item.quantity;
            await updateProductStock(product.id, newStock);
        } else {
            // Check if it's a consumable/ad-hoc item
            const adhocItem = allAdhocItems.find(a => a.id === item.productId);
            if (adhocItem) {
                const newStock = (adhocItem.stock || 0) - item.quantity;
                await updateAdhocItem({ ...adhocItem, stock: newStock });
            } else {
                 console.warn(`Product or Item with ID ${item.productId} not found. Could not update stock.`);
            }
        }
    }


    revalidatePath('/store/despatches');
    revalidatePath('/purchase/products'); // Revalidate products page to show updated stock
    revalidatePath('/settings/preferences/purchase'); // Revalidate adhoc items
    revalidatePath(`/project-management/tasks/${validatedFields.data.taskId}`); // Revalidate task detail view
    return { message: 'Despatch created and stock updated successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    // TODO: In a real app, you would implement a transaction rollback here
    return { message: 'Failed to create despatch.' };
  }
}
