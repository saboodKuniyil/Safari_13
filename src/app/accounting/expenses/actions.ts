
'use server';

import { z } from 'zod';
import { createExpense as createDbExpense, getExpenses, createJournal, getAccounts, updateAccountBalance } from '@/lib/db';
import { getNextJournalId } from '@/app/accounting/journals/actions';
import { revalidatePath } from 'next/cache';

const expenseSchema = z.object({
  id: z.string(),
  type: z.enum(['direct', 'indirect']),
  taskId: z.string().optional(),
  description: z.string().min(1, 'Description is required'),
  amount: z.coerce.number().min(0.01, "Amount must be positive"),
  date: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  notes: z.string().optional(),
  expenseAccountId: z.string().min(1, 'Expense account is required.'),
  creditAccountId: z.string().min(1, 'Paid From account is required.'),
}).refine(data => {
    if (data.type === 'direct' && !data.taskId) {
        return false;
    }
    return true;
}, {
    message: 'A task is required for direct expenses.',
    path: ['taskId'],
});

export type ExpenseFormState = {
  message: string;
  errors?: {
    id?: string[];
    type?: string[];
    taskId?: string[];
    description?: string[];
    amount?: string[];
    date?: string[];
    notes?: string[];
    expenseAccountId?: string[];
    creditAccountId?: string[];
  };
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
    const journalEntries = [
        { accountId: expense.expenseAccountId, debit: expense.amount }, // Debit selected expense account
        { accountId: expense.creditAccountId, credit: expense.amount }, // Credit selected asset/liability account
    ];

    await createJournal({
        id: journalId,
        date: expense.date,
        notes: `Expense #${expense.id}: ${expense.description}`,
        entries: journalEntries,
    });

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
    creditAccountId: formData.get('creditAccountId'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to create expense.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }
  
  try {
    const dataToSave = {
        ...validatedFields.data,
        taskId: validatedFields.data.type === 'direct' ? validatedFields.data.taskId : undefined
    };

    // We don't save accounting details to the expense record itself,
    // they are only used for the journal entry.
    const { expenseAccountId, creditAccountId, ...expenseData } = dataToSave;

    await createDbExpense(expenseData);
    await createJournalEntryForExpense(dataToSave);

    revalidatePath('/accounting/expenses');
    revalidatePath('/accounting/journals');
    revalidatePath('/accounting/chart-of-accounts');
    revalidatePath('/accounting/assets');

    if (dataToSave.type === 'direct' && dataToSave.taskId) {
        revalidatePath(`/project-management/tasks/${dataToSave.taskId}`); // Revalidate task detail view
    }
    
    return { message: 'Expense created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create expense.' };
  }
}
