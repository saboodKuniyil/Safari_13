
'use server';

import { z } from 'zod';
import { getInvoices, createInvoice, getSalesOrderById, createJournal, getAccounts, updateAccountBalance, getAppSettings } from '@/lib/db';
import { getNextJournalId } from '@/app/accounting/journals/actions';
import { revalidatePath } from 'next/cache';
import { addDays, format } from 'date-fns';
import type { Invoice, InvoiceItem } from '@/lib/db';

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
        notes: `Invoice #${invoice.id} for ${invoice.customer}`,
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
        items: salesOrder.items.map(item => ({...item, id: item.id || `item-${Date.now()}`})),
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

    return { invoiceId: newInvoiceId, message: 'Invoice created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create Invoice.' };
  }
}

const invoiceItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  quantity: z.coerce.number().min(0.001, "Quantity must be positive"),
  rate: z.coerce.number().min(0, "Rate must be non-negative"),
  type: z.enum(['product', 'adhoc']),
});

const createManualInvoiceSchema = z.object({
  id: z.string(),
  title: z.string().min(1, 'Title is required'),
  customerId: z.string().min(1, 'Customer is required'),
  invoiceDate: z.string(),
  dueDate: z.string(),
  items: z.string()
    .min(1, 'At least one item is required')
    .transform(val => JSON.parse(val))
    .pipe(z.array(invoiceItemSchema).min(1, 'At least one item is required')),
  totalAmount: z.coerce.number(),
});

export type ManualInvoiceFormState = {
  message: string;
  invoiceId?: string;
  errors?: {
    id?: string[];
    title?: string[];
    customerId?: string[];
    items?: string[];
  };
};

export async function createManualInvoice(
  prevState: ManualInvoiceFormState,
  formData: FormData
): Promise<ManualInvoiceFormState> {
    const validatedFields = createManualInvoiceSchema.safeParse({
        id: formData.get('id'),
        title: formData.get('title'),
        customerId: formData.get('customerId'),
        invoiceDate: formData.get('invoiceDate'),
        dueDate: formData.get('dueDate'),
        items: formData.get('items'),
        totalAmount: formData.get('totalAmount'),
    });

    if (!validatedFields.success) {
        return { message: 'Failed to create invoice.', errors: validatedFields.error.flatten().fieldErrors };
    }

    try {
        const { id, title, customerId, items, totalAmount, invoiceDate, dueDate } = validatedFields.data;
        const customers = await getCustomers();
        const customer = customers.find(c => c.id === customerId);

        if (!customer) {
            return { message: 'Customer not found.' };
        }

        const newInvoice: Invoice = {
            id,
            title,
            customer: customer.name,
            items,
            totalAmount,
            invoiceDate,
            dueDate,
            status: 'sent',
        };

        await createInvoice(newInvoice);
        await createJournalEntryForInvoice(newInvoice);

        revalidatePath('/sales/invoices');
        revalidatePath('/accounting/journals');
        revalidatePath('/accounting/chart-of-accounts');

        return { message: 'Invoice created successfully.', invoiceId: id };

    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to create invoice.' };
    }
}
async function getCustomers(): Promise<any[]> {
  const db = await readDb();
  return db.crm.customers;
}
async function readDb(): Promise<any> {
    const data = await import('@/lib/db.json');
    return data;
}
