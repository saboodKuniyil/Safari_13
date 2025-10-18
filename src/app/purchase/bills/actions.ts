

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

const convert_to_base_unit = (itemUnitName: string, itemQuantity: number, productBaseUnitName: string, allUnits: Unit[]): number => {
    if (itemUnitName === productBaseUnitName) {
        return itemQuantity;
    }
    const itemUnit = allUnits.find(u => u.name === itemUnitName);
    const productBaseUnit = allUnits.find(u => u.name === productBaseUnitName);
    if (!itemUnit || !productBaseUnit) {
        console.warn(`Unit conversion failed: Could not find unit definitions for ${itemUnitName} or ${productBaseUnitName}`);
        return itemQuantity;
    }
    if (productBaseUnit.isBaseUnit) {
        return itemQuantity * (itemUnit.conversionFactor || 1);
    }
    if (itemUnit.isBaseUnit) {
        return itemQuantity / (productBaseUnit.conversionFactor || 1);
    }
    if (itemUnit.parentUnit === productBaseUnit.parentUnit) {
        const qtyInBase = itemQuantity * (itemUnit.conversionFactor || 1);
        return qtyInBase / (productBaseUnit.conversionFactor || 1);
    }
    console.warn(`Unit conversion not supported between ${itemUnitName} and ${productBaseUnitName}`);
    return itemQuantity;
};

async function processBillJournalAndStock(bill: Bill, operation: 'create' | 'update' | 'delete') {
    const settings = await getAppSettings();
    const allProducts = await getProducts();
    const allUnits = await getUnits();
    const accounts = await getAccounts();
    const journals = await getJournals();
    
    const accountsPayableId = settings.accountingSettings?.defaultAccountsPayableId || 'CU-LIA-2001';
    const inventoryAccountId = 'CU-ASS-1003';
    const purchaseExpenseAccountId = 'COGS-5001';

    const stockableItems = bill.items.filter(item => {
        const product = allProducts.find(p => p.id === item.productId);
        return product && product.type !== 'Service';
    });
    const nonStockableTotal = bill.items
        .filter(item => !stockableItems.some(si => si.productId === item.productId))
        .reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    const stockableItemsTotal = stockableItems.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);

    const newEntries: JournalEntry[] = [{ accountId: accountsPayableId, credit: bill.totalAmount }];
    if (stockableItemsTotal > 0) newEntries.push({ accountId: inventoryAccountId, debit: stockableItemsTotal });
    if (nonStockableTotal > 0) newEntries.push({ accountId: purchaseExpenseAccountId, debit: nonStockableTotal });
    
    const originalJournal = journals.find(j => j.relatedDocumentId === bill.id);

    // Reverse old journal if updating/deleting
    if ((operation === 'update' || operation === 'delete') && originalJournal) {
        for (const entry of originalJournal.entries) {
            const account = accounts.find(a => a.id === entry.accountId);
            if (account) {
                const debit = entry.debit || 0;
                const credit = entry.credit || 0;
                let change = 0;
                if (['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold', 'Inventory', 'Bank', 'Cash'].includes(account.type)) {
                    change = credit - debit;
                } else {
                    change = debit - credit;
                }
                await updateAccountBalance(account.id, account.balance + change);
            }
        }
        await adjustStockLevels(bill.items, 'subtract', allProducts, allUnits);
    }

    if (operation === 'delete') {
        if(originalJournal) await deleteJournal(originalJournal.id);
    } else { // Create or Update
        if (originalJournal) {
             await updateJournal({ ...originalJournal, date: bill.billDate, entries: newEntries });
        } else {
            const journalId = await getNextJournalId();
            await createJournal({
                id: journalId,
                date: bill.billDate,
                notes: `Vendor Bill #${bill.id}`,
                entries: newEntries,
                type: 'purchase',
                relatedDocumentId: bill.id,
            });
        }
        // Apply new changes
        for (const entry of newEntries) {
            const account = accounts.find(a => a.id === entry.accountId);
            if (account) {
                const debit = entry.debit || 0;
                const credit = entry.credit || 0;
                let change = 0;
                 if (['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold', 'Inventory', 'Bank', 'Cash'].includes(account.type)) {
                    change = debit - credit;
                } else { 
                    change = credit - debit;
                }
                await updateAccountBalance(account.id, account.balance + change);
            }
        }
        await adjustStockLevels(bill.items, 'add', allProducts, allUnits);
    }
}

async function adjustStockLevels(items: BillItem[], operation: 'add' | 'subtract', allProducts: Product[], allUnits: Unit[]) {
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
    await processBillJournalAndStock(billData, 'create');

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
    await processBillJournalAndStock(billData, 'create');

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
        await updateDbBill(updatedBillData);
        await processBillJournalAndStock(updatedBillData, 'update');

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
        await processBillJournalAndStock(bill, 'delete');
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
    
