

'use server';

import { z } from 'zod';
import { 
    getBills, 
    createBill as createDbBill,
    updateBill as updateDbBill,
    deleteBill as deleteDbBill,
    createJournal, 
    updateJournal,
    deleteJournal,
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

// Helper function to convert a quantity to its base unit
const convert_to_base_unit = (itemUnitName: string, itemQuantity: number, productBaseUnitName: string, allUnits: Unit[]): number => {
    if (itemUnitName === productBaseUnitName) {
        return itemQuantity;
    }

    const itemUnit = allUnits.find(u => u.name === itemUnitName);
    const productBaseUnit = allUnits.find(u => u.name === productBaseUnitName);

    if (!itemUnit || !productBaseUnit) {
        console.warn(`Unit conversion failed: Could not find unit definitions for ${itemUnitName} or ${productBaseUnitName}`);
        return itemQuantity; // Fallback to avoid breaking calculation
    }

    // Case 1: Item unit is the base unit, product unit is a child. (e.g., buying a box, stock is in pieces)
    if (itemUnit.isBaseUnit && !productBaseUnit.isBaseUnit && productBaseUnit.parentUnit === itemUnit.name) {
        return itemQuantity * (productBaseUnit.conversionFactor || 1);
    }
    
    // Case 2: Product unit is the base unit, item unit is a child. (e.g., buying pieces, stock is in boxes)
    if (productBaseUnit.isBaseUnit && !itemUnit.isBaseUnit && itemUnit.parentUnit === productBaseUnit.name) {
        return itemQuantity / (itemUnit.conversionFactor || 1);
    }

    // Case 3: Both are child units of the same parent. (e.g., buying a 'small box', stock is in 'large box')
    if (!itemUnit.isBaseUnit && !productBaseUnit.isBaseUnit && itemUnit.parentUnit === productBaseUnit.parentUnit) {
        const itemQtyInBase = itemQuantity / (itemUnit.conversionFactor || 1);
        return itemQtyInBase * (productBaseUnit.conversionFactor || 1);
    }

    console.warn(`Unit conversion not supported between ${itemUnitName} and ${productBaseUnitName}`);
    return itemQuantity; // Fallback
};


async function createJournalEntryForBill(bill: Bill) {
    const journalId = await getNextJournalId();
    const settings = await getAppSettings();
    const allProducts = await getProducts();
    const allUnits = await getUnits();
    const accounts = await getAccounts();
    
    const accountsPayableId = settings.accountingSettings?.defaultAccountsPayableId || 'CU-LIA-2001';
    
    const stockableItems = bill.items.filter(item => {
        const product = allProducts.find(p => p.id === item.productId);
        return product && product.type !== 'Service';
    });

    const nonStockableTotal = bill.items
        .filter(item => {
            const product = allProducts.find(p => p.id === item.productId);
            return !product || product.type === 'Service';
        })
        .reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);

    const stockableItemsTotal = stockableItems.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    
    const inventoryAccountId = 'CU-ASS-1003';
    const purchaseExpenseAccountId = 'COGS-5001'; 

    const journalEntries: JournalEntry[] = [
        { accountId: accountsPayableId, credit: bill.totalAmount },
    ];
    
    if (stockableItemsTotal > 0) {
        journalEntries.push({ accountId: inventoryAccountId, debit: stockableItemsTotal });
    }
    if (nonStockableTotal > 0) {
        journalEntries.push({ accountId: purchaseExpenseAccountId, debit: nonStockableTotal });
    }
    
    const newJournal: Journal = {
        id: journalId,
        date: bill.billDate,
        notes: `Vendor Bill #${bill.id}`, // Simplified note for easier lookup
        entries: journalEntries,
        type: 'purchase',
        relatedDocumentId: bill.id,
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
    
    for (const item of stockableItems) {
        const product = allProducts.find(p => p.id === item.productId);
        if (product) {
            const quantityInBaseUnit = convert_to_base_unit(item.unit, item.quantity, product.unit, allUnits);
            const newStock = (product.stock || 0) + quantityInBaseUnit;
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
    revalidatePath('/purchase/products');
    
    return { message: 'Bill created and posted to accounting successfully.', billId: billData.id };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create bill.' };
  }
}

const manualBillSchema = z.object({
  id: z.string(),
  vendorId: z.string().min(1, 'Vendor is required'),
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
        vendorId,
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

async function adjustAccountBalances(entries: JournalEntry[], operation: 'add' | 'subtract') {
    const accounts = await getAccounts();
    for (const entry of entries) {
        const account = accounts.find(a => a.id === entry.accountId);
        if (account) {
            const debit = entry.debit || 0;
            const credit = entry.credit || 0;
            let change = 0;
            if (['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold', 'Inventory'].includes(account.type)) {
                change = debit - credit;
            } else { 
                change = credit - debit;
            }
            const newBalance = operation === 'add'
                ? account.balance + change
                : account.balance - change;
            await updateAccountBalance(account.id, newBalance);
        }
    }
}

async function adjustStockLevels(items: BillItem[], operation: 'add' | 'subtract') {
    const allProducts = await getProducts();
    const allUnits = await getUnits();
    for (const item of items) {
        const product = allProducts.find(p => p.id === item.productId);
        if (product && product.type !== 'Service') {
            const quantityInBaseUnit = convert_to_base_unit(item.unit, item.quantity, product.unit, allUnits);
            const change = operation === 'add' ? quantityInBaseUnit : -quantityInBaseUnit;
            const newStock = (product.stock || 0) + change;
            await updateProductStock(product.id, newStock);
        }
    }
}

export async function updateBill(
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
        purchaseOrderId: formData.get('purchaseOrderId') || undefined,
        notes: formData.get('notes'),
        status: (formData.get('status') as Bill['status']) || 'open',
    };

    const validatedFields = billFromPoSchema.safeParse(rawData);

    if (!validatedFields.success) {
        return { message: 'Failed to update bill.', errors: validatedFields.error.issues };
    }

    try {
        const updatedBillData = validatedFields.data;
        
        const bills = await getBills();
        const originalBill = bills.find(b => b.id === updatedBillData.id);
        if (!originalBill) return { message: 'Original bill not found.' };
        
        const journals = await getJournals();
        const originalJournal = journals.find(j => j.relatedDocumentId === originalBill.id);
        
        if (originalJournal) {
            await adjustAccountBalances(originalJournal.entries, 'subtract');
            await adjustStockLevels(originalBill.items, 'subtract');
        }
        
        await updateDbBill(updatedBillData);

        const settings = await getAppSettings();
        const accountsPayableId = settings.accountingSettings?.defaultAccountsPayableId || 'CU-LIA-2001';
        const inventoryAccountId = 'CU-ASS-1003';
        const purchaseExpenseAccountId = 'COGS-5001';

        const stockableItems = updatedBillData.items.filter(item => {
            const product = products.find(p => p.id === item.productId);
            return product && product.type !== 'Service';
        });
        const nonStockableTotal = updatedBillData.items.filter(item => !stockableItems.includes(item)).reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
        const stockableItemsTotal = stockableItems.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);

        const updatedJournalEntries: JournalEntry[] = [
            { accountId: accountsPayableId, credit: updatedBillData.totalAmount },
        ];
        if (stockableItemsTotal > 0) {
            updatedJournalEntries.push({ accountId: inventoryAccountId, debit: stockableItemsTotal });
        }
        if (nonStockableTotal > 0) {
            updatedJournalEntries.push({ accountId: purchaseExpenseAccountId, debit: nonStockableTotal });
        }
        
        if (originalJournal) {
             await updateJournal({ ...originalJournal, date: updatedBillData.billDate, entries: updatedJournalEntries });
        } else {
            const journalId = await getNextJournalId();
            await createJournal({
                id: journalId,
                date: updatedBillData.billDate,
                notes: `Vendor Bill #${updatedBillData.id}`,
                entries: updatedJournalEntries,
                type: 'purchase',
                relatedDocumentId: updatedBillData.id,
            });
        }
        
        await adjustAccountBalances(updatedJournalEntries, 'add');
        await adjustStockLevels(updatedBillData.items, 'add');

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
        const journals = await getJournals();
        const journalToDelete = journals.find(j => j.relatedDocumentId === bill.id);

        if (journalToDelete) {
            await adjustAccountBalances(journalToDelete.entries, 'subtract');
            await adjustStockLevels(bill.items, 'subtract');
            await deleteJournal(journalToDelete.id);
        }

        await deleteDbBill(bill.id);

        revalidatePath('/purchase/bills');
        revalidatePath('/accounting/journals');
        revalidatePath('/accounting/chart-of-accounts');
        revalidatePath('/purchase/products');
        return { message: 'Bill and its journal entry deleted successfully.' };

    } catch (error: any) {
        console.error("Delete Bill Error:", error);
        return { message: 'Failed to delete bill.' };
    }
}
    

    

    




    

      

