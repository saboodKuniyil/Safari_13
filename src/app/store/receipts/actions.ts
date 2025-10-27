

'use server';

import { z } from 'zod';
import {
    createGoodsReceivedNote as createDbGrn,
    getGoodsReceivedNotes,
    getBillById,
    updateBill,
    updateProductStock,
    createJournal,
    getAccounts,
    updateAccountBalance,
    getAppSettings,
    getJournals,
    deleteJournal,
    deleteGoodsReceivedNote as deleteDbGrn,
    getProducts,
    getUnits,
} from '@/lib/db';
import { revalidatePath } from 'next/cache';
import type { GoodsReceivedNoteItem, JournalEntry, Journal, Bill, GoodsReceivedNote, UnitOfMeasure, Unit, Product } from '@/lib/db';
import { getNextJournalId } from '@/app/accounting/journals/actions';

const grnItemSchema = z.object({
  productId: z.string(),
  name: z.string(),
  billedQuantity: z.coerce.number(),
  receivedQuantity: z.coerce.number().min(0, "Received quantity must be non-negative"),
  unit: z.string(),
});

const grnSchema = z.object({
  id: z.string(),
  billId: z.string().min(1, 'A bill must be selected.'),
  grnDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  items: z.array(grnItemSchema).min(1, 'At least one item must be on the GRN.'),
  notes: z.string().optional(),
});

export type GrnFormState = {
  message: string;
  errors?: z.ZodIssue[];
  grnId?: string;
};

export async function getNextGrnId(): Promise<string> {
    const grns = await getGoodsReceivedNotes();
    const prefix = 'GRN-';
    if (!grns || grns.length === 0) {
        return `${prefix}1001`;
    }
    const grnIds = grns
      .map(p => p.id)
      .filter(id => id.startsWith(prefix))
      .map(id => parseInt(id.replace(prefix, ''), 10))
      .filter(num => !isNaN(num));

    if (grnIds.length === 0) {
        return `${prefix}1001`;
    }

    const lastNumber = Math.max(...grnIds);
    const nextNumber = lastNumber + 1;
    return `${prefix}${nextNumber}`;
}

const getBaseUnitForProduct = (product: Product, allUoms: UnitOfMeasure[]): string | undefined => {
    return allUoms.find(uom => uom.units.some(u => u.name === product.unit || u.abbreviation === product.unit))?.baseUnit;
};

const getConversionFactor = (unitName: string, baseUnitName: string, allUoms: UnitOfMeasure[]): number => {
    if (unitName === baseUnitName) return 1;
    const uomGroup = allUoms.find(uom => uom.baseUnit === baseUnitName);
    if (!uomGroup) return 1;
    const unit = uomGroup.units.find((u: Unit) => u.name === unitName || u.abbreviation === unitName);
    return unit?.factor || 1;
};

const convertToUnit = (quantity: number, fromUnit: string, toUnit: string, baseUnit: string, allUoms: UnitOfMeasure[]): number => {
    const fromFactor = getConversionFactor(fromUnit, baseUnit, allUoms);
    const toFactor = getConversionFactor(toUnit, baseUnit, allUoms);

    if (toFactor === 0) return quantity;
    
    const quantityInBase = quantity * fromFactor;
    return quantityInBase / toFactor;
};

