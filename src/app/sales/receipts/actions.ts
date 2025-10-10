

'use server';

import { z } from 'zod';
import { 
    createPayment as createDbPayment, 
    getPayments, 
    createJournal, 
    getAccounts, 
    updateAccountBalance, 
    getAppSettings,
    getInvoiceById,
    updateInvoice,
    getCustomers,
    deletePayment as deleteDbPayment,
    getJournals
} from '@/lib/db';
import { getNextJournalId } from '@/app/accounting/journals/actions';
import { revalidatePath } from 'next/cache';
import type { Journal, Invoice, JournalEntry, Payment } from '@/lib/db';

const appliedInvoiceSchema = z.object({
  invoiceId: z.string(),
  amount: z.coerce.number().min(0, "Applied amount must be non-negative"),
  discount: z.coerce.number().min(0, "Discount must be non-negative").optional(),
});


const paymentSchema = z.object({
  id: z.string(),
  customerId: z.string().min(1, 'Customer is required'),
  paymentDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  paymentMethod: z.string().min(1, 'Payment method is required'),
  depositAccountId: z.string().min(1, 'Deposit account is required'),
  amount: z.coerce.number().min(0.01, "Payment amount must be positive"),
  invoices: z.string().transform(val => JSON.parse(val)).pipe(z.array(appliedInvoiceSchema).min(1, 'At least one invoice must be selected')),
  notes: z.string().optional(),
}).refine(data => {
    const totalApplied = data.invoices.reduce((sum, inv) => sum + inv.amount + (inv.discount || 0), 0);
    const invoicesTotal = data.invoices.reduce((sum, inv) => sum + inv.amount, 0);
    // Allow for small floating point discrepancies
    return Math.abs(data.amount - invoicesTotal) < 0.01;
}, {
    message: "Total payment amount must equal the sum of amounts applied to invoices.",
    path: ["amount"],
});


export type PaymentFormState = {
  message: string;
  errors?: z.ZodIssue[];
};

export async function getNextPaymentId(): Promise<string> {
    const payments = await getPayments();
    const prefix = 'PMT-';
    if (!payments || payments.length === 0) {
        return `${prefix}1001`;
    }
    const paymentIds = payments
      .map(p => p.id)
      .filter(id => id.startsWith(prefix))
      .map(id => parseInt(id.replace(prefix, ''), 10))
      .filter(num => !isNaN(num));

    if (paymentIds.length === 0) {
        return `${prefix}1001`;
    }

    const lastNumber = Math.max(...paymentIds);
    const nextNumber = lastNumber + 1;
    return `${prefix}${nextNumber}`;
}

async function createJournalEntryForPayment(payment: z.infer<typeof paymentSchema>) {
    const journalId = await getNextJournalId();
    const settings = await getAppSettings();
    const customers = await getCustomers();
    const customer = customers.find(c => c.id === payment.customerId);

    const accountsReceivableId = settings.accountingSettings?.defaultAccountsReceivableId || 'CU-ASS-1002';
    const salesDiscountId = settings.accountingSettings?.defaultSalesDiscountId || 'INC-4003';
    const clearingAccountId = 'CU-ASS-1004'; 

    let debitAccountId = payment.depositAccountId;

    const depositAccount = (await getAccounts()).find(a => a.id === payment.depositAccountId);
    
    if (depositAccount && !['Cash', 'Bank'].includes(depositAccount.type)) {
        debitAccountId = clearingAccountId;
    }
    
    const totalDiscount = payment.invoices.reduce((sum, inv) => sum + (inv.discount || 0), 0);
    const totalCredit = payment.amount + totalDiscount;

    const journalEntries = [
        { accountId: debitAccountId, debit: payment.amount }, // Debit Cash/Bank/Clearing
        { accountId: accountsReceivableId, credit: totalCredit }, // Credit Accounts Receivable for the full cleared amount
    ];

    if (totalDiscount > 0) {
        journalEntries.push({ accountId: salesDiscountId, debit: totalDiscount });
    }

    const newJournal: Journal = {
        id: journalId,
        date: payment.paymentDate,
        notes: `Payment #${payment.id} from customer ${customer?.name || payment.customerId} (customerId: ${payment.customerId})`,
        entries: journalEntries,
        type: 'sales_receipt',
    };
    await createJournal(newJournal);

    const accounts = await getAccounts();
    for (const entry of journalEntries) {
        const account = accounts.find(a => a.id === entry.accountId);
        if (account) {
            const debit = entry.debit || 0;
            const credit = entry.credit || 0;
            let newBalance = account.balance;
            
            if (['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold', 'Bank', 'Cash'].includes(account.type)) {
                newBalance += debit - credit;
            } else { 
                newBalance += credit - debit;
            }
            await updateAccountBalance(account.id, newBalance);
        }
    }
}

