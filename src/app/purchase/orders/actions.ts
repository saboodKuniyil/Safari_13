

'use server';

import { z } from 'zod';
import { 
    createPurchaseOrder as createDbPurchaseOrder, 
    getPurchaseOrders,
    updatePurchaseOrder as updateDbPurchaseOrder,
    deletePurchaseOrder as deleteDbPurchaseOrder,
    getBills,
} from '@/lib/db';
import { revalidatePath } from 'next/cache';
import type { PurchaseOrderItem, PurchaseOrder } from '@/lib/db';
import { redirect } from 'next/navigation';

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
  status: z.enum(['draft', 'approved', 'ordered', 'partially-received', 'received', 'canceled']),
  notes: z.string().optional(),
});

export type PurchaseOrderFormState = {
  message: string;
  errors?: z.ZodIssue[];
  purchaseOrderId?: string;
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
    return { message: 'Purchase Order created successfully.', purchaseOrderId: validatedFields.data.id };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create purchase order.' };
  }
}

export async function updatePurchaseOrder(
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
      message: 'Failed to update purchase order. Please check the fields.',
      errors: validatedFields.error.issues,
    };
  }

  try {
    await updateDbPurchaseOrder(validatedFields.data);
    revalidatePath('/purchase/orders');
    revalidatePath(`/purchase/orders/${validatedFields.data.id}`);
    return { message: 'Purchase Order updated successfully.', purchaseOrderId: validatedFields.data.id };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to update purchase order.' };
  }
}

export async function deletePurchaseOrderAction(orderId: string): Promise<{ message: string }> {
    try {
        const bills = await getBills();
        const isPoConnected = bills.some(bill => bill.purchaseOrderId === orderId);

        if (isPoConnected) {
            return { message: 'Cannot delete purchase order. It is connected to one or more bills.' };
        }

        await deleteDbPurchaseOrder(orderId);
        revalidatePath('/purchase/orders');
    } catch (error: any) {
        console.error('Database Error:', error);
        return { message: `Failed to delete purchase order: ${error.message}` };
    }
    redirect('/purchase/orders');
}

export async function updatePurchaseOrderStatus(
  orderId: string,
  status: PurchaseOrder['status']
): Promise<{ message: string }> {
  try {
    const orders = await getPurchaseOrders();
    const order = orders.find(o => o.id === orderId);
    if (!order) {
      return { message: 'Purchase Order not found.' };
    }
    await updateDbPurchaseOrder({ ...order, status });
    revalidatePath('/purchase/orders');
    revalidatePath(`/purchase/orders/${orderId}`);
    return { message: 'Purchase Order status updated successfully.' };
  } catch (error: any) {
    return { message: `Failed to update status: ${error.message}` };
  }
}
