
'use server';

import { z } from 'zod';
import { getEstimations, createEstimation as createDbEstimation, updateEstimation as updateDbEstimation, deleteEstimation as deleteDbEstimation } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

const estimationItemSchema = z.object({
  id: z.string(),
  title: z.string().min(1, "Item title cannot be empty"),
  description: z.string().optional(),
  quantity: z.coerce.number().min(0.001, "Quantity must be positive"),
  rate: z.coerce.number().min(0, "Rate must be a positive number"),
  total: z.coerce.number(),
  imageUrl: z.string().optional(),
});

const estimationSchema = z.object({
  id: z.string(),
  title: z.string().optional(), // Now using subject, title is optional
  customerId: z.string().min(1, 'Customer is required'),
  customerName: z.string().optional(),
  reference: z.string().optional(),
  estimationDate: z.string(),
  expiryDate: z.string().optional(),
  salesperson: z.string().optional(),
  projectName: z.string().optional(),
  subject: z.string().optional(),
  items: z.string()
    .min(1, 'At least one item is required')
    .transform(val => JSON.parse(val))
    .pipe(z.array(estimationItemSchema).min(1, 'At least one item is required')),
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
    items?: string[];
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
    
  const validatedFields = estimationSchema.safeParse({
    id: formData.get('id'),
    customerId: formData.get('customer'),
    estimationDate: formData.get('estimationDate'),
    items: formData.get('items'),
    totalCost: formData.get('totalCost'),
    // These fields are optional but need to be in the object for validation
    reference: formData.get('reference'),
    expiryDate: formData.get('expiryDate'),
    salesperson: formData.get('salesperson'),
    projectName: formData.get('projectName'),
    subject: formData.get('subject'),
    subTotal: formData.get('subTotal'),
    roundOff: formData.get('roundOff'),
    customerNotes: formData.get('customerNotes'),
    termsAndConditions: formData.get('termsAndConditions'),
    title: formData.get('subject') || `Estimation for ${formData.get('customer')}`
  });
  
  if (!validatedFields.success) {
    return {
      message: 'Failed to create estimation. Please check the fields.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  try {
    const dataToSave = {
      id: validatedFields.data.id,
      title: validatedFields.data.title || '',
      customerId: validatedFields.data.customerId,
      items: validatedFields.data.items,
      totalCost: validatedFields.data.totalCost,
      createdDate: validatedFields.data.estimationDate, // Use estimationDate as createdDate
      // Pass through all optional fields
      reference: validatedFields.data.reference,
      expiryDate: validatedFields.data.expiryDate,
      salesperson: validatedFields.data.salesperson,
      projectName: validatedFields.data.projectName,
      subject: validatedFields.data.subject,
      subTotal: validatedFields.data.subTotal,
      roundOff: validatedFields.data.roundOff,
      customerNotes: validatedFields.data.customerNotes,
      termsAndConditions: validatedFields.data.termsAndConditions,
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
  const validatedFields = estimationSchema.safeParse({
    id: formData.get('id'),
    customerId: formData.get('customer'),
    estimationDate: formData.get('estimationDate'),
    items: formData.get('items'),
    totalCost: formData.get('totalCost'),
    reference: formData.get('reference'),
    expiryDate: formData.get('expiryDate'),
    salesperson: formData.get('salesperson'),
    projectName: formData.get('projectName'),
    subject: formData.get('subject'),
    subTotal: formData.get('subTotal'),
    roundOff: formData.get('roundOff'),
    customerNotes: formData.get('customerNotes'),
    termsAndConditions: formData.get('termsAndConditions'),
    title: formData.get('subject') || `Estimation for ${formData.get('customer')}`
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to update estimation.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }
  
  try {
     const dataToSave = {
      id: validatedFields.data.id,
      title: validatedFields.data.title || '',
      customerId: validatedFields.data.customerId,
      items: validatedFields.data.items,
      totalCost: validatedFields.data.totalCost,
      createdDate: validatedFields.data.estimationDate, 
      reference: validatedFields.data.reference,
      expiryDate: validatedFields.data.expiryDate,
      salesperson: validatedFields.data.salesperson,
      projectName: validatedFields.data.projectName,
      subject: validatedFields.data.subject,
      subTotal: validatedFields.data.subTotal,
      roundOff: validatedFields.data.roundOff,
      customerNotes: validatedFields.data.customerNotes,
      termsAndConditions: validatedFields.data.termsAndConditions,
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

export async function deleteEstimationAction(estimationId: string): Promise<{ message: string }> {
    try {
        await deleteDbEstimation(estimationId);
    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to delete estimation.' };
    }
    revalidatePath('/sales/estimations');
    redirect('/sales/estimations');
}
