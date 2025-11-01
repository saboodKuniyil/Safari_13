
'use server';

import { z } from 'zod';
import { getQuotations, createQuotation as createDbQuotation, updateQuotation as updateDbQuotation, getCustomers, deleteQuotation as deleteDbQuotation, getEstimationById, updateEstimation as updateDbEstimation } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { QuotationItem, EstimationItem, Quotation, EstimationTask } from '@/lib/db';

export async function getNextQuotationId(): Promise<string> {
    const quotations = await getQuotations();
    const estIds = quotations
      .map(p => p.id)
      .filter(id => id.startsWith('QUO-'))
      .map(id => parseInt(id.replace('QUO-', ''), 10))
      .filter(num => !isNaN(num));

    if (estIds.length === 0) {
        return 'QUO-1001';
    }

    const lastNumber = Math.max(...estIds);
    const nextNumber = lastNumber + 1;
    return `QUO-${nextNumber}`;
}

const quotationItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  quantity: z.coerce.number().min(0.001, "Quantity must be positive"),
  rate: z.coerce.number().min(0, "Cost must be a positive number"),
  total: z.coerce.number(),
  imageUrl: z.string().optional(),
  marginPercent: z.coerce.number().optional(),
  marginAmount: z.coerce.number().optional(),
});

const createQuotationFromScratchSchema = z.object({
  id: z.string(),
  projectName: z.string().optional(),
  customer: z.string().min(1, 'Customer is required'),
  items: z.string()
    .min(1, 'At least one item is required')
    .transform(val => JSON.parse(val))
    .pipe(z.array(quotationItemSchema).min(1, 'At least one item is required')),
  totalCost: z.coerce.number(),
  createdDate: z.string(),
});

export async function createQuotationFromScratch(
    prevState: { message: string; errors?: any, quotationId?: string },
    formData: FormData
): Promise<{ message: string; quotationId?: string; errors?: any }> {
    const validatedFields = createQuotationFromScratchSchema.safeParse({
        id: formData.get('id'),
        projectName: formData.get('projectName'),
        customer: formData.get('customer'),
        items: formData.get('items'),
        totalCost: formData.get('totalCost'),
        createdDate: new Date().toISOString().split('T')[0],
    });

    if (!validatedFields.success) {
        const errors = validatedFields.error.flatten().fieldErrors;
        return { message: 'Failed to create quotation.', errors };
    }

    const { id, projectName, customer, items, totalCost, createdDate } = validatedFields.data;

    try {
        const allCustomers = await getCustomers();
        const selectedCustomer = allCustomers.find(c => c.id === customer);
        
        const newQuotation: Quotation = {
            id,
            title: projectName || 'Untitled Quotation',
            estimationId: 'N/A', // No estimation linked
            items: items.map(({ ...item }: any) => item),
            totalCost,
            status: 'draft' as const,
            customer: selectedCustomer?.displayName || selectedCustomer?.name || 'N/A',
            createdDate,
        };

        await createDbQuotation(newQuotation);
        
    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to create quotation.' };
    }

    revalidatePath('/sales/quotations');
    // We can't redirect from here because the toast message won't be shown.
    // Instead, we will return the ID and redirect from the client component.
    return { message: 'Quotation created successfully.', quotationId: validatedFields.data.id, errors: {} };
}


const createQuotationFromEstSchema = z.object({
  estimationId: z.string().min(1, { message: 'Please select an estimation.' }),
});

