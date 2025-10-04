
'use server';

import { z } from 'zod';
import { getJournals, createJournal as createDbJournal, updateJournal as updateDbJournal, deleteJournal as deleteDbJournal, getAccounts, updateAccountBalance } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import type { JournalEntry, Journal } from '@/lib/db';

const journalEntrySchema = z.object({
  accountId: z.string().min(1, "Account is required"),
  debit: z.coerce.number().min(0, "Debit must be non-negative").optional(),
  credit: z.coerce.number().min(0, "Credit must be non-negative").optional(),
}).refine(data => (data.debit || 0) > 0 || (data.credit || 0) > 0, {
  message: "Either debit or credit must be provided",
  path: ["debit"], // path of error
}).refine(data => !(data.debit && data.credit), {
    message: "Cannot provide both debit and credit for a single entry",
    path: ["credit"],
});

const journalSchema = z.object({
  id: z.string(),
  date: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  notes: z.string().min(1, "Notes are required"),
  entries: z.array(journalEntrySchema).min(2, 'At least two entries are required'),
}).refine(data => {
    const totalDebits = data.entries.reduce((sum, entry) => sum + (entry.debit || 0), 0);
    const totalCredits = data.entries.reduce((sum, entry) => sum + (entry.credit || 0), 0);
    return Math.abs(totalDebits - totalCredits) < 0.01; // Use a small tolerance for floating point
}, {
    message: "Total debits must equal total credits.",
    path: ["entries"],
});

export type JournalFormState = {
  message: string;
  errors?: {
    id?: string[];
    date?: string[];
    notes?: string[];
    entries?: string[];
  };
};

export async function getNextJournalId(): Promise<string> {
    const journals = await getJournals();
    if (journals.length === 0) {
        return 'JRN-1001';
    }
    const journalIds = journals.map(j => parseInt(j.id.replace('JRN-', ''), 10)).filter(num => !isNaN(num));
    if(journalIds.length === 0) {
      return 'JRN-1001';
    }
    const lastIdNumber = Math.max(...journalIds);
    return `JRN-${lastIdNumber + 1}`;
}

async function updateBalances(entries: JournalEntry[], operation: 'add' | 'subtract') {
    const accounts = await getAccounts();
    for (const entry of entries) {
        const account = accounts.find(a => a.id === entry.accountId);
        if (account) {
            const debit = entry.debit || 0;
            const credit = entry.credit || 0;
            let change = 0;

            if (['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold', 'Bank', 'Cash'].includes(account.type)) {
                change = debit - credit;
            } else { // Liabilities, Equity, Income
                change = credit - debit;
            }
            
            const newBalance = operation === 'add' ? account.balance + change : account.balance - change;
            await updateAccountBalance(account.id, newBalance);
        }
    }
}


export async function createJournal(
  prevState: JournalFormState,
  formData: FormData
): Promise<JournalFormState> {
  
  const rawData = {
    id: formData.get('id'),
    date: formData.get('date'),
    notes: formData.get('notes'),
    entries: JSON.parse(formData.get('entries') as string),
  }

  const validatedFields = journalSchema.safeParse(rawData);

  if (!validatedFields.success) {
    return {
      message: 'Failed to create journal entry.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  try {
    const newJournal: Journal = {
        ...validatedFields.data,
        type: 'manual',
    };
    await createDbJournal(newJournal);
    await updateBalances(validatedFields.data.entries, 'add');

    revalidatePath('/accounting/journals');
    revalidatePath('/accounting/chart-of-accounts');
    revalidatePath('/accounting/assets');
    return { message: 'Journal entry created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create journal entry.' };
  }
}

export async function updateJournal(
  prevState: JournalFormState,
  formData: FormData
): Promise<JournalFormState> {
    const rawData = {
        id: formData.get('id'),
        date: formData.get('date'),
        notes: formData.get('notes'),
        entries: JSON.parse(formData.get('entries') as string),
    };

    const validatedFields = journalSchema.safeParse(rawData);

    if (!validatedFields.success) {
        return {
            message: 'Failed to update journal entry.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }
    
    try {
        const journals = await getJournals();
        const originalJournal = journals.find(j => j.id === validatedFields.data.id);
        if (!originalJournal) {
            return { message: "Journal entry not found." };
        }

        // Reverse old balances
        await updateBalances(originalJournal.entries, 'subtract');

        const updatedJournal: Journal = {
            ...validatedFields.data,
            type: 'manual', // Ensure type is maintained
        };
        await updateDbJournal(updatedJournal);

        // Apply new balances
        await updateBalances(updatedJournal.entries, 'add');

        revalidatePath('/accounting/journals');
        revalidatePath('/accounting/chart-of-accounts');
        return { message: 'Journal entry updated successfully.' };
    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to update journal entry.' };
    }
}


export async function deleteJournalAction(journalId: string): Promise<{ message: string }> {
    try {
        const journals = await getJournals();
        const journalToDelete = journals.find(j => j.id === journalId);

        if (!journalToDelete) {
            return { message: 'Journal not found.' };
        }

        if (journalToDelete.type !== 'manual') {
            return { message: 'Only manual journal entries can be deleted from this view.' };
        }

        // Reverse balances before deleting
        await updateBalances(journalToDelete.entries, 'subtract');

        await deleteDbJournal(journalId);

        revalidatePath('/accounting/journals');
        revalidatePath('/accounting/chart-of-accounts');
        return { message: 'Journal entry deleted successfully.' };
    } catch (error: any) {
        console.error('Database Error:', error);
        return { message: 'Failed to delete journal entry.' };
    }
}
