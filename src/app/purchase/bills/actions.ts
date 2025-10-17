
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
} from '@/lib/db';
import { getNextJournalId } from '@/app/accounting/journals/actions';
import { revalidatePath } from 'next/cache';
import type { Bill, BillItem, JournalEntry, Product, Journal, Unit } from '@/lib/db';
import { redirect } from 'next/navigation';

const billItemSchema = z.object({
  productId: z.string(),
  name: z.string(),
  quantity: z.coerce.number().min(0.01, "Quantity must be positive"),
  unitPrice: z.coerce.number().min(0, "Unit price must be non-negative"),
  unit: z.string(),
});

const billFromPoSchema = z.object({
  id: z.string(),
  vendorId: z.string().min(1, 'Vendor is required'),
  billDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  dueDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  items: z.array(billItemSchema).min(1, 'At least one item is required'),
  totalAmount: z.coerce.number(),
  status: z.enum(['draft', 'open', 'partially-paid', 'paid', 'void']),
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

async function createJournalEntryForBill(bill: Bill) {
    const journalId = await getNextJournalId();
    const settings = await getAppSettings();
    const vendors = await getVendors();
    const allProducts = await getProducts();
    const allUnits = await getUnits();
    const accounts = await getAccounts();
    const vendor = vendors.find(v => v.id === bill.vendorId);
    
    const accountsPayableId = settings.accountingSettings?.defaultAccountsPayableId || 'CU-LIA-2001';
    const debitAccountId = 'COGS-5001'; // Forcing Purchase Account

    const journalEntries = [
        { accountId: debitAccountId, debit: bill.totalAmount },
        { accountId: accountsPayableId, credit: bill.totalAmount },
    ];
    
    const newJournal: Journal = {
        id: journalId,
        date: bill.billDate,
        notes: `Vendor Bill #${bill.id} from ${vendor?.name || 'N/A'} (vendorId: ${bill.vendorId})`,
        entries: journalEntries,
        type: 'purchase',
    };

    await createJournal(newJournal);

    for (const entry of journalEntries) {
        const account = accounts.find(a => a.id === entry.accountId);
        if (account) {
            const debit = entry.debit || 0;
            const credit = entry.credit || 0;
            let newBalance = account.balance;
            if (['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold', 'Inventory'].includes(account.type)) {
                newBalance += debit - credit;
            } else { 
                newBalance += credit - debit;
            }
            await updateAccountBalance(account.id, newBalance);
        }
    }
    
    // Update product stock
    for (const item of bill.items) {
        const product = allProducts.find(p => p.id === item.productId);
        if (product) {
            let quantityInBaseUnit = item.quantity;
            const productBaseUnitInfo = allUnits.find(u => u.name === product.unit);
            const itemUnitInfo = allUnits.find(u => u.name === item.unit);

            // Convert item's quantity to the product's base unit before adding to stock
            if (item.unit !== product.unit) {
                // Scenario 1: Item unit is a child of the product's base unit (e.g., item in 'g', product in 'kg')
                if (itemUnitInfo && !itemUnitInfo.isBaseUnit && itemUnitInfo.parentUnit === product.unit) {
                    quantityInBaseUnit = item.quantity / (itemUnitInfo.conversionFactor || 1);
                } 
                // Scenario 2: Item unit is the parent of the product's base unit (e.g., item in 'box', product in 'pcs')
                else if (productBaseUnitInfo && !productBaseUnitInfo.isBaseUnit && productBaseUnitInfo.parentUnit === item.unit) {
                    quantityInBaseUnit = item.quantity * (productBaseUnitInfo.conversionFactor || 1);
                }
            }
            
            const newStock = product.stock + quantityInBaseUnit;
            await updateProductStock(product.id, newStock);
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
    status: 'open', 
    purchaseOrderId: formData.get('purchaseOrderId') || undefined,
    notes: formData.get('notes'),
  };

  const validatedFields = billFromPoSchema.safeParse(rawData);
  
  if (!validatedFields.success) {
    return {
      message: 'Failed to create bill. Please check the fields.',
      errors: validatedFields.error.issues,
    };
  }
  
  try {
    const billData = validatedFields.data;
    await createDbBill(billData);
    await createJournalEntryForBill(validatedFields.data);

    revalidatePath('/purchase/bills');
    revalidatePath('/accounting/journals');
    revalidatePath('/accounting/chart-of-accounts');
    revalidatePath('/purchase/products');
    
    return { message: 'Bill created and posted to accounting successfully.', billId: billData.id };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create bill.' };
  }
}

const manualBillSchema = z.object({
  id: z.string(),
  vendorId: z.string().optional().or(z.literal('')),
  billDate: z.string().refine((val) => !!val, { message: "Invalid date" }),
  dueDate: z.string().refine((val) => !!val, { message: "Invalid date" }),
  items: z.array(billItemSchema).min(1, 'At least one item is required'),
  totalAmount: z.coerce.number(),
  notes: z.string().optional(),
});


export async function createManualBill(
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
    notes: formData.get('notes'),
  };
  
  const validatedFields = manualBillSchema.safeParse(rawData);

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
        vendorId: vendorId || '', // Handle no-vendor case
        billDate,
        dueDate,
        items,
        totalAmount,
        notes: notes || '',
        status: 'open'
    };

    await createDbBill(billData);
    await createJournalEntryForBill(billData);

    revalidatePath('/purchase/bills');
    revalidatePath('/accounting/journals');
    revalidatePath('/accounting/chart-of-accounts');
    revalidatePath('/purchase/products');
    
    return { message: 'Manual bill created and posted successfully.', billId: id };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create manual bill.' };
  }
}

