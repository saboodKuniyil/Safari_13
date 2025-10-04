
'use server';

import { z } from 'zod';
import { 
    createPurchasePayment as createDbPayment, 
    getPurchasePayments, 
    createJournal, 
    getAccounts, 
    updateAccountBalance, 
    getAppSettings,
    getBillById,
    updateBill,
    getVendors,
} from '@/lib/db';
import { getNextJournalId } from '@/app/accounting/journals/actions';
import { revalidatePath } from 'next/cache';
import type { Journal, Bill } from '@/lib/db';

const appliedBillSchema = z.object({
  billId: z.string(),
  amount: z.coerce.number().min(0.01, "Applied amount must be positive"),
});

const paymentSchema = z.object({
  id: z.string(),
  vendorId: z.string().min(1, 'Vendor is required'),
  paymentDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  paymentMethod: z.string().min(1, 'Payment method is required'),
  paidFromAccountId: z.string().min(1, 'Paid From account is required'),
  amount: z.coerce.number().min(0.01, "Payment amount must be positive"),
  bills: z.array(appliedBillSchema).min(1, 'At least one bill must be selected'),
  notes: z.string().optional(),
}).refine(data => {
    const totalApplied = data.bills.reduce((sum, inv) => sum + inv.amount, 0);
    // Allow for small floating point discrepancies
    return Math.abs(data.amount - totalApplied) < 0.01;
}, {
    message: "Total amount applied to bills must equal the payment amount.",
    path: ["bills"],
});

export type VendorPaymentFormState = {
  message: string;
  errors?: z.ZodIssue[];
};

export async function getNextPurchasePaymentId(): Promise<string> {
    const payments = await getPurchasePayments();
    const prefix = 'PPMT-';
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

async function createJournalEntryForVendorPayment(payment: z.infer<typeof paymentSchema>) {
    const journalId = await getNextJournalId();
    const settings = await getAppSettings();
    const vendors = await getVendors();
    const vendor = vendors.find(v => v.id === payment.vendorId);

    const accountsPayableId = settings.accountingSettings?.defaultAccountsPayableId || 'CU-LIA-2001';
    const clearingAccountId = 'CU-ASS-1004'; // Assuming this exists for non-cash/bank deposits

    let creditAccountId = payment.paidFromAccountId;

    const paidFromAccount = (await getAccounts()).find(a => a.id === payment.paidFromAccountId);
    
    // If the paid from target is not a cash or bank account, use a clearing account.
    if (paidFromAccount && !['Cash', 'Bank'].includes(paidFromAccount.type)) {
        creditAccountId = clearingAccountId;
    }
    
    const journalEntries = [
        { accountId: accountsPayableId, debit: payment.amount }, // Debit Accounts Payable
        { accountId: creditAccountId, credit: payment.amount }, // Credit Cash/Bank/Clearing
    ];

    const newJournal: Journal = {
        id: journalId,
        date: payment.paymentDate,
        notes: `Payment #${payment.id} to vendor ${vendor?.name || payment.vendorId} (vendorId: ${payment.vendorId})`,
        entries: journalEntries,
        type: 'purchase',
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

async function updateBillStatuses(payment: z.infer<typeof paymentSchema>) {
    for (const appliedBill of payment.bills) {
        const bill = await getBillById(appliedBill.billId);
        if(bill) {
            // This logic is simplified. A real system would track partial payments.
            const newStatus: Bill['status'] = 'paid';
            
            await updateBill({
                ...bill,
                status: newStatus
            });
        }
    }
}


export async function createVendorPayment(
  prevState: VendorPaymentFormState,
  formData: FormData
): Promise<VendorPaymentFormState> {
  
  const rawData = {
    id: formData.get('id'),
    vendorId: formData.get('vendorId'),
    paymentDate: formData.get('paymentDate'),
    paymentMethod: formData.get('paymentMethod'),
    paidFromAccountId: formData.get('paidFromAccountId'),
    amount: formData.get('amount'),
    bills: JSON.parse(formData.get('bills') as string || '[]'),
    notes: formData.get('notes'),
  };

  const validatedFields = paymentSchema.safeParse(rawData);

  if (!validatedFields.success) {
    return {
      message: 'Failed to record payment. Please check the required fields.',
      errors: validatedFields.error.issues,
    };
  }
  
  try {
    await createDbPayment(validatedFields.data);
    await createJournalEntryForVendorPayment(validatedFields.data);
    await updateBillStatuses(validatedFields.data);

    revalidatePath('/purchase/payment');
    revalidatePath('/accounting/purchases');
    revalidatePath('/accounting/journals');
    revalidatePath('/accounting/chart-of-accounts');
    revalidatePath('/accounting/dashboard');
    revalidatePath('/purchase/bills');
    revalidatePath('/accounting/reports/vendor-ledger');

    return { message: 'Payment recorded successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to record payment.' };
  }
}
