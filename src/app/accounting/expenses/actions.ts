
'use server';

import { z } from 'zod';
import { 
    createExpense as createDbExpense, 
    getExpenses, 
    createJournal, 
    getAccounts, 
    updateAccountBalance, 
    getAppSettings,
    getJournals,
    updateExpense as updateDbExpense,
    deleteExpense as deleteDbExpense,
} from '@/lib/db';
import { getNextJournalId } from '@/app/accounting/journals/actions';
import { revalidatePath } from 'next/cache';
import type { Journal, JournalEntry } from '@/lib/db';

const expenseSchema = z.object({
  id: z.string(),
  type: z.enum(['direct', 'indirect']),
  taskId: z.string().optional(),
  description: z.string().min(1, 'Description is required'),
  amount: z.coerce.number().min(0.01, "Amount must be positive"),
  date: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  notes: z.string().optional(),
  expenseAccountId: z.string().min(1, 'Expense account is required.'),
  paymentMethod: z.enum(['cash', 'credit']),
  creditAccountId: z.string().optional(),
  vendorId: z.string().optional(),
}).refine(data => {
    if (data.type === 'direct' && !data.taskId) {
        return false;
    }
    return true;
}, {
    message: 'A task is required for direct expenses.',
    path: ['taskId'],
}).refine(data => {
    if (data.paymentMethod === 'cash' && !data.creditAccountId) {
        return false;
    }
    return true;
}, {
    message: 'A "Paid From" account is required for cash expenses.',
    path: ['creditAccountId'],
}).refine(data => {
    if (data.paymentMethod === 'credit' && !data.vendorId) {
        return false;
    }
    return true;
}, {
    message: 'A vendor is required for credit expenses.',
    path: ['vendorId'],
});

export type ExpenseFormState = {
  message: string;
  errors?: z.ZodIssue[];
};

export async function getNextExpenseId(): Promise<string> {
    const expenses = await getExpenses();
    const prefix = 'EXP-';
    if (expenses.length === 0) {
        return `${prefix}1001`;
    }
    const expenseIds = expenses
      .map(p => p.id)
      .filter(id => id.startsWith(prefix))
      .map(id => parseInt(id.replace(prefix, ''), 10))
      .filter(num => !isNaN(num));

    if (expenseIds.length === 0) {
        return `${prefix}1001`;
    }

    const lastNumber = Math.max(...expenseIds);
    const nextNumber = lastNumber + 1;
    return `${prefix}${nextNumber}`;
}

async function createJournalEntryForExpense(expense: z.infer<typeof expenseSchema>) {
    const journalId = await getNextJournalId();
    
    const settings = await getAppSettings();
    const allAccounts = await getAccounts();
    const defaultAccountsPayableId = settings.accountingSettings?.defaultAccountsPayableId || 'CU-LIA-2001';

    const finalCreditAccountId = expense.paymentMethod === 'credit' ? defaultAccountsPayableId : expense.creditAccountId!;

    let debitAccountId = expense.expenseAccountId;
    const debitAccount = allAccounts.find(a => a.id === debitAccountId);
    
    // If it's a direct expense, ensure it's hitting a COGS account.
    if (expense.type === 'direct' && debitAccount && debitAccount.type !== 'Cost of Goods Sold') {
      const directExpenseAccount = allAccounts.find(a => a.id === 'COGS-5004'); // Generic Direct Expense COGS
      if (directExpenseAccount) {
        debitAccountId = directExpenseAccount.id;
      }
    }


    const journalEntries = [
        { accountId: debitAccountId, debit: expense.amount }, 
        { accountId: finalCreditAccountId, credit: expense.amount },
    ];

    const newJournal: Journal = {
        id: journalId,
        date: expense.date,
        notes: `Expense #${expense.id}: ${expense.description}${expense.vendorId ? ` (Vendor: ${expense.vendorId})` : ''}`,
        entries: journalEntries,
        type: 'expense'
    };

    await createJournal(newJournal);

    const accounts = await getAccounts();
    for (const entry of journalEntries) {
        const account = accounts.find(a => a.id === entry.accountId);
        if (account) {
            const debit = entry.debit || 0;
            const credit = entry.credit || 0;
            let newBalance = account.balance;
            if (['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold'].includes(account.type)) {
                newBalance += debit - credit;
            } else {
                newBalance += credit - debit;
            }
            await updateAccountBalance(account.id, newBalance);
        }
    }
}

async function reverseJournalEntry(journalNote: string) {
    const journals = await getJournals();
    const originalJournal = journals.find(j => j.notes === journalNote);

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
                if (['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold'].includes(account.type)) {
                    newBalance += debit - credit;
                } else {
                    newBalance += credit - debit;
                }
                await updateAccountBalance(account.id, newBalance);
            }
        }
    }
}


