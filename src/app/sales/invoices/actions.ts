
'use server';

import { z } from 'zod';
import { getInvoices, createInvoice, getSalesOrderById, createJournal, getAccounts, updateAccountBalance, getAppSettings } from '@/lib/db';
import { getNextJournalId } from '@/app/accounting/journals/actions';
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

async function createJournalEntryForInvoice(invoice: Invoice) {
    const journalId = await getNextJournalId();
    const settings = await getAppSettings();

    const accountsReceivableId = settings.accountingSettings?.defaultAccountsReceivableId || 'CU-ASS-1002';
    const salesRevenueId = settings.accountingSettings?.defaultSalesRevenueId || 'INC-4001';

    const journalEntries = [
        { accountId: accountsReceivableId, debit: invoice.totalAmount }, // Debit Accounts Receivable
        { accountId: salesRevenueId, credit: invoice.totalAmount }, // Credit Sales Revenue
    ];

    await createJournal({
        id: journalId,
        date: invoice.invoiceDate,
        notes: `Invoice #${invoice.id} for Sales Order #${invoice.salesOrderId}`,
        entries: journalEntries,
    });

    const accounts = await getAccounts();
    for (const entry of journalEntries) {
        const account = accounts.find(a => a.id === entry.accountId);
        if (account) {
            const debit = entry.debit || 0;
            const credit = entry.credit || 0;
            let newBalance = account.balance;
            if (['Fixed Assets', 'Current Assets', 'Expense'].includes(account.type)) {
                newBalance += debit - credit;
            } else {
                newBalance += credit - debit;
            }
            await updateAccountBalance(account.id, newBalance);
        }
    }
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
        status: 'sent', // Changed from draft to sent
        customer: salesOrder.customer,
        invoiceDate: format(invoiceDate, 'yyyy-MM-dd'),
        dueDate: format(dueDate, 'yyyy-MM-dd'),
    };

    await createInvoice(newInvoice);
    await createJournalEntryForInvoice(newInvoice);
    
    revalidatePath('/sales/invoices');
    revalidatePath(`/sales/sales-orders/${salesOrderId}`);
    revalidatePath('/sales/sales-orders');
    revalidatePath('/accounting/sales');
    revalidatePath('/accounting/journals');
    revalidatePath('/accounting/chart-of-accounts');
    revalidatePath('/accounting/assets');

    return { invoiceId: newInvoiceId, message: 'Invoice created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create Invoice.' };
  }
}
