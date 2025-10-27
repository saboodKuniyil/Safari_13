

'use server';

import { z } from 'zod';
import { 
    getBills, 
    createBill as createDbBill,
    updateBill as updateDbBill,
    deleteBill as deleteDbBill,
    createJournal, 
    getAccounts, 
    updateAccountBalance, 
    getAppSettings,
    getJournals,
    getProducts,
    updateProductStock,
    getVendors,
    getUnits,
    getPurchaseOrderById,
    updatePurchaseOrder,
    deleteJournal,
    getBillById,
    getGoodsReceivedNotes,
} from '@/lib/db';
import { getNextJournalId } from '@/app/accounting/journals/actions';
import { revalidatePath } from 'next/cache';
import type { Bill, BillItem, JournalEntry, Product, Journal, Unit, UnitOfMeasure } from '@/lib/db';
import { redirect } from 'next/navigation';

const billItemSchema = z.object({
  productId: z.string(),
  name: z.string(),
  quantity: z.coerce.number().min(0.01, "Quantity must be positive"),
  unitPrice: z.coerce.number().min(0, "Unit price must be non-negative"),
  unit: z.string(),
});

const billSchema = z.object({
  id: z.string(),
  vendorId: z.string().min(1, 'Vendor is required'),
  billDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  dueDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  items: z.array(billItemSchema).min(1, 'At least one item is required'),
  totalAmount: z.coerce.number(),
  status: z.enum(['draft', 'open', 'partially-paid', 'paid', 'void', 'verified', 'pending-verification']),
  purchaseOrderId: z.string().optional(),
  notes: z.string().optional(),
});


export type BillFormState = {
  message: string;
  errors?: z.ZodIssue[];
  billId?: string;
};

export async function getNextBillId(): Promise<string> {
    const bills = await getBills();
    const prefix = 'BILL-';
    if (!bills || bills.length === 0) {
        return `${prefix}1001`;
    }
    const billIds = bills
      .map(p => p.id)
      .filter(id => id.startsWith(prefix))
      .map(id => parseInt(id.replace(prefix, ''), 10))
      .filter(num => !isNaN(num));

    if (billIds.length === 0) {
        return `${prefix}1001`;
    }

    const lastNumber = Math.max(...billIds);
    const nextNumber = lastNumber + 1;
    return `${prefix}${nextNumber}`;
}

async function processBillJournal(bill: Bill, operation: 'create' | 'update' | 'delete') {
    const settings = await getAppSettings();
    const allAccounts = await getAccounts();
    const allJournals = await getJournals();

    const accountsPayableId = settings.accountingSettings?.defaultAccountsPayableId || 'CU-LIA-2001';
    const purchaseExpenseAccountId = settings.accountingSettings?.defaultPurchaseAccountId || 'COGS-5001';

    // Reverse existing entries if we are updating or deleting
    if (operation === 'update' || operation === 'delete') {
        const relatedJournals = allJournals.filter(j => j.relatedDocumentId === bill.id && j.type === 'purchase');
        if (relatedJournals.length > 0) {
            for (const originalJournal of relatedJournals) {
                const reversedEntries: JournalEntry[] = originalJournal.entries.map(entry => ({
                    accountId: entry.accountId,
                    debit: entry.credit,
                    credit: entry.debit
                }));

                for (const entry of reversedEntries) {
                    const account = allAccounts.find(a => a.id === entry.accountId);
                    if (account) {
                        const debit = entry.debit || 0;
                        const credit = entry.credit || 0;
                        let newBalance = account.balance;
                        if (['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold', 'Bank', 'Cash', 'Inventory'].includes(account.type)) {
                            newBalance += debit - credit;
                        } else {
                            newBalance += credit - debit;
                        }
                        await updateAccountBalance(account.id, newBalance);
                    }
                }
                await deleteJournal(originalJournal.id);
            }
        }
    }
    
    // Create new entries if we are creating or updating
    if ((operation === 'create' || operation === 'update')) {
        const newEntries: JournalEntry[] = [
            { accountId: purchaseExpenseAccountId, debit: bill.totalAmount },
            { accountId: accountsPayableId, credit: bill.totalAmount },
        ];
        
        const journalId = await getNextJournalId();
        await createJournal({
            id: journalId,
            date: bill.billDate,
            notes: `Vendor Bill #${bill.id}`,
            entries: newEntries,
            type: 'purchase',
            relatedDocumentId: bill.id,
        });

        for (const entry of newEntries) {
            const account = allAccounts.find(a => a.id === entry.accountId);
            if (account) {
                const debit = entry.debit || 0;
                const credit = entry.credit || 0;
                let newBalance = account.balance;
                if (['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold', 'Bank', 'Cash', 'Inventory'].includes(account.type)) {
                    newBalance += debit - credit;
                } else { 
                    newBalance += credit - debit;
                }
                await updateAccountBalance(account.id, newBalance);
            }
        }
    }
}

export async function createBillFromPO(
  prevState: BillFormState,
  formData: FormData
): Promise<BillFormState> {
  
  const rawData = {
    id: formData.get('id'),
    vendorId: formData.get('vendorId'),
    billDate: formData.get('billDate'),
    dueDate: formData.get('dueDate'),
    items: JSON.parse(formData.get('items') as string || '[]'),
    totalAmount: formData.get('totalAmount'),
    status: 'pending-verification', 
    purchaseOrderId: formData.get('purchaseOrderId') || undefined,
    notes: formData.get('notes'),
  };

  const validatedFields = billSchema.safeParse(rawData);
  
  if (!validatedFields.success) {
    return {
      message: 'Failed to create bill. Please check the fields.',
      errors: validatedFields.error.issues,
    };
  }
  
  try {
    const billData: Bill = validatedFields.data;
    await createDbBill(billData);
    await processBillJournal(billData, 'create');

    if (billData.purchaseOrderId) {
      const po = await getPurchaseOrderById(billData.purchaseOrderId);
      if (po) {
        await updatePurchaseOrder({ ...po, status: 'received' });
      }
    }

    revalidatePath('/purchase/bills');
    revalidatePath('/purchase/orders');
    revalidatePath('/accounting/journals');
    revalidatePath('/accounting/chart-of-accounts');
    
    return { message: 'Bill created and posted to accounting successfully.', billId: billData.id };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create bill.' };
  }
}

