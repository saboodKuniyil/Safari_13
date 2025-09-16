
'use server';

import { z } from 'zod';
import { createExpense as createDbExpense, getExpenses } from '@/lib/db';
import { revalidatePath } from 'next/cache';

const expenseSchema = z.object({
  id: z.string(),
  taskId: z.string().min(1, 'Task is required'),
  description: z.string().min(1, 'Description is required'),
  amount: z.coerce.number().min(0.01, "Amount must be positive"),
  date: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  notes: z.string().optional(),
});

export type ExpenseFormState = {
  message: string;
  errors?: {
    id?: string[];
    taskId?: string[];
    description?: string[];
    amount?: string[];
    date?: string[];
    notes?: string[];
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

export async function createExpense(
  prevState: ExpenseFormState,
  formData: FormData
): Promise<ExpenseFormState> {

  const validatedFields = expenseSchema.safeParse({
    id: formData.get('id'),
    taskId: formData.get('taskId'),
    description: formData.get('description'),
    amount: formData.get('amount'),
    date: formData.get('date'),
    notes: formData.get('notes'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to create expense.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }
  
  try {
    await createDbExpense(validatedFields.data);
    revalidatePath('/accounting/expenses');
    revalidatePath(`/project-management/tasks/${validatedFields.data.taskId}`); // Revalidate task detail view
    return { message: 'Expense created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create expense.' };
  }
}
