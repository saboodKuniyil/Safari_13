
'use server';

import { z } from 'zod';
import { createDespatch as createDbDespatch, getDespatches, getProducts, updateProductStock } from '@/lib/db';
import { revalidatePath } from 'next/cache';

const MISC_STOCK_POOL_ID = 'RM_MISC_0001';
const MISC_STOCK_REDUCTION_PERCENTAGE = 0.01; // 1% of cost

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
    let miscStockReduction = 0;

    for (const item of items) {
        const product = allProducts.find(p => p.id === item.productId);
        if (product) {
            // Check if the product is in the "Miscellaneous" category
            if (product.category === 'Miscellaneous') {
                 miscStockReduction += item.cost * item.quantity * MISC_STOCK_REDUCTION_PERCENTAGE;
            } else {
                const newStock = product.stock - item.quantity;
                await updateProductStock(product.id, newStock);
            }
        } else {
            console.warn(`Product with ID ${item.productId} not found. Could not update stock.`);
        }
    }

    if (miscStockReduction > 0) {
        const miscStockPool = allProducts.find(p => p.id === MISC_STOCK_POOL_ID);
        if (miscStockPool) {
            const newMiscStock = miscStockPool.stock - miscStockReduction;
            await updateProductStock(MISC_STOCK_POOL_ID, newMiscStock);
        } else {
             console.warn(`Miscellaneous stock pool product (ID: ${MISC_STOCK_POOL_ID}) not found. Could not update shared stock.`);
        }
    }


    revalidatePath('/store/despatches');
    revalidatePath('/purchase/products'); // Revalidate products page to show updated stock
    revalidatePath(`/project-management/tasks/${validatedFields.data.taskId}`); // Revalidate task detail view
    return { message: 'Despatch created and stock updated successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    // TODO: In a real app, you would implement a transaction rollback here
    return { message: 'Failed to create despatch.' };
  }
}
