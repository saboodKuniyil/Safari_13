

'use server';

import { z } from 'zod';
import { createSalesReceipt as createDbSalesReceipt, getSalesReceipts, createJournal, getAccounts, updateAccountBalance, getAppSettings } from '@/lib/db';
import { getNextJournalId } from '@/app/accounting/journals/actions';
import { revalidatePath } from 'next/cache';
import type { Journal } from '@/lib/db';

const salesReceiptItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  quantity: z.coerce.number().min(0.001, "Quantity must be positive"),
  rate: z.coerce.number().min(0, "Rate must be non-negative"),
  type: z.enum(['product', 'adhoc']),
});

const salesReceiptSchema = z.object({
  id: z.string(),
  customerId: z.string().min(1, 'Customer is required'),
  receiptDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  paymentMethod: z.string().min(1, 'Payment method is required'),
  items: z.string()
    .min(1, 'At least one item is required')
    .transform(val => JSON.parse(val))
    .pipe(z.array(salesReceiptItemSchema).min(1, 'At least one item is required')),
  totalAmount: z.coerce.number(),
  notes: z.string().optional(),
});

export type SalesReceiptFormState = {
  message: string;
  errors?: {
    id?: string[];
    customerId?: string[];
    receiptDate?: string[];
    paymentMethod?: string[];
    items?: string[];
    totalAmount?: string[];
    notes?: string[];
  };
};

export async function getNextSalesReceiptId(): Promise<string> {
    const receipts = await getSalesReceipts();
    const prefix = 'RCPT-';
    if (receipts.length === 0) {
        return `${prefix}1001`;
    }
    const receiptIds = receipts
      .map(p => p.id)
      .filter(id => id.startsWith(prefix))
      .map(id => parseInt(id.replace(prefix, ''), 10))
      .filter(num => !isNaN(num));

    if (receiptIds.length === 0) {
        return `${prefix}1001`;
    }

    const lastNumber = Math.max(...receiptIds);
    const nextNumber = lastNumber + 1;
    return `${prefix}${nextNumber}`;
}

async function createJournalEntryForSalesReceipt(receipt: z.infer<typeof salesReceiptSchema>) {
    const journalId = await getNextJournalId();
    const settings = await getAppSettings();

    const cashAccountId = settings.accountingSettings?.defaultCashAccountId || 'CU-ASS-1001';
    const salesRevenueId = settings.accountingSettings?.defaultSalesRevenueId || 'INC-4001';

    const journalEntries = [
        { accountId: cashAccountId, debit: receipt.totalAmount }, // Debit Cash
        { accountId: salesRevenueId, credit: receipt.totalAmount }, // Credit Sales Revenue
    ];

    const newJournal: Journal = {
        id: journalId,
        date: receipt.receiptDate,
        notes: `Sales Receipt #${receipt.id}`,
        entries: journalEntries,
        type: 'sales_receipt',
    };
    await createJournal(newJournal);

    // Manually update balances as createJournal doesn't do it for other actions
    const accounts = await getAccounts();
    for (const entry of journalEntries) {
        const account = accounts.find(a => a.id === entry.accountId);
        if (account) {
            const debit = entry.debit || 0;
            const credit = entry.credit || 0;
            let newBalance = account.balance;
            if (['Fixed Assets', 'Current Assets', 'Expense'].includes(account.type)) {
                newBalance += debit - credit;
            } else { // Liabilities, Equity, Income
                newBalance += credit - debit;
            }
            await updateAccountBalance(account.id, newBalance);
        }
    }
}


export async function createSalesReceipt(
  prevState: SalesReceiptFormState,
  formData: FormData
): Promise<SalesReceiptFormState> {

  const validatedFields = salesReceiptSchema.safeParse({
    id: formData.get('id'),
    customerId: formData.get('customerId'),
    receiptDate: formData.get('receiptDate'),
    paymentMethod: formData.get('paymentMethod'),
    items: formData.get('items'),
    totalAmount: formData.get('totalAmount'),
    notes: formData.get('notes'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to create sales receipt.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }
  
  try {
    await createDbSalesReceipt(validatedFields.data);
    await createJournalEntryForSalesReceipt(validatedFields.data);

    revalidatePath('/sales/receipts');
    revalidatePath('/accounting/sales');
    revalidatePath('/accounting/journals');
    revalidatePath('/accounting/chart-of-accounts');
    revalidatePath('/accounting/assets');

    return { message: 'Sales receipt created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create sales receipt.' };
  }
}