async function processGrnJournalAndStock(grn: z.infer<typeof grnSchema>, bill: Bill) {
    const settings = await getAppSettings();
    const allAccounts = await getAccounts();
    
    const inventoryAccountId = 'CU-ASS-1003';
    const purchaseExpenseAccountId = settings.accountingSettings?.defaultPurchaseAccountId || 'COGS-5001';

    let totalReceivedValue = 0;
    
    for (const item of grn.items) {
        if (item.receivedQuantity > 0) {
            await updateProductStock(item.productId, item.receivedQuantity, item.unit);
            const billItem = bill.items.find(bi => bi.productId === item.productId);
            if (billItem) {
                totalReceivedValue += item.receivedQuantity * billItem.unitPrice;
            }
        }
    }

    if (totalReceivedValue > 0) {
        const newEntries: JournalEntry[] = [
            { accountId: inventoryAccountId, debit: totalReceivedValue },
            { accountId: purchaseExpenseAccountId, credit: totalReceivedValue },
        ];
        
        const journalId = await getNextJournalId();
        await createJournal({
            id: journalId,
            date: grn.grnDate,
            notes: `Stock Receipt from GRN #${grn.id} (Bill: ${grn.billId})`,
            entries: newEntries,
            type: 'purchase', // Could be a new type 'stock_receipt'
            relatedDocumentId: grn.id,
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

async function reverseGrnJournalAndStock(grn: GoodsReceivedNote) {
    const allAccounts = await getAccounts();
    const allJournals = await getJournals();
    
    // Reverse stock update
    for (const item of grn.items) {
        if (item.receivedQuantity > 0) {
            await updateProductStock(item.productId, -item.receivedQuantity, item.unit);
        }
    }
    
    // Reverse journal entry
    const journalToDelete = allJournals.find(j => j.relatedDocumentId === grn.id);
    if (journalToDelete) {
        const reversedEntries: JournalEntry[] = journalToDelete.entries.map(entry => ({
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
        await deleteJournal(journalToDelete.id);
    }
}


export async function createGrnAction(
  prevState: GrnFormState,
  formData: FormData
): Promise<GrnFormState> {
  const validatedFields = grnSchema.safeParse({
    id: formData.get('id'),
    billId: formData.get('billId'),
    grnDate: formData.get('grnDate'),
    items: JSON.parse(formData.get('items') as string || '[]'),
    notes: formData.get('notes'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to create GRN. Please check the fields.',
      errors: validatedFields.error.issues,
    };
  }

  try {
    const grnData = validatedFields.data;
    const [bill, allGrns, allProducts, allUoms] = await Promise.all([
        getBillById(grnData.billId),
        getGoodsReceivedNotes(),
        getProducts(),
        getUnits()
    ]);
    
    if (!bill) {
        return { message: 'The selected bill does not exist.' };
    }

    const grnsForThisBill = allGrns.filter(g => g.billId === bill.id);

    for (const item of grnData.items) {
        const billItem = bill.items.find(bi => bi.productId === item.productId);
        if (!billItem) {
            return { message: `Item ${item.name} is not on the original bill.`};
        }
        
        const product = allProducts.find(p => p.id === item.productId);
        if (!product) continue;
        
        const baseUnit = getBaseUnitForProduct(product, allUoms);
        if (!baseUnit) continue;

        const alreadyReceivedInBase = grnsForThisBill.reduce((sum, grn) => {
            const grnItem = grn.items.find(i => i.productId === item.productId);
            if (grnItem) {
                sum += convertToUnit(grnItem.receivedQuantity, grnItem.unit, baseUnit, baseUnit, allUoms);
            }
            return sum;
        }, 0);

        const billQtyInBase = convertToUnit(billItem.quantity, billItem.unit, baseUnit, baseUnit, allUoms);
        const remainingQtyInBase = billQtyInBase - alreadyReceivedInBase;
        
        const receivingQtyInBase = convertToUnit(item.receivedQuantity, item.unit, baseUnit, baseUnit, allUoms);

        if (receivingQtyInBase > remainingQtyInBase + 0.001) { // Add tolerance for floating point issues
            return { message: `Cannot receive ${item.receivedQuantity} ${item.unit} for ${item.name}. Only ${convertToUnit(remainingQtyInBase, baseUnit, item.unit, baseUnit, allUoms).toFixed(2)} ${item.unit} are outstanding.`};
        }
    }
    
    await createDbGrn(grnData);
    await processGrnJournalAndStock(grnData, bill);
    
    const allGrnsForBillWithNewOne = [...grnsForThisBill, grnData];
    const totalReceivedQuantities: { [key: string]: number } = {};
    
    allGrnsForBillWithNewOne.forEach(grn => {
        grn.items.forEach(item => {
            totalReceivedQuantities[item.productId] = (totalReceivedQuantities[item.productId] || 0) + item.receivedQuantity;
        });
    });

    const isFullyReceived = bill.items.every(billItem => 
        (totalReceivedQuantities[billItem.productId] || 0) >= billItem.quantity - 0.001
    );

    let newStatus: Bill['status'] = 'partially-received';
    if (isFullyReceived) {
        newStatus = 'verified';
    }

    await updateBill({ ...bill, status: newStatus });

    revalidatePath('/store/receipts');
    revalidatePath('/purchase/bills');
    revalidatePath('/purchase/products');
    revalidatePath('/accounting/journals');
    revalidatePath('/accounting/chart-of-accounts');

    return { message: 'Goods Received Note created and stock updated.', grnId: grnData.id };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create GRN.' };
  }
}

export async function deleteGrnAction(grnId: string): Promise<{ success: boolean; message: string }> {
    try {
        const allGrns = await getGoodsReceivedNotes();
        const grnToDelete = allGrns.find(g => g.id === grnId);

        if (!grnToDelete) {
            return { success: false, message: "GRN not found." };
        }

        await reverseGrnJournalAndStock(grnToDelete);
        
        await deleteDbGrn(grnId);
        
        // After deleting, we need to re-evaluate the status of the associated bill.
        const bill = await getBillById(grnToDelete.billId);
        if (bill) {
             const remainingGrnsForBill = allGrns.filter(g => g.billId === bill.id && g.id !== grnId);
             const totalReceivedQuantities: { [key: string]: number } = {};
            
            remainingGrnsForBill.forEach(grn => {
                grn.items.forEach(item => {
                    totalReceivedQuantities[item.productId] = (totalReceivedQuantities[item.productId] || 0) + item.receivedQuantity;
                });
            });

            const isFullyReceived = bill.items.every(billItem => 
                (totalReceivedQuantities[billItem.productId] || 0) >= billItem.quantity - 0.001
            );
            
            let newStatus: Bill['status'] = 'pending-verification'; // Default if no GRNs left
            if (remainingGrnsForBill.length > 0) {
                 newStatus = isFullyReceived ? 'verified' : 'partially-received';
            }

            await updateBill({ ...bill, status: newStatus });
        }
        
        revalidatePath('/store/receipts');
        revalidatePath(`/store/receipts/${grnId}`);
        revalidatePath('/purchase/bills');
        revalidatePath('/purchase/products');
        revalidatePath('/accounting/journals');
        revalidatePath('/accounting/chart-of-accounts');

        return { success: true, message: "GRN deleted and changes have been reversed." };
    } catch (error) {
        console.error("Delete GRN Error:", error);
        return { success: false, message: "Failed to delete GRN." };
    }
}
