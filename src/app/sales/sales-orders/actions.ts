
'use server';

import { z } from 'zod';
import { 
    getQuotationById, 
    updateQuotation, 
    createSalesOrder, 
    getSalesOrders, 
    getSalesOrderById, 
    updateSalesOrder as updateDbSalesOrder,
    deleteSalesOrder as deleteDbSalesOrder,
    getCustomers,
    getInvoices,
} from '@/lib/db';
import { revalidatePath } from 'next/cache';
import type { SalesOrder, SalesOrderItem } from '@/lib/db';
import { redirect } from 'next/navigation';

export async function getNextSalesOrderId(): Promise<string> {
    const salesOrders = await getSalesOrders();
    const prefix = 'SO-';
    if (salesOrders.length === 0) {
        return `${prefix}1001`;
    }
    const soIds = salesOrders
      .map(p => p.id)
      .filter(id => id.startsWith(prefix))
      .map(id => parseInt(id.replace(prefix, ''), 10))
      .filter(num => !isNaN(num));

    if (soIds.length === 0) {
        return `${prefix}1001`;
    }

    const lastNumber = Math.max(...soIds);
    const nextNumber = lastNumber + 1;
    return `SO-${nextNumber}`;
}

export async function createSalesOrderFromQuotation(
  quotationId: string
): Promise<{ salesOrderId?: string; message: string; success: boolean }> {
  try {
    const quotation = await getQuotationById(quotationId);

    if (!quotation) {
      return { message: 'Quotation not found.', success: false };
    }
    
    if (quotation.status !== 'approved') {
        return { message: 'Only approved quotations can be converted to sales orders.', success: false };
    }

    const newSalesOrderId = await getNextSalesOrderId();

    const newSalesOrder: SalesOrder = {
        id: newSalesOrderId,
        quotationId: quotation.id,
        title: quotation.title,
        items: quotation.items.map(item => ({...item, total: item.quantity * item.rate})),
        totalCost: quotation.totalCost,
        status: 'open',
        customer: quotation.customer,
        createdDate: new Date().toISOString().split('T')[0],
        orderDate: new Date().toISOString().split('T')[0],
        completionDate: undefined,
    };

    await createSalesOrder(newSalesOrder);
    
    // Update quotation status
    await updateQuotation({ ...quotation, status: 'converted' });

    revalidatePath('/sales/sales-orders');
    revalidatePath(`/sales/quotations/${quotationId}`);
    revalidatePath('/sales/estimations');

    return { salesOrderId: newSalesOrderId, message: 'Sales Order created successfully.', success: true };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create Sales Order.', success: false };
  }
}

export async function updateSalesOrderStatus(
    salesOrderId: string,
    status: SalesOrder['status'],
    completionDate?: string | null,
): Promise<{ message: string }> {
    try {
        const salesOrder = await getSalesOrderById(salesOrderId);
        if (!salesOrder) {
            return { message: 'Sales Order not found.' };
        }
        
        const updatedSalesOrder: SalesOrder = {
            ...salesOrder,
            status,
            completionDate: completionDate === null ? undefined : (completionDate || salesOrder.completionDate),
        };

        await updateDbSalesOrder(updatedSalesOrder);
        revalidatePath(`/sales/sales-orders/${salesOrderId}`);
        revalidatePath('/sales/sales-orders');

        return { message: `Sales Order status updated to ${status}.` };
    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to update Sales Order status.' };
    }
}


export async function deleteSalesOrderAction(salesOrderId: string): Promise<{ message: string }> {
    try {
        const salesOrder = await getSalesOrderById(salesOrderId);
        if (!salesOrder) {
            return { message: 'Sales Order not found.' };
        }

        const invoices = await getInvoices();
        const isReferencedInInvoice = invoices.some(inv => inv.salesOrderId === salesOrderId);
        if (isReferencedInInvoice) {
            return { message: 'Cannot delete. This Sales Order is linked to one or more invoices.' };
        }
        
        const isTaskCreated = salesOrder.items.some(item => item.isTaskCreated);
        if (isTaskCreated) {
            return { message: 'Cannot delete. This Sales Order is linked to one or more project tasks.' };
        }
        
        if (salesOrder.quotationId && salesOrder.quotationId !== 'N/A') {
            const quotation = await getQuotationById(salesOrder.quotationId);
            if (quotation && quotation.status === 'converted') {
                await updateQuotation({ ...quotation, status: 'approved' });
            }
        }
        
        await deleteDbSalesOrder(salesOrderId);
        
        revalidatePath('/sales/sales-orders');
        revalidatePath('/sales/quotations');
    } catch (error) {
        console.error('Database error:', error);
        return { message: 'Failed to delete sales order.' };
    }
    redirect('/sales/sales-orders');
}

const salesOrderItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  title: z.string(),
  description: z.string().optional(),
  quantity: z.coerce.number().min(0.001, "Quantity must be positive"),
  rate: z.coerce.number().min(0, "Rate must be non-negative"),
  total: z.coerce.number(),
  type: z.enum(['product', 'adhoc']),
});

const createManualSOSchema = z.object({
  id: z.string(),
  title: z.string().min(1, 'Title is required'),
  customerId: z.string().min(1, 'Customer is required'),
  orderDate: z.string(),
  completionDate: z.string().optional(),
  items: z.string()
    .min(1, 'At least one item is required')
    .transform(val => JSON.parse(val))
    .pipe(z.array(salesOrderItemSchema).min(1, 'At least one item is required')),
  totalCost: z.coerce.number(),
});


export type ManualSOFormState = {
  message: string;
  salesOrderId?: string;
  errors?: {
    id?: string[];
    title?: string[];
    customerId?: string[];
    items?: string[];
  };
};

export async function createManualSalesOrder(
  prevState: ManualSOFormState,
  formData: FormData
): Promise<ManualSOFormState> {
    const validatedFields = createManualSOSchema.safeParse({
        id: formData.get('id'),
        title: formData.get('title'),
        customerId: formData.get('customerId'),
        orderDate: formData.get('orderDate'),
        completionDate: formData.get('completionDate'),
        items: formData.get('items'),
        totalCost: formData.get('totalCost'),
    });

    if (!validatedFields.success) {
        return { message: 'Failed to create sales order.', errors: validatedFields.error.flatten().fieldErrors };
    }

    try {
        const { id, title, customerId, items, totalCost, orderDate, completionDate } = validatedFields.data;
        const allCustomers = await getCustomers();
        const customer = allCustomers.find(c => c.id === customerId);

        if (!customer) {
            return { message: 'Customer not found.' };
        }

        const newSalesOrder: SalesOrder = {
            id,
            title,
            customer: customer.displayName || customer.name,
            items,
            totalCost,
            orderDate,
            completionDate: completionDate || undefined,
            status: 'open',
            quotationId: 'N/A',
            createdDate: new Date().toISOString().split('T')[0],
        };

        await createSalesOrder(newSalesOrder);

        revalidatePath('/sales/sales-orders');
        return { message: 'Sales Order created successfully.', salesOrderId: id };

    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to create sales order.' };
    }
}
