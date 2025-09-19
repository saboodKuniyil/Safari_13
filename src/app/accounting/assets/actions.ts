
'use server';

import { z } from 'zod';
import { 
    getFixedAssets, 
    createFixedAsset, 
    getAccounts, 
    createJournal, 
    updateAccountBalance, 
    updateFixedAsset,
    getAppSettings
} from '@/lib/db';
import { getNextJournalId } from '@/app/accounting/journals/actions';
import { revalidatePath } from 'next/cache';
import { format, differenceInMonths, endOfMonth, parseISO } from 'date-fns';
import type { Journal } from '@/lib/db';

const assetSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Asset name is required'),
  assetAccountId: z.string().min(1, 'Please select an asset account.'),
  purchaseDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  purchaseCost: z.coerce.number().min(0.01, 'Purchase cost must be positive.'),
  vendorId: z.string().optional(),
  depreciationMethod: z.literal('straight-line'),
  usefulLife: z.coerce.number().min(1, 'Useful life must be at least 1 year.'),
  salvageValue: z.coerce.number().min(0, 'Salvage value must be non-negative.'),
}).refine(data => data.purchaseCost > data.salvageValue, {
    message: 'Salvage value cannot be greater than purchase cost.',
    path: ['salvageValue'],
});

export type AssetFormState = {
  message: string;
  errors?: z.ZodIssue[];
};

export async function getNextAssetId(): Promise<string> {
    const assets = await getFixedAssets();
    const prefix = 'FA-';
    if (!assets || assets.length === 0) {
        return `${prefix}1001`;
    }
    const assetIds = assets
      .map(a => a.id)
      .filter(id => id.startsWith(prefix))
      .map(id => parseInt(id.replace(prefix, ''), 10))
      .filter(num => !isNaN(num));

    if (assetIds.length === 0) {
        return `${prefix}1001`;
    }

    const lastNumber = Math.max(...assetIds);
    const nextNumber = lastNumber + 1;
    return `${prefix}${nextNumber}`;
}

export async function createAsset(
  prevState: AssetFormState,
  formData: FormData
): Promise<AssetFormState> {
    
  const validatedFields = assetSchema.safeParse(Object.fromEntries(formData.entries()));

  if (!validatedFields.success) {
    return {
      message: 'Failed to create asset. Please check the fields.',
      errors: validatedFields.error.issues,
    };
  }
  
  const { purchaseCost, ...data } = validatedFields.data;
  
  const settings = await getAppSettings();
  const cashAccountId = settings.accountingSettings?.defaultCashAccountId || 'CU-ASS-1001';

  const newAsset = {
    ...data,
    purchaseCost,
    accumulatedDepreciation: 0,
    bookValue: purchaseCost,
    lastDepreciationDate: undefined,
  };

  try {
    await createFixedAsset(newAsset);
    
    // Create Journal Entry for Asset Purchase
    const journalId = await getNextJournalId();
    const newJournal: Journal = {
        id: journalId,
        date: newAsset.purchaseDate,
        notes: `Purchase of asset: ${newAsset.name} (#${newAsset.id})`,
        entries: [
            { accountId: newAsset.assetAccountId, debit: newAsset.purchaseCost },
            { accountId: cashAccountId, credit: newAsset.purchaseCost } // Assuming paid from Cash
        ],
        type: 'asset_purchase'
    };
    await createJournal(newJournal);
    
    // Update account balances
    const assetAccount = (await getAccounts()).find(a => a.id === newAsset.assetAccountId);
    const cashAccount = (await getAccounts()).find(a => a.id === cashAccountId);

    if(assetAccount) await updateAccountBalance(assetAccount.id, assetAccount.balance + newAsset.purchaseCost);
    if(cashAccount) await updateAccountBalance(cashAccount.id, cashAccount.balance - newAsset.purchaseCost);


    revalidatePath('/accounting/assets');
    revalidatePath('/accounting/chart-of-accounts');
    return { message: 'Asset created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create asset.' };
  }
}

