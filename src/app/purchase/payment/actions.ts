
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
  discount: z.coerce.number().min(0, "Discount must be non-negative").optional(),
});

const paymentSchema = z.object({
  id: z.string(),
  vendorId: z.string().min(1, 'Vendor is required'),
  paymentDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  paymentMethod: z.string().min(1, 'Payment method is required'),
  paidFromAccountId: z.string().min(1, 'Paid From account is required'),
  amount: z.coerce.number().min(0.01, "Payment amount must be positive"),
  bills: z.string().transform(val => JSON.parse(val)).pipe(z.array(appliedBillSchema).min(1, 'At least one bill must be selected')),
  notes: z.string().optional(),
}).refine(data => {
    const invoicesTotal = data.bills.reduce((sum, inv) => sum + inv.amount, 0);
    // Allow for small floating point discrepancies
    return Math.abs(data.amount - invoicesTotal) < 0.01;
}, {
    message: "Total payment amount must equal the sum of amounts applied to bills.",
    path: ["amount"],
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
    const purchaseDiscountId = settings.accountingSettings?.defaultPurchaseDiscountId || 'COGS-5003';
    const clearingAccountId = 'CU-ASS-1004'; 

    let creditAccountId = payment.paidFromAccountId;

    const paidFromAccount = (await getAccounts()).find(a => a.id === payment.paidFromAccountId);
    
    if (paidFromAccount && !['Cash', 'Bank'].includes(paidFromAccount.type)) {
        creditAccountId = clearingAccountId;
    }
    
    const totalDiscount = payment.bills.reduce((sum, bill) => sum + (bill.discount || 0), 0);
    const totalDebit = payment.amount + totalDiscount;

    const journalEntries = [
        { accountId: accountsPayableId, debit: totalDebit },
        { accountId: creditAccountId, credit: payment.amount },
    ];

    if (totalDiscount > 0) {
        journalEntries.push({ accountId: purchaseDiscountId, credit: totalDiscount });
    }

    const newJournal: Journal = {
        id: journalId,
        date: payment.paymentDate,
        notes: `Payment #${payment.id} to vendor ${vendor?.name || payment.vendorId} (vendorId: ${payment.vendorId})`,
        entries: journalEntries,
        type: 'purchase_payment',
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
    const allPayments = await getPurchasePayments();

    for (const appliedBill of payment.bills) {
        const bill = await getBillById(appliedBill.billId);
        if(bill) {
            const paymentsForThisBill = allPayments
                .filter(p => p.id !== payment.id) 
                .flatMap(p => p.bills)
                .filter(b => b.billId === bill.id);
            
            const totalPaidPrior = paymentsForThisBill.reduce((sum, p) => sum + p.amount + (p.discount || 0), 0);
            const totalPaidNow = totalPaidPrior + appliedBill.amount + (appliedBill.discount || 0);
            
            let newStatus: Bill['status'] = bill.status;
            
            if (Math.abs(totalPaidNow - bill.totalAmount) < 0.01) {
                newStatus = 'paid';
            } else if (totalPaidNow > 0) {
                newStatus = 'partially-paid';
            }

            if (newStatus !== bill.status) {
                await updateBill({
                    ...bill,
                    status: newStatus
                });
            }
        }
    }
}


export async function createVendorPayment(
  prevState: VendorPaymentFormState,
  formData: FormData
): Promise<VendorPaymentFormState> {
  try {
    const validatedFields = paymentSchema.safeParse(Object.fromEntries(formData));

    if (!validatedFields.success) {
      return {
        message: 'Failed to record payment. Please check the required fields.',
        errors: validatedFields.error.issues,
      };
    }
    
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
    return { message: 'Failed to record payment due to a server error.' };
  }
}