export async function createExpense(
  prevState: ExpenseFormState,
  formData: FormData
): Promise<ExpenseFormState> {
  
  const validatedFields = expenseSchema.safeParse({
    id: formData.get('id'),
    type: formData.get('type'),
    taskId: formData.get('type') === 'direct' ? formData.get('taskId') : undefined,
    description: formData.get('description'),
    amount: formData.get('amount'),
    date: formData.get('date'),
    notes: formData.get('notes'),
    expenseAccountId: formData.get('expenseAccountId'),
    paymentMethod: formData.get('paymentMethod'),
    creditAccountId: formData.get('paymentMethod') === 'cash' ? formData.get('creditAccountId') : undefined,
    vendorId: formData.get('paymentMethod') === 'credit' ? formData.get('vendorId') : undefined,
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to create expense.',
      errors: validatedFields.error.issues,
    };
  }
  
  try {
    const dataToSave = {
        ...validatedFields.data,
        taskId: validatedFields.data.type === 'direct' ? validatedFields.data.taskId : undefined
    };

    const { expenseAccountId, creditAccountId, vendorId, paymentMethod, ...expenseData } = dataToSave;

    await createDbExpense(expenseData);
    await createJournalEntryForExpense(dataToSave);

    revalidatePath('/accounting/expenses');
    revalidatePath('/accounting/journals');
    revalidatePath('/accounting/chart-of-accounts');
    revalidatePath('/accounting/assets');
    revalidatePath('/purchase/vendors');

    if (dataToSave.type === 'direct' && dataToSave.taskId) {
        revalidatePath(`/project-management/tasks/${dataToSave.taskId}`);
    }
    
    return { message: 'Expense created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create expense.' };
  }
}

export async function updateExpense(
  prevState: ExpenseFormState,
  formData: FormData
): Promise<ExpenseFormState> {
    const validatedFields = expenseSchema.safeParse({
        id: formData.get('id'),
        type: formData.get('type'),
        taskId: formData.get('type') === 'direct' ? formData.get('taskId') : undefined,
        description: formData.get('description'),
        amount: formData.get('amount'),
        date: formData.get('date'),
        notes: formData.get('notes'),
        expenseAccountId: formData.get('expenseAccountId'),
        paymentMethod: formData.get('paymentMethod'),
        creditAccountId: formData.get('paymentMethod') === 'cash' ? formData.get('creditAccountId') : undefined,
        vendorId: formData.get('paymentMethod') === 'credit' ? formData.get('vendorId') : undefined,
    });

    if (!validatedFields.success) {
        return { message: 'Failed to update expense.', errors: validatedFields.error.issues };
    }

    try {
        const expenses = await getExpenses();
        const originalExpense = expenses.find(e => e.id === validatedFields.data.id);
        if (!originalExpense) {
            return { message: 'Original expense record not found.' };
        }

        // We need the original journal note to reverse it. This is brittle.
        // In a real app, you'd store the journalId on the expense record.
        const originalJournalNote = `Expense #${originalExpense.id}: ${originalExpense.description}${validatedFields.data.vendorId ? ` (Vendor: ${validatedFields.data.vendorId})` : ''}`;
        
        await reverseJournalEntry(originalJournalNote);

        const dataToSave = { ...validatedFields.data, taskId: validatedFields.data.type === 'direct' ? validatedFields.data.taskId : undefined };
        const { expenseAccountId, creditAccountId, vendorId, paymentMethod, ...expenseData } = dataToSave;
        
        await updateDbExpense(expenseData);
        await createJournalEntryForExpense(dataToSave);
        
        revalidatePath('/accounting/expenses');
        revalidatePath('/accounting/journals');
        revalidatePath('/accounting/chart-of-accounts');

        return { message: 'Expense updated successfully.' };
    } catch (error) {
        console.error('Update Expense Error:', error);
        return { message: 'Failed to update expense.' };
    }
}

export async function deleteExpenseAction(expense: { id: string; description: string; vendorId?: string }): Promise<{ message: string }> {
    try {
        const originalJournalNote = `Expense #${expense.id}: ${expense.description}${expense.vendorId ? ` (Vendor: ${expense.vendorId})` : ''}`;
        await reverseJournalEntry(originalJournalNote);
        await deleteDbExpense(expense.id);

        revalidatePath('/accounting/expenses');
        revalidatePath('/accounting/journals');
        revalidatePath('/accounting/chart-of-accounts');
        return { message: 'Expense deleted and journal entry reversed successfully.' };

    } catch (error: any) {
        console.error("Delete Expense Error:", error);
        return { message: 'Failed to delete expense.' };
    }
}
