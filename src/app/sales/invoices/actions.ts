

'use server';

import { z } from 'zod';
import { 
    getInvoices, 
    createInvoice as createDbInvoice, 
    updateInvoice as updateDbInvoice,
    deleteInvoice as deleteDbInvoice,
    getSalesOrderById, 
    updateSalesOrder,
    createJournal, 
    getAccounts, 
    updateAccountBalance, 
    getAppSettings, 
    getCustomers,
    getJournalByNote,
    getJournals,
    deleteJournal,
    getProducts,
    updateProductStock,
} from '@/lib/db';
import { getNextJournalId } from '@/app/accounting/journals/actions';
import { revalidatePath } from 'next/cache';
import { addDays, format } from 'date-fns';
import type { Invoice, InvoiceItem, Journal, JournalEntry, SalesOrderItem } from '@/lib/db';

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

async function createJournalEntriesForInvoice(invoice: Invoice, customerId: string) {
    const settings = await getAppSettings();
    const allProducts = await getProducts();
    const accounts = await getAccounts();

    // --- 1. Sales Revenue Journal ---
    const salesJournalId = await getNextJournalId();
    const accountsReceivableId = settings.accountingSettings?.defaultAccountsReceivableId || 'CU-ASS-1002';
    const salesRevenueId = settings.accountingSettings?.defaultSalesRevenueId || 'INC-4001';

    const salesJournalEntries = [
        { accountId: accountsReceivableId, debit: invoice.totalAmount },
        { accountId: salesRevenueId, credit: invoice.totalAmount },
    ];

    const salesJournal: Journal = {
        id: salesJournalId,
        date: invoice.invoiceDate,
        notes: `Invoice #${invoice.id} for ${invoice.customer} (customerId: ${customerId})`,
        entries: salesJournalEntries,
        type: 'sales',
        relatedDocumentId: invoice.id,
    };
    await createJournal(salesJournal);
    for (const entry of salesJournalEntries) {
        const account = accounts.find(a => a.id === entry.accountId);
        if (account) {
            const debit = entry.debit || 0;
            const credit = entry.credit || 0;
            let newBalance = account.balance;
            if (['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold', 'Inventory', 'Bank', 'Cash'].includes(account.type)) {
                newBalance += debit - credit;
            } else {
                newBalance += credit - debit;
            }
            await updateAccountBalance(account.id, newBalance);
        }
    }

    // --- 2. Cost of Goods Sold Journal & Stock Update ---
    let totalCostOfGoods = 0;
    for (const item of invoice.items) {
        const product = allProducts.find(p => p.id === item.id);
        if (product && product.type !== 'Service') { // Only for physical products
            totalCostOfGoods += (product.purchasePrice * item.quantity);
            // Update stock
            const newStock = product.stock - item.quantity;
            await updateProductStock(product.id, newStock);
        }
    }

    if (totalCostOfGoods > 0) {
        const cogsJournalId = await getNextJournalId();
        const cogsAccountId = accounts.find(a => a.type === 'Cost of Goods Sold')?.id || 'COGS-5001';
        const inventoryAccountId = 'CU-ASS-1003'; // Hardcoded Inventory Account ID

        const cogsJournalEntries = [
            { accountId: cogsAccountId, debit: totalCostOfGoods },
            { accountId: inventoryAccountId, credit: totalCostOfGoods },
        ];

        const cogsJournal: Journal = {
            id: cogsJournalId,
            date: invoice.invoiceDate,
            notes: `COGS for Invoice #${invoice.id}`,
            entries: cogsJournalEntries,
            type: 'sales', // Link to the same transaction type
            relatedDocumentId: invoice.id
        };
        await createJournal(cogsJournal);

        for (const entry of cogsJournalEntries) {
            const account = accounts.find(a => a.id === entry.accountId);
            if (account) {
                const debit = entry.debit || 0;
                const credit = entry.credit || 0;
                 let newBalance = account.balance;
                if (['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold', 'Inventory', 'Bank', 'Cash'].includes(account.type)) {
                    newBalance += debit - credit;
                } else {
                    newBalance += credit - debit;
                }
                await updateAccountBalance(account.id, newBalance);
            }
        }
    }
}


