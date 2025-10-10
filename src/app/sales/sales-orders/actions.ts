

'use server';

import { z } from 'zod';
import { getQuotationById, updateQuotation, createSalesOrder, getSalesOrders, getSalesOrderById, updateSalesOrder as updateDbSalesOrder, deleteSalesOrder as deleteDbSalesOrder } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import type { SalesOrder } from '@/lib/db';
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
    return `${prefix}${nextNumber}`;
}

export async function createSalesOrderFromQuotation(
  quotationId: string
): Promise<{ salesOrderId?: string; message?: string }> {
  try {
    const quotation = await getQuotationById(quotationId);

    if (!quotation) {
      return { message: 'Quotation not found.' };
    }
    
    if (quotation.status !== 'approved') {
        return { message: 'Only approved quotations can be converted to sales orders.' };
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
    revalidatePath('/sales/quotations');

    return { salesOrderId: newSalesOrderId, message: 'Sales Order created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create Sales Order.' };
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
        await deleteDbSalesOrder(salesOrderId);
        revalidatePath('/sales/sales-orders');
    } catch (error) {
        console.error('Database error:', error);
        return { message: 'Failed to delete sales order.' };
    }
    // This will be caught by the try-catch block but will still work as expected.
    redirect('/sales/sales-orders');
}
