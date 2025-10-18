

'use server';

import { z } from 'zod';
import { createPurchaseOrder as createDbPurchaseOrder, getPurchaseOrders } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import type { PurchaseOrderItem } from '@/lib/db';

const purchaseOrderItemSchema = z.object({
  productId: z.string().min(1, "Product is required"),
  name: z.string(),
  quantity: z.coerce.number().min(0.01, "Quantity must be positive"),
  unitPrice: z.coerce.number().min(0, "Unit price must be non-negative"),
  unit: z.string(),
});

const purchaseOrderSchema = z.object({
  id: z.string(),
  vendorId: z.string().min(1, 'Vendor is required'),
  orderDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  expectedDeliveryDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  items: z.array(purchaseOrderItemSchema).min(1, 'At least one item is required'),
  totalAmount: z.coerce.number(),
  status: z.enum(['draft', 'ordered', 'partially-received', 'received', 'canceled']),
  notes: z.string().optional(),
});

export type PurchaseOrderFormState = {
  message: string;
  errors?: z.ZodIssue[];
};

export async function getNextPurchaseOrderId(): Promise<string> {
    const purchaseOrders = await getPurchaseOrders();
    const prefix = 'PO-';
    if (!purchaseOrders || purchaseOrders.length === 0) {
        return `${prefix}1001`;
    }
    const orderIds = purchaseOrders
      .map(p => p.id)
      .filter(id => id.startsWith(prefix))
      .map(id => parseInt(id.replace(prefix, ''), 10))
      .filter(num => !isNaN(num));

    if (orderIds.length === 0) {
        return `${prefix}1001`;
    }

    const lastNumber = Math.max(...orderIds);
    const nextNumber = lastNumber + 1;
    return `${prefix}${nextNumber}`;
}

export async function createPurchaseOrder(
  prevState: PurchaseOrderFormState,
  formData: FormData
): Promise<PurchaseOrderFormState> {
    
  const rawData = {
    id: formData.get('id'),
    vendorId: formData.get('vendorId'),
    orderDate: formData.get('orderDate'),
    expectedDeliveryDate: formData.get('expectedDeliveryDate'),
    items: JSON.parse(formData.get('items') as string || '[]'),
    totalAmount: formData.get('totalAmount'),
    status: formData.get('status') || 'draft',
    notes: formData.get('notes'),
  };

  const validatedFields = purchaseOrderSchema.safeParse(rawData);
  
  if (!validatedFields.success) {
    return {
      message: 'Failed to create purchase order. Please check the fields.',
      errors: validatedFields.error.issues,
    };
  }
  
  try {
    await createDbPurchaseOrder(validatedFields.data);

    revalidatePath('/purchase/orders');
    return { message: 'Purchase Order created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create purchase order.' };
  }
}
