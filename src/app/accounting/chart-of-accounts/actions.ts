
'use server';

import { z } from 'zod';
import { getAccounts, createAccount as createDbAccount, updateAccount as updateDbAccount, deleteAccount as deleteDbAccount } from '@/lib/db';
import { revalidatePath } from 'next/cache';

const accountSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Account name is required'),
  type: z.string().min(1, 'Account type is required'),
  description: z.string().optional(),
  bankName: z.string().optional(),
  accountNumber: z.string().optional(),
  iban: z.string().optional(),
});

export type AccountFormState = {
  message: string;
  errors?: {
    id?: string[];
    name?: string[];
    type?: string[];
    description?: string[];
    bankName?: string[];
    accountNumber?: string[];
    iban?: string[];
  };
};

export async function getNextAccountId(type: string): Promise<string> {
    const accounts = await getAccounts();
    
    let prefix = '';
    switch(type) {
        case 'Fixed Assets':
            prefix = 'ASS';
            break;
        case 'Long term liabilities':
            prefix = 'LIA';
            break;
        case 'Equity':
            prefix = 'EQU';
            break;
        case 'Income':
            prefix = 'INC';
            break;
        case 'Indirect income':
            prefix = 'IND-INC';
            break;
        case 'Expense':
            prefix = 'EXP';
            break;
        case 'Cost of Goods Sold':
            prefix = 'COGS';
            break;
        case 'Current Assets':
        case 'Bank':
        case 'Cash':
        case 'Inventory':
            prefix = 'CU-ASS';
            break;
        case 'Current Liability':
            prefix = 'CU-LIA';
            break;
        default:
            prefix = type.substring(0, 3).toUpperCase();
    }
    
    const accountIds = accounts
      .map(a => a.id)
      .filter(id => id.startsWith(`${prefix}-`))
      .map(id => parseInt(id.split('-')[1], 10))
      .filter(num => !isNaN(num));

    let nextNumber = 1001;
    if (accountIds.length > 0) {
        nextNumber = Math.max(...accountIds) + 1;
    }
    
    return `${prefix}-${nextNumber}`;
}

export async function createAccount(
  prevState: AccountFormState,
  formData: FormData
): Promise<AccountFormState> {
  const data = Object.fromEntries(formData.entries());
  if (formData.get('type') !== 'Bank') {
    delete data.bankName;
    delete data.accountNumber;
    delete data.iban;
  }
  const validatedFields = accountSchema.safeParse(data);

  if (!validatedFields.success) {
    return {
      message: 'Failed to create account.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  const { id, name, type, description, bankName, accountNumber, iban } = validatedFields.data;

  try {
    const accounts = await getAccounts();
    const nameExists = accounts.some(a => a.name.toLowerCase() === name.toLowerCase());
    if (nameExists) {
        return { message: 'An account with this name already exists.' };
    }

    await createDbAccount({
        id,
        name,
        type,
        description: description || '',
        balance: 0,
        bankName,
        accountNumber,
        iban,
    });

    revalidatePath('/accounting/chart-of-accounts');
    return { message: 'Account created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create account.' };
  }
}

export async function updateAccount(
    prevState: AccountFormState,
    formData: FormData
): Promise<AccountFormState> {
    const data = Object.fromEntries(formData.entries());
    if (formData.get('type') !== 'Bank') {
      delete data.bankName;
      delete data.accountNumber;
      delete data.iban;
    }
    const validatedFields = accountSchema.safeParse(data);

    if (!validatedFields.success) {
        return {
            message: 'Failed to update account.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }
    
    const { id, name, type, description, bankName, accountNumber, iban } = validatedFields.data;

    try {
        const accounts = await getAccounts();
        const existingAccount = accounts.find(a => a.id === id);

        if (!existingAccount) {
            return { message: 'Account not found.' };
        }

        if (existingAccount.name.toLowerCase() !== name.toLowerCase()) {
            const nameExists = accounts.some(a => a.name.toLowerCase() === name.toLowerCase());
            if (nameExists) {
                return { message: 'An account with this name already exists.' };
            }
        }
        
        await updateDbAccount(id, { name, type, description: description || '', bankName, accountNumber, iban });

        revalidatePath('/accounting/chart-of-accounts');
        return { message: 'Account updated successfully.' };
    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to update account.' };
    }
}

export async function deleteAccountAction(accountId: string): Promise<{ message: string }> {
    try {
        const accounts = await getAccounts();
        const accountToDelete = accounts.find(a => a.id === accountId);
        
        if (!accountToDelete) {
            return { message: 'Account not found.' };
        }
        
        if (accountToDelete.balance !== 0) {
            return { message: 'Cannot delete account with a non-zero balance.' };
        }
        
        // Add check for linked transactions in the future here
        
        await deleteDbAccount(accountId);
        revalidatePath('/accounting/chart-of-accounts');
        return { message: 'Account deleted successfully.' };
    } catch (error: any) {
        console.error('Database Error:', error);
        return { message: 'Failed to delete account.' };
    }
}