export async function createQuotationFromEstimation(
  estimationId: string
): Promise<{ message: string; quotationId?: string; errors?: any }> {
  
  const validatedFields = createQuotationFromEstSchema.safeParse({
    estimationId,
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to create quotation.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  const estimation = await getEstimationById(estimationId);

  if (!estimation) {
    return { message: 'Failed to create quotation. Estimation not found.' };
  }
  
  if (estimation.status !== 'approved') {
    return { message: 'Only approved estimations can be converted to a quotation.' };
  }


  const newId = await getNextQuotationId();

  try {
    const newQuotationItems: QuotationItem[] = estimation.tasks.map(task => {
        const itemsTotal = task.items.reduce((acc, item) => acc + item.cost * item.quantity, 0);
        const taskSubTotal = itemsTotal * (task.quantity || 1);
        const taskTotal = taskSubTotal + (task.marginAmount || 0);

        return {
            id: task.id,
            title: task.title,
            description: task.description || '',
            quantity: task.quantity,
            rate: task.quantity > 0 ? taskTotal / task.quantity : 0, // Unit rate for the task
            imageUrl: '',
            total: taskTotal
        }
    });
    
    const totalCost = newQuotationItems.reduce((acc, item) => acc + item.total, 0);

    const newQuotation: Quotation = {
        id: newId,
        title: estimation.estimationName || estimation.title,
        estimationId: estimation.id,
        items: newQuotationItems,
        totalCost: totalCost,
        status: 'draft' as const,
        customer: estimation.customerName || 'N/A',
        createdDate: new Date().toISOString().split('T')[0],
    };

    await createDbQuotation(newQuotation);
    await updateDbEstimation({ ...estimation, status: 'converted' });


    revalidatePath('/sales/quotations');
    revalidatePath(`/sales/estimations/${estimationId}`); // Revalidate estimation to maybe show a link
    revalidatePath('/sales/estimations');
    return { message: 'Quotation created successfully.', quotationId: newId, errors: {} };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create quotation.' };
  }
}

const updateQuotationSchema = z.object({
    id: z.string(),
    title: z.string().min(1, 'Title is required'),
    customer: z.string(),
    items: z.string().transform(val => JSON.parse(val)).pipe(z.array(z.any())),
});

export async function updateQuotationAction(prevState: any, formData: FormData): Promise<{ message: string, errors?: any }> {
    const validatedFields = updateQuotationSchema.safeParse({
        id: formData.get('id'),
        title: formData.get('title'),
        customer: formData.get('customer'),
        items: formData.get('items'),
    });

    if (!validatedFields.success) {
        return {
            message: 'Failed to update quotation.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }
    
    const { id, title, items, customer } = validatedFields.data;

    try {
        const quotations = await getQuotations();
        const existingQuotation = quotations.find(q => q.id === id);

        if (!existingQuotation) {
            return { message: 'Quotation not found.' };
        }
        
        const totalCost = items.reduce((acc: number, item: QuotationItem) => acc + (item.quantity * item.rate), 0);

        const updatedQuotation: Quotation = {
            ...existingQuotation,
            title,
            customer: customer,
            items: items.map(({ ...item }: any) => item),
            totalCost,
        };

        await updateDbQuotation(updatedQuotation);

        revalidatePath(`/sales/quotations/${id}`);
        revalidatePath('/sales/quotations');
        return { message: 'Quotation updated successfully.' };

    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to update quotation.' };
    }
}


export async function updateQuotationStatus(
  quotationId: string,
  status: Quotation['status']
): Promise<{ success: boolean; message: string }> {
  try {
    const quotations = await getQuotations();
    const quotation = quotations.find(q => q.id === quotationId);
    
    if (!quotation) {
      return { success: false, message: 'Quotation not found.' };
    }

    const updatedQuotation: Quotation = { ...quotation, status };
    await updateDbQuotation(updatedQuotation);

    revalidatePath(`/sales/quotations/${quotationId}`);
    revalidatePath('/sales/quotations');
    return { success: true, message: `Quotation status updated to ${status}.` };
  } catch (error) {
    console.error('Database Error:', error);
    return { success: false, message: 'Failed to update quotation status.' };
  }
}

export async function deleteQuotationAction(quotationId: string): Promise<{ message: string }> {
    try {
        const quotation = await getQuotationById(quotationId);
        if (quotation && quotation.estimationId !== 'N/A') {
            const estimation = await getEstimationById(quotation.estimationId);
            if (estimation && estimation.status === 'converted') {
                await updateDbEstimation({ ...estimation, status: 'approved' });
            }
        }
        
        await deleteDbQuotation(quotationId);
        
        revalidatePath('/sales/quotations');
        revalidatePath('/sales/estimations');
        return { message: 'Quotation deleted successfully.' };
    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to delete quotation.' };
    }
}
