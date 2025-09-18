
'use server';

import { z } from 'zod';
import { getInvoices, createInvoice, getSalesOrderById, updateSalesOrder } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import { addDays, format } from 'date-fns';
import type { Invoice } from '@/lib/db';

export async function getNextInvoiceId(): Promise<string> {
    const invoices = await getInvoices();
    const prefix = 'INV-';
    if (invoices.length === 0) {
        return `${prefix}1001`;
    }
    const invIds = invoices
      .map(p => p.id)
      .filter(id => id.startsWith(prefix))
      .map(id => parseInt(id.replace(prefix, ''), 10))
      .filter(num => !isNaN(num));

    if (invIds.length === 0) {
        return `${prefix}1001`;
    }

    const lastNumber = Math.max(...invIds);
    const nextNumber = lastNumber + 1;
    return `${prefix}${nextNumber}`;
}

export async function createInvoiceFromSalesOrder(
  salesOrderId: string
): Promise<{ invoiceId?: string; message?: string }> {
  try {
    const salesOrder = await getSalesOrderById(salesOrderId);

    if (!salesOrder) {
      return { message: 'Sales Order not found.' };
    }
    
    if (salesOrder.status !== 'fulfilled') {
        return { message: 'Only fulfilled sales orders can be invoiced.' };
    }

    const newInvoiceId = await getNextInvoiceId();
    const invoiceDate = new Date();
    const dueDate = addDays(invoiceDate, 30); // Assuming 30-day payment term

    const newInvoice: Invoice = {
        id: newInvoiceId,
        salesOrderId: salesOrder.id,
        title: salesOrder.title,
        items: salesOrder.items,
        totalAmount: salesOrder.totalCost,
        status: 'draft',
        customer: salesOrder.customer,
        invoiceDate: format(invoiceDate, 'yyyy-MM-dd'),
        dueDate: format(dueDate, 'yyyy-MM-dd'),
    };

    await createInvoice(newInvoice);
    
    // Optional: Update sales order status to 'invoiced' if such a status exists
    // For now, we will just revalidate
    
    revalidatePath('/sales/invoices');
    revalidatePath(`/sales/sales-orders/${salesOrderId}`);
    revalidatePath('/sales/sales-orders');
    revalidatePath('/accounting/sales');

    return { invoiceId: newInvoiceId, message: 'Invoice created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create Invoice.' };
  }
}

    