const manualBillSchema = z.object({
  id: z.string(),
  vendorId: z.string().min(1, 'Vendor is required'),
  billDate: z.string().refine((val) => val && !isNaN(Date.parse(val)), { message: "Invalid bill date" }),
  dueDate: z.string().refine((val) => val && !isNaN(Date.parse(val)), { message: "Invalid due date" }),
  items: z.string()
    .transform((val, ctx) => {
        try {
            const parsed = JSON.parse(val);
            if (!Array.isArray(parsed) || parsed.length === 0) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "At least one item is required.",
                });
                return z.NEVER;
            }
            return parsed;
        } catch (e) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "Invalid items format.",
            });
            return z.NEVER;
        }
    })
    .pipe(z.array(billItemSchema).min(1, 'At least one item is required')),
  totalAmount: z.coerce.number(),
  notes: z.string().optional(),
});


export async function createManualBill(
  prevState: BillFormState,
  formData: FormData
): Promise<BillFormState> {
  const validatedFields = manualBillSchema.safeParse({
    id: formData.get('id'),
    vendorId: formData.get('vendorId'),
    billDate: formData.get('billDate'),
    dueDate: formData.get('dueDate'),
    items: formData.get('items'),
    totalAmount: formData.get('totalAmount'),
    notes: formData.get('notes'),
  });
  
  if (!validatedFields.success) {
    return {
      message: 'Failed to create manual bill. Please check the fields.',
      errors: validatedFields.error.issues,
    };
  }
  
  try {
    const { id, vendorId, billDate, dueDate, items, totalAmount, notes } = validatedFields.data;
    
    const billData: Bill = {
        id,
        vendorId,
        billDate,
        dueDate,
        items,
        totalAmount,
        notes: notes || '',
        status: 'pending-verification'
    };

    await createDbBill(billData);
    await processBillJournal(billData, 'create');

    revalidatePath('/purchase/bills');
    revalidatePath('/accounting/journals');
    revalidatePath('/accounting/chart-of-accounts');
    
    return { message: 'Manual bill created and posted successfully.', billId: id };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create manual bill.' };
  }
}

export async function updateBill(
    prevState: BillFormState,
    formData: FormData
): Promise<BillFormState> {
    const allGrns = await getGoodsReceivedNotes();
    const billId = formData.get('id') as string;
    const hasGrn = allGrns.some(grn => grn.billId === billId);

    if (hasGrn) {
      return { message: 'Cannot update a bill that has an associated Goods Received Note (GRN).' };
    }

    const rawData = {
        id: formData.get('id'),
        vendorId: formData.get('vendorId'),
        billDate: formData.get('billDate'),
        dueDate: formData.get('dueDate'),
        items: JSON.parse(formData.get('items') as string || '[]'),
        totalAmount: formData.get('totalAmount'),
        purchaseOrderId: formData.get('purchaseOrderId') || undefined,
        notes: formData.get('notes'),
        status: (formData.get('status') as Bill['status']) || 'open',
    };

    const validatedFields = billSchema.safeParse(rawData);

    if (!validatedFields.success) {
        return { message: 'Failed to update bill.', errors: validatedFields.error.issues };
    }

    try {
        const originalBill = await getBillById(validatedFields.data.id);
        if (!originalBill) return { message: 'Original bill not found.' };

        await processBillJournal(originalBill, 'delete'); 
        
        const updatedBillData = validatedFields.data;
        await updateDbBill(updatedBillData);
        await processBillJournal(updatedBillData, 'create');

        revalidatePath('/purchase/bills');
        revalidatePath(`/purchase/bills/${updatedBillData.id}`);
        revalidatePath('/accounting/journals');
        revalidatePath('/accounting/chart-of-accounts');

        return { message: 'Bill updated successfully.' };
    } catch (error) {
        console.error('Update Bill Error:', error);
        return { message: 'Failed to update bill.' };
    }
}

export async function deleteBillAction(billId: string): Promise<{ message: string; success: boolean }> {
    try {
        const billToDelete = await getBillById(billId);
        if (!billToDelete) {
            return { message: 'Bill not found.', success: false };
        }

        const allGrns = await getGoodsReceivedNotes();
        const hasGrn = allGrns.some(grn => grn.billId === billId);
        if (hasGrn) {
          return { message: 'Cannot delete a bill that has an associated Goods Received Note (GRN).', success: false };
        }

        if (billToDelete.status === 'paid' || billToDelete.status === 'partially-paid') {
            return { message: 'Cannot delete a bill that has been partially or fully paid.', success: false };
        }

        await processBillJournal(billToDelete, 'delete');
        await deleteDbBill(billToDelete.id);

        revalidatePath('/purchase/bills');
        revalidatePath('/accounting/journals');
        revalidatePath('/accounting/chart-of-accounts');
        
        return { message: 'Bill deleted successfully.', success: true };
    } catch (error: any) {
        console.error("Delete Bill Error:", error);
        return { message: `Failed to delete bill: ${error.message}`, success: false };
    }
}

    