async function updateInvoiceStatuses(payment: z.infer<typeof paymentSchema>) {
    const allPayments = await getPayments();

    for (const appliedInvoice of payment.invoices) {
        const invoice = await getInvoiceById(appliedInvoice.invoiceId);
        if(invoice) {
            const paymentsForThisInvoice = allPayments
                .filter(p => p.id !== payment.id) 
                .flatMap(p => p.invoices)
                .filter(inv => inv.invoiceId === invoice.id);
            
            const totalPaidPrior = paymentsForThisInvoice.reduce((sum, p) => sum + p.amount + (p.discount || 0), 0);
            const totalPaidNow = totalPaidPrior + appliedInvoice.amount + (appliedInvoice.discount || 0);
            
            let newStatus: Invoice['status'] = invoice.status;
            
            if (Math.abs(totalPaidNow - invoice.totalAmount) < 0.01) {
                newStatus = 'paid';
            } else if (totalPaidNow > 0) {
                newStatus = 'partially-paid';
            }

            if (newStatus !== invoice.status) {
                await updateInvoice({
                    ...invoice,
                    status: newStatus
                });
            }
        }
    }
}


export async function createPayment(
  prevState: PaymentFormState,
  formData: FormData
): Promise<PaymentFormState> {
  try {
    const validatedFields = paymentSchema.safeParse(Object.fromEntries(formData));

    if (!validatedFields.success) {
        return {
        message: 'Failed to record payment. Please check the required fields.',
        errors: validatedFields.error.issues,
        };
    }
    
    await createDbPayment(validatedFields.data);
    await createJournalEntryForPayment(validatedFields.data);
    await updateInvoiceStatuses(validatedFields.data);

    revalidatePath('/sales/receipts');
    revalidatePath('/accounting/sales');
    revalidatePath('/accounting/journals');
    revalidatePath('/accounting/chart-of-accounts');
    revalidatePath('/accounting/dashboard');
    revalidatePath('/sales/invoices');
    revalidatePath('/accounting/reports/customer-ledger');

    return { message: 'Payment recorded successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to record payment due to a server error.' };
  }
}

async function reverseJournalEntry(journalNote: string) {
    const journals = await getJournals();
    const originalJournal = journals.find(j => j.notes === journalNote);

    if (originalJournal) {
        const reversedEntries: JournalEntry[] = originalJournal.entries.map(entry => ({
            accountId: entry.accountId,
            debit: entry.credit,
            credit: entry.debit,
        }));

        const reversingJournalId = await getNextJournalId();
        await createJournal({
            id: reversingJournalId,
            date: originalJournal.date,
            notes: `REVERSAL of: ${journalNote}`,
            entries: reversedEntries,
            type: originalJournal.type,
        });

        const accounts = await getAccounts();
        for (const entry of reversedEntries) {
            const account = accounts.find(a => a.id === entry.accountId);
            if (account) {
                const debit = entry.debit || 0;
                const credit = entry.credit || 0;
                let newBalance = account.balance;
                if (['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold', 'Bank', 'Cash'].includes(account.type)) {
                    newBalance += debit - credit;
                } else {
                    newBalance += credit - debit;
                }
                await updateAccountBalance(account.id, newBalance);
            }
        }
    }
}

async function reverseInvoiceStatusUpdate(payment: Payment) {
    const allPayments = await getPayments();

    for (const appliedInvoice of payment.invoices) {
        const invoice = await getInvoiceById(appliedInvoice.invoiceId);
        if (invoice) {
            const paymentsForThisBill = allPayments
                .filter(p => p.id !== payment.id) // Exclude the payment being deleted
                .flatMap(p => p.invoices)
                .filter(b => b.invoiceId === invoice.id);
            
            const totalPaidRemaining = paymentsForThisBill.reduce((sum, p) => sum + p.amount + (p.discount || 0), 0);

            let newStatus: Invoice['status'] = 'sent'; // Default to sent if no payments left
            if (totalPaidRemaining > 0 && totalPaidRemaining < invoice.totalAmount) {
                newStatus = 'partially-paid';
            } else if (totalPaidRemaining === 0) {
                 newStatus = 'sent';
            } else if (totalPaidRemaining >= invoice.totalAmount) {
                newStatus = 'paid';
            }

            if (newStatus !== invoice.status) {
                await updateInvoice({ ...invoice, status: newStatus });
            }
        }
    }
}


export async function deletePayment(payment: Payment): Promise<{ message: string }> {
    try {
        const customers = await getCustomers();
        const customer = customers.find(c => c.id === payment.customerId);
        const journalNote = `Payment #${payment.id} from customer ${customer?.name || payment.customerId} (customerId: ${payment.customerId})`;
        
        await reverseJournalEntry(journalNote);
        await reverseInvoiceStatusUpdate(payment);
        await deleteDbPayment(payment.id);

        revalidatePath('/sales/receipts');
        revalidatePath(`/sales/receipts/${payment.id}`);
        revalidatePath('/accounting/journals');
        revalidatePath('/accounting/chart-of-accounts');
        revalidatePath('/sales/invoices');
        revalidatePath('/accounting/dashboard');
        revalidatePath('/accounting/reports/customer-ledger');

        return { message: 'Payment deleted and journal entry reversed successfully.' };
    } catch (error: any) {
        console.error("Delete Payment Error:", error);
        return { message: 'Failed to delete payment.' };
    }
}