async function reverseJournalEntry(journalNote: string, billItems: BillItem[]) {
    const journals = await getJournals();
    const originalJournals = journals.filter(j => j.notes === journalNote && !j.notes.startsWith('REVERSAL'));
    
    if (originalJournals.length === 0) return;
    
    // Find the most recent original journal entry to reverse
    const originalJournal = originalJournals.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];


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
            notes: `REVERSAL for: ${journalNote}`,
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
                if (['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold', 'Inventory'].includes(account.type)) {
                    newBalance += debit - credit;
                } else {
                    newBalance += credit - debit;
                }
                await updateAccountBalance(account.id, newBalance);
            }
        }
    }
    
    const allProducts = await getProducts();
    const allUnits = await getUnits();
    for (const item of billItems) {
        const product = allProducts.find(p => p.id === item.productId);
        if (product) {
            let quantityInBaseUnit = item.quantity;
            const productBaseUnitInfo = allUnits.find(u => u.name === product.unit);
            const itemUnitInfo = allUnits.find(u => u.name === item.unit);

             // Convert item's quantity to the product's base unit before subtracting from stock
            if (item.unit !== product.unit) {
                 // Scenario 1: Item unit is a child of the product's base unit (e.g., item in 'g', product in 'kg')
                if (itemUnitInfo && !itemUnitInfo.isBaseUnit && itemUnitInfo.parentUnit === product.unit) {
                    quantityInBaseUnit = item.quantity / (itemUnitInfo.conversionFactor || 1);
                } 
                // Scenario 2: Item unit is the parent of the product's base unit (e.g., item in 'box', product in 'pcs')
                else if (productBaseUnitInfo && !productBaseUnitInfo.isBaseUnit && productBaseUnitInfo.parentUnit === item.unit) {
                    quantityInBaseUnit = item.quantity * (productBaseUnitInfo.conversionFactor || 1);
                }
            }
            const newStock = product.stock - quantityInBaseUnit;
            await updateProductStock(product.id, newStock);
        }
    }
}

export async function updateBill(
    prevState: BillFormState,
    formData: FormData
): Promise<BillFormState> {

    const bills = await getBills();
    const originalBill = bills.find(b => b.id === formData.get('id'));

    const rawData = {
        id: formData.get('id'),
        vendorId: formData.get('vendorId'),
        billDate: formData.get('billDate'),
        dueDate: formData.get('dueDate'),
        items: JSON.parse(formData.get('items') as string || '[]'),
        totalAmount: formData.get('totalAmount'),
        purchaseOrderId: formData.get('purchaseOrderId') || undefined,
        notes: formData.get('notes'),
        status: originalBill?.status || 'open',
    };

    const validatedFields = billFromPoSchema.safeParse(rawData);

    if (!validatedFields.success) {
        return { message: 'Failed to update bill.', errors: validatedFields.error.issues };
    }

    try {
        const updatedBillData = validatedFields.data;
        
        if (!originalBill) {
            return { message: 'Original bill not found.' };
        }

        const vendors = await getVendors();
        const vendor = vendors.find(v => v.id === originalBill.vendorId);

        const originalJournalNote = `Vendor Bill #${originalBill.id} from ${vendor?.name || 'N/A'} (vendorId: ${originalBill.vendorId})`;
        await reverseJournalEntry(originalJournalNote, originalBill.items);

        await updateDbBill(updatedBillData);
        
        await createJournalEntryForBill(updatedBillData);

        revalidatePath('/purchase/bills');
        revalidatePath(`/purchase/bills/${updatedBillData.id}`);
        revalidatePath('/accounting/journals');
        revalidatePath('/accounting/chart-of-accounts');
        revalidatePath('/purchase/products');

        return { message: 'Bill updated successfully.' };
    } catch (error) {
        console.error('Update Bill Error:', error);
        return { message: 'Failed to update bill.' };
    }
}

export async function deleteBillAction(bill: Bill): Promise<{ message: string }> {
    try {
        const vendors = await getVendors();
        const vendor = vendors.find(v => v.id === bill.vendorId);

        const journalNote = `Vendor Bill #${bill.id} from ${vendor?.name || 'N/A'} (vendorId: ${bill.vendorId})`;
        await reverseJournalEntry(journalNote, bill.items);

        await deleteDbBill(bill.id);

        revalidatePath('/purchase/bills');
        revalidatePath('/accounting/journals');
        revalidatePath('/accounting/chart-of-accounts');
        revalidatePath('/purchase/products');
        return { message: 'Bill deleted and journal entry reversed successfully.' };

    } catch (error: any) {
        console.error("Delete Bill Error:", error);
        return { message: 'Failed to delete bill.' };
    }
}
    

    