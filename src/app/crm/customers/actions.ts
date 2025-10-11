
'use server';

import { z } from 'zod';
import { getCustomers, createCustomer, updateCustomer as updateDbCustomer, deleteCustomer as deleteDbCustomer } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

const customerSchema = z.object({
  id: z.string(),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  status: z.enum(['active', 'inactive']),
  companyName: z.string().optional(),
  salesPerson: z.string().optional(),
  trnNumber: z.string().optional(),
  customerType: z.enum(['business', 'individual']).default('business'),
  salutation: z.string().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  displayName: z.string().min(1, 'Display Name is required'),
  workPhone: z.string().optional(),
  mobilePhone: z.string().optional(),
  address: z.string().optional(),
  taxTreatment: z.string().optional(),
  placeOfSupply: z.string().optional(),
  paymentTerms: z.string().optional(),
  openingBalance: z.coerce.number().optional(),
});

export type CustomerFormState = {
  message: string;
  errors?: {
    id?: string[];
    name?: string[];
    email?: string[];
    phone?: string[];
    address?: string[];
    status?: string[];
    companyName?: string[];
    salesPerson?: string[];
    trnNumber?: string[];
    displayName?: string[];
  };
};

export async function getNextCustomerId(): Promise<string> {
    const customers = await getCustomers();
    if (customers.length === 0) {
        return 'CUS-001';
    }
    const customerIds = customers.map(u => parseInt(u.id.replace('CUS-', ''), 10)).filter(num => !isNaN(num));
    if(customerIds.length === 0) {
      return 'CUS-001';
    }
    const lastIdNumber = Math.max(...customerIds);
    return `CUS-${(lastIdNumber + 1).toString().padStart(3, '0')}`;
}

export async function createCustomerAction(
  prevState: CustomerFormState,
  formData: FormData
): Promise<CustomerFormState> {
  const data = Object.fromEntries(formData.entries());
  const validatedFields = customerSchema.safeParse(data);

  if (!validatedFields.success) {
    return {
      message: 'Failed to create customer.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }
  
  const { email } = validatedFields.data;

  try {
     if (email) {
        const customers = await getCustomers();
        const emailExists = customers.some(u => u.email === email);
        if (emailExists) {
            return { message: 'Failed to create customer. Email already exists.' };
        }
     }

    // The 'name' and 'phone' fields are deprecated and will be populated from other fields for compatibility
    const dataToSave = {
        ...validatedFields.data,
        name: validatedFields.data.displayName,
        phone: validatedFields.data.workPhone || validatedFields.data.mobilePhone || '',
    };

    await createCustomer(dataToSave);

  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create customer.' };
  }

  revalidatePath('/crm/customers');
  // Since we are now on a dedicated page, we redirect on success.
  // The toast message will be shown on the list page after redirect.
  // We can't actually call redirect() here as it throws an error that can't be caught by the form state.
  // Instead, the client component will handle the redirection.
  return { message: 'Customer created successfully.' };
}

export async function updateCustomerAction(
    prevState: CustomerFormState,
    formData: FormData
): Promise<CustomerFormState> {
    const data = Object.fromEntries(formData.entries());
    const validatedFields = customerSchema.safeParse(data);

    if (!validatedFields.success) {
        return {
            message: 'Failed to update customer.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    try {
        const customers = await getCustomers();
        const existingCustomer = customers.find(u => u.id === validatedFields.data.id);
        if (!existingCustomer) {
            return { message: 'Customer not found.' };
        }

        if (validatedFields.data.email && validatedFields.data.email !== existingCustomer.email) {
            const emailExists = customers.some(u => u.email === validatedFields.data.email);
            if (emailExists) {
                return { message: 'Failed to update customer. Email already exists.' };
            }
        }
        
        // The 'name' and 'phone' fields are deprecated and will be populated from other fields for compatibility
        const dataToSave = {
            ...validatedFields.data,
            name: validatedFields.data.displayName,
            phone: validatedFields.data.workPhone || validatedFields.data.mobilePhone || '',
        };

        await updateDbCustomer(dataToSave);
        revalidatePath('/crm/customers');
        return { message: 'Customer updated successfully.' };
    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to update customer.' };
    }
}

export async function deleteCustomerAction(customerId: string): Promise<{ message: string }> {
    try {
        await deleteDbCustomer(customerId);
        revalidatePath('/crm/customers');
        return { message: 'Customer deleted successfully.' };
    } catch (error: any) {
        console.error('Database Error:', error);
        return { message: 'Failed to delete customer.' };
    }
}
