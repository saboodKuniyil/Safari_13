

'use server';

import { z } from 'zod';
import { getEstimations, createEstimation as createDbEstimation, updateEstimation as updateDbEstimation, getCustomers, deleteEstimation as deleteDbEstimation, getEstimationById } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { EstimationItem, EstimationTask, Estimation } from '@/lib/db';

const estimationItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  quantity: z.coerce.number(),
  cost: z.coerce.number(),
  type: z.enum(['product', 'labor', 'expense', 'consumable']),
  description: z.string().optional(),
});

const estimationTaskSchema = z.object({
    id: z.string(),
    title: z.string().min(1, 'Task title is required'),
    description: z.string().optional(),
    quantity: z.coerce.number().min(1, 'Quantity must be at least 1'),
    items: z.array(estimationItemSchema),
});


const estimationSchema = z.object({
  id: z.string(),
  customerId: z.string().min(1, 'Customer is required'),
  customerName: z.string().optional(),
  reference: z.string().optional(),
  estimationDate: z.string().optional(),
  expiryDate: z.string().optional(),
  salesperson: z.string().optional(),
  estimationName: z.string().min(1, 'Estimation Name is required'),
  tasks: z.string()
    .transform(val => val ? JSON.parse(val) : [])
    .pipe(z.array(estimationTaskSchema).min(1, 'At least one task is required.'))
    .refine(tasks => tasks.some(task => task.items.length > 0), {
      message: "At least one task must contain at least one item.",
    }),
  subTotal: z.coerce.number(),
  roundOff: z.coerce.number().optional(),
  totalCost: z.coerce.number(),
  customerNotes: z.string().optional(),
  termsAndConditions: z.string().optional(),
});

export type EstimationFormState = {
  message: string;
  estimationId?: string;
  errors?: {
    id?: string[];
    customerId?: string[];
    tasks?: string[];
    [key: string]: any;
  };
};

export async function getNextEstimationId(): Promise<string> {
    const estimations = await getEstimations();
    const estIds = estimations
      .map(p => p.id)
      .filter(id => id.startsWith('EST-'))
      .map(id => parseInt(id.replace('EST-', ''), 10))
      .filter(num => !isNaN(num));

    if (estIds.length === 0) {
        return 'EST-1001';
    }

    const lastNumber = Math.max(...estIds);
    const nextNumber = lastNumber + 1;
    return `EST-${nextNumber}`;
}

export async function createEstimation(
  prevState: EstimationFormState,
  formData: FormData
): Promise<EstimationFormState> {
  const allCustomers = await getCustomers();
  const customerId = formData.get('customerId') as string;
  const customer = allCustomers.find(c => c.id === customerId);
    
  const validatedFields = estimationSchema.safeParse({
    id: formData.get('id'),
    customerId: customerId,
    customerName: customer?.displayName || customer?.name,
    estimationDate: formData.get('estimationDate'),
    tasks: formData.get('tasks'),
    totalCost: formData.get('totalCost'),
    subTotal: formData.get('subTotal'),
    roundOff: formData.get('roundOff'),
    reference: formData.get('reference'),
    expiryDate: formData.get('expiryDate'),
    salesperson: formData.get('salesperson'),
    estimationName: formData.get('estimationName'),
    customerNotes: formData.get('customerNotes'),
    termsAndConditions: formData.get('termsAndConditions'),
  });
  
  if (!validatedFields.success) {
    return {
      message: 'Failed to create estimation. Please check the fields.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  try {
    const dataToSave: Estimation = {
      ...validatedFields.data,
      title: validatedFields.data.estimationName || `Estimation for ${validatedFields.data.customerName}`,
      estimationDate: validatedFields.data.estimationDate || new Date().toISOString().split('T')[0],
      status: 'draft',
    };

    await createDbEstimation(dataToSave);
    revalidatePath('/sales/estimations');
    return { message: 'Estimation created successfully.', estimationId: dataToSave.id };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create estimation.' };
  }
}

export async function updateEstimation(
  prevState: EstimationFormState,
  formData: FormData
): Promise<EstimationFormState> {
  const allCustomers = await getCustomers();
  const customerId = formData.get('customerId') as string;
  const customer = allCustomers.find(c => c.id === customerId);

  const validatedFields = estimationSchema.safeParse({
    id: formData.get('id'),
    customerId: customerId,
    customerName: customer?.displayName || customer?.name,
    estimationDate: formData.get('estimationDate'),
    tasks: formData.get('tasks'),
    totalCost: formData.get('totalCost'),
    subTotal: formData.get('subTotal'),
    roundOff: formData.get('roundOff'),
    reference: formData.get('reference'),
    expiryDate: formData.get('expiryDate'),
    salesperson: formData.get('salesperson'),
    estimationName: formData.get('estimationName'),
    customerNotes: formData.get('customerNotes'),
    termsAndConditions: formData.get('termsAndConditions'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to update estimation.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }
  
  try {
    const existingEstimation = await getEstimationById(validatedFields.data.id);
    if (!existingEstimation) {
      return { message: 'Estimation not found.' };
    }
     const dataToSave: Estimation = {
      ...validatedFields.data,
      title: validatedFields.data.estimationName || `Estimation for ${validatedFields.data.customerName}`,
      estimationDate: validatedFields.data.estimationDate || new Date().toISOString().split('T')[0],
      status: existingEstimation.status, // Preserve existing status
    };
    await updateDbEstimation(dataToSave);

    revalidatePath('/sales/estimations');
    revalidatePath(`/sales/estimations/${validatedFields.data.id}`);
    return { message: 'Estimation updated successfully.', estimationId: dataToSave.id };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to update estimation.' };
  }
}

export async function deleteEstimationAction(estimationId: string): Promise<{ success: boolean; message: string }> {
    try {
        await deleteDbEstimation(estimationId);
        revalidatePath('/sales/estimations');
        return { success: true, message: 'Estimation deleted successfully.' };
    } catch (error) {
        console.error('Database Error:', error);
        return { success: false, message: 'Failed to delete estimation.' };
    }
}

export async function updateEstimationStatus(
  estimationId: string,
  status: Estimation['status']
): Promise<{ success: boolean; message: string }> {
  try {
    const estimation = await getEstimationById(estimationId);
    if (!estimation) {
      return { success: false, message: 'Estimation not found.' };
    }
    await updateDbEstimation({ ...estimation, status });
    revalidatePath('/sales/estimations');
    revalidatePath(`/sales/estimations/${estimationId}`);
    return { success: true, message: `Estimation status updated to ${status}.` };
  } catch (error) {
    console.error('Database Error:', error);
    return { success: false, message: 'Failed to update estimation status.' };
  }
}

    