export async function runDepreciation(currentDateStr: string): Promise<{ message: string; summary: string[] }> {
    const assets = await getFixedAssets();
    const allAccounts = await getAccounts();
    const settings = await getAppSettings();
    
    const depreciationExpenseAccountId = settings.accountingSettings?.defaultDepreciationExpenseId;
    let summary: string[] = [];

    if (!depreciationExpenseAccountId) {
        return { message: 'Default Depreciation Expense account not set in preferences.', summary: [] };
    }
    const depreciationExpenseAccount = allAccounts.find(a => a.id === depreciationExpenseAccountId);
    if (!depreciationExpenseAccount) {
         return { message: 'Default Depreciation Expense account not found.', summary: [] };
    }

    const currentDate = parseISO(currentDateStr);

    for (const asset of assets) {
        const lastDepDate = asset.lastDepreciationDate ? parseISO(asset.lastDepreciationDate) : parseISO(asset.purchaseDate);
        const monthsToDepreciate = differenceInMonths(currentDate, lastDepDate);

        if (monthsToDepreciate <= 0) continue;
        
        const depreciableValue = asset.purchaseCost - asset.salvageValue;
        if (depreciableValue <= 0) continue;

        const monthlyDepreciation = depreciableValue / (asset.usefulLife * 12);
        
        for (let i = 0; i < monthsToDepreciate; i++) {
            if (asset.accumulatedDepreciation >= depreciableValue) {
                summary.push(`Asset ${asset.name} (#${asset.id}) is fully depreciated. Skipping.`);
                break; 
            }
            
            const depreciationAmount = Math.min(monthlyDepreciation, depreciableValue - asset.accumulatedDepreciation);
            
            asset.accumulatedDepreciation += depreciationAmount;
            asset.bookValue -= depreciationAmount;

            const entryDate = endOfMonth(new Date(lastDepDate.getFullYear(), lastDepDate.getMonth() + 1 + i, 1));
            
            const journalId = await getNextJournalId();
            // This is a simplified representation. In a real app, you'd have a separate accumulated depreciation account per asset type.
            const accumDepAccountId = `ASS-${asset.assetAccountId.split('-')[1]}-A`; 

            const newJournal: Journal = {
                id: journalId,
                date: format(entryDate, 'yyyy-MM-dd'),
                notes: `Monthly depreciation for ${asset.name} (#${asset.id})`,
                entries: [
                    { accountId: depreciationExpenseAccount.id, debit: depreciationAmount },
                    { accountId: accumDepAccountId, credit: depreciationAmount },
                ],
                type: 'depreciation'
            };
            await createJournal(newJournal);

            // Update Balances
            const depExpAcct = allAccounts.find(a => a.id === depreciationExpenseAccount.id);
            if(depExpAcct) await updateAccountBalance(depExpAcct.id, depExpAcct.balance + depreciationAmount);

            const accDepAcct = allAccounts.find(a => a.id === accumDepAccountId);
            if(accDepAcct) await updateAccountBalance(accDepAcct.id, accDepAcct.balance + depreciationAmount);

            summary.push(`Depreciated ${asset.name} by ${depreciationAmount.toFixed(2)} for month ${format(entryDate, 'MMMM yyyy')}`);
        }

        asset.lastDepreciationDate = format(endOfMonth(new Date(lastDepDate.getFullYear(), lastDepDate.getMonth() + monthsToDepreciate, 1)), 'yyyy-MM-dd');
        await updateFixedAsset(asset);
    }
    
    if (summary.length === 0) {
        return { message: 'No assets required depreciation.', summary: [] };
    }

    revalidatePath('/accounting/assets');
    revalidatePath('/accounting/chart-of-accounts');
    revalidatePath('/accounting/journals');
    return { message: 'Depreciation run completed.', summary };
}