async function reverseJournalEntry(journalNote: string) {
    const journals = await getJournals();
    const originalJournal = journals.find(j => j.notes === journalNote);
    const cogsJournalNote = `COGS for ${journalNote.split(' for ')[0]}`;
    const originalCogsJournal = journals.find(j => j.notes === cogsJournalNote);

    const reversalTasks: Promise<any>[] = [];
    const accounts = await getAccounts();

    const reverseAndApply = async (journalToReverse: Journal) => {
        const reversedEntries: JournalEntry[] = journalToReverse.entries.map(entry => ({
            accountId: entry.accountId,
            debit: entry.credit || 0,
            credit: entry.debit || 0,
        }));
        
        for (const entry of reversedEntries) {
            const account = accounts.find(a => a.id === entry.accountId);
            if (account) {
                const debit = entry.debit || 0;
                const credit = entry.credit || 0;
                let newBalance = account.balance;
                if (['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold', 'Inventory', 'Bank', 'Cash'].includes(account.type)) {
                    newBalance += debit - credit;
                } else {
                    newBalance += credit - debit;
                }
                reversalTasks.push(updateAccountBalance(account.id, newBalance));
            }
        }
        reversalTasks.push(deleteJournal(journalToReverse.id));
    };

    if (originalJournal) {
        reversalTasks.push(reverseAndApply(originalJournal));
    }
    if (originalCogsJournal) {
        reversalTasks.push(reverseAndApply(originalCogsJournal));
        // Also reverse stock
        const invoiceId = originalJournal?.relatedDocumentId;
        if(invoiceId) {
            const invoice = await getInvoiceById(invoiceId);
            const allProducts = await getProducts();
            if (invoice) {
                for (const item of invoice.items) {
                    const product = allProducts.find(p => p.id === item.id);
                    if (product && product.type !== 'Service') {
                        const newStock = product.stock + item.quantity;
                        reversalTasks.push(updateProductStock(product.id, newStock));
                    }
                }
            }
        }
    }
    
    await Promise.all(reversalTasks);
}

export async function createInvoiceFromSalesOrder(
  salesOrderId: string,
  selectedItems: SalesOrderItem[]
): Promise<{ invoiceId?: string; message?: string }> {
  try {
    const salesOrder = await getSalesOrderById(salesOrderId);

    if (!salesOrder) {
      return { message: 'Sales Order not found.' };
    }
    
    if (salesOrder.status !== 'fulfilled' && salesOrder.status !== 'in-progress' && salesOrder.status !== 'open') {
        return { message: `Sales order has status "${salesOrder.status}" and cannot be invoiced.` };
    }

    const newInvoiceId = await getNextInvoiceId();
    const invoiceDate = new Date();
    const dueDate = addDays(invoiceDate, 30); // Assuming 30-day payment term
    
    const customers = await getCustomers();
    const customer = customers.find(c => c.name === salesOrder.customer || c.displayName === salesOrder.customer);
    if (!customer) {
      return { message: 'Customer not found for this Sales Order.' };
    }

    const totalAmount = selectedItems.reduce((acc, item) => acc + (item.rate * item.quantity), 0);

    const newInvoice: Invoice = {
        id: newInvoiceId,
        salesOrderId: salesOrder.id,
        title: salesOrder.title,
        items: selectedItems.map(item => ({
            id: item.id || `item-${Date.now()}`,
            name: item.name,
            title: item.title,
            description: item.description,
            quantity: item.quantity,
            rate: item.rate,
            total: item.quantity * item.rate,
            type: 'product',
        })),
        totalAmount,
        status: 'sent',
        customer: salesOrder.customer,
        invoiceDate: format(invoiceDate, 'yyyy-MM-dd'),
        dueDate: format(dueDate, 'yyyy-MM-dd'),
    };

    await createDbInvoice(newInvoice);
    await createJournalEntriesForInvoice(newInvoice, customer.id);
    
    // Update Sales Order status
    const allInvoicesForSO = (await getInvoices()).filter(inv => inv.salesOrderId === salesOrderId);
    const totalInvoicedQty = allInvoicesForSO.flatMap(inv => inv.items).reduce((acc, item) => {
        acc[item.id] = (acc[item.id] || 0) + item.quantity;
        return acc;
    }, {} as Record<string, number>);

    const allItemsInvoiced = salesOrder.items.every(soItem => (totalInvoicedQty[soItem.id] || 0) >= soItem.quantity);
    
    const newStatus = allItemsInvoiced ? 'fulfilled' : 'in-progress';

    if(salesOrder.status !== newStatus) {
        await updateSalesOrder({ ...salesOrder, status: newStatus });
    }

    revalidatePath('/sales/invoices');
    revalidatePath(`/sales/sales-orders/${salesOrderId}`);
    revalidatePath('/sales/sales-orders');
    revalidatePath('/accounting/sales');
    revalidatePath('/accounting/journals');
    revalidatePath('/accounting/chart-of-accounts');
    revalidatePath('/purchase/products'); // For stock update

    return { invoiceId: newInvoiceId, message: 'Invoice created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create Invoice.' };
  }
}

const invoiceItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  title: z.string(),
  description: z.string().optional(),
  quantity: z.coerce.number().min(0.001, "Quantity must be positive"),
  rate: z.coerce.number().min(0, "Rate must be non-negative"),
  total: z.coerce.number(),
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
        const allCustomers = await getCustomers();
        const customer = allCustomers.find(c => c.id === customerId);

        if (!customer) {
            return { message: 'Customer not found.' };
        }

        const newInvoice: Invoice = {
            id,
            title,
            customer: customer.displayName || customer.name,
            items,
            totalAmount,
            invoiceDate,
            dueDate,
            status: 'sent',
            salesOrderId: 'N/A'
        };

        await createDbInvoice(newInvoice);
        await createJournalEntriesForInvoice(newInvoice, customerId);

        revalidatePath('/sales/invoices');
        revalidatePath('/accounting/journals');
        revalidatePath('/accounting/chart-of-accounts');
        revalidatePath('/purchase/products');

        return { message: 'Invoice created successfully.', invoiceId: id };

    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to create invoice.' };
    }
}


const updateInvoiceSchema = z.object({
  id: z.string(),
  title: z.string().min(1, 'Title is required'),
  invoiceDate: z.string(),
  dueDate: z.string(),
  items: z.string()
    .transform(val => val ? JSON.parse(val) : [])
    .pipe(z.array(invoiceItemSchema)).optional(),
  totalAmount: z.coerce.number(),
});

export async function updateInvoice(prevState: any, formData: FormData): Promise<{message: string, errors?: any}> {
    const validatedFields = updateInvoiceSchema.safeParse({
        id: formData.get('id'),
        title: formData.get('title'),
        invoiceDate: formData.get('invoiceDate'),
        dueDate: formData.get('dueDate'),
        items: formData.get('items'),
        totalAmount: formData.get('totalAmount'),
    });

    if (!validatedFields.success) {
        return { message: 'Failed to update invoice. Please check the fields.', errors: validatedFields.error.flatten().fieldErrors };
    }
    
    try {
        const { id, ...invoiceData } = validatedFields.data;
        const invoices = await getInvoices();
        const existingInvoice = invoices.find(i => i.id === id);
        
        if (!existingInvoice) {
            return { message: 'Invoice not found.' };
        }
        
        const allCustomers = await getCustomers();
        const customer = allCustomers.find(c => c.name === existingInvoice.customer || c.displayName === existingInvoice.customer);
        if (!customer) {
          return { message: 'Could not find the customer associated with this invoice.' };
        }
        
        // Reverse the old journal entries (Sales and COGS)
        const originalJournalNote = `Invoice #${existingInvoice.id} for ${existingInvoice.customer} (customerId: ${customer.id})`;
        await reverseJournalEntry(originalJournalNote);

        const updatedInvoice: Invoice = {
            ...existingInvoice,
            ...invoiceData,
            items: invoiceData.items ?? [],
        };

        // Update the invoice in the database
        await updateDbInvoice(updatedInvoice);
        
        // Create the new, corrected journal entries
        if (updatedInvoice.totalAmount > 0) {
            await createJournalEntriesForInvoice(updatedInvoice, customer.id);
        }
        
        revalidatePath(`/sales/invoices/${updatedInvoice.id}`);
        revalidatePath('/sales/invoices');
        revalidatePath('/accounting/journals');
        revalidatePath('/accounting/chart-of-accounts');
        revalidatePath('/purchase/products');
        return { message: 'Invoice updated successfully.' };
    } catch(e) {
        console.error("Update Invoice Error:", e);
        return { message: 'Failed to update invoice due to a server error.' };
    }
}

export async function deleteInvoice(invoiceId: string): Promise<{message: string}> {
     try {
        const invoice = await getInvoiceById(invoiceId);
        if (!invoice) return { message: 'Invoice not found.' };

        const customer = (await getCustomers()).find(c => c.name === invoice.customer || c.displayName === invoice.customer);
        if (!customer) return { message: 'Customer not found.' };

        const journalNote = `Invoice #${invoice.id} for ${invoice.customer} (customerId: ${customer.id})`;
        await reverseJournalEntry(journalNote);

        await deleteDbInvoice(invoiceId);

        revalidatePath('/sales/invoices');
        revalidatePath('/accounting/journals');
        revalidatePath('/accounting/chart-of-accounts');
        revalidatePath('/purchase/products');

        return { message: 'Invoice deleted successfully.' };
    } catch(e) {
        return { message: 'Failed to delete invoice.' };
    }
}

    
