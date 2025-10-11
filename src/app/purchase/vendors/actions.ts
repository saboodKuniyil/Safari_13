
'use server';

import { z } from 'zod';
import { getVendors, createVendor, updateVendor as updateDbVendor, deleteVendor as deleteDbVendor } from '@/lib/db';
import { revalidatePath } from 'next/cache';

const vendorSchema = z.object({
  id: z.string(),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  status: z.enum(['active', 'inactive']),
  companyName: z.string().optional(),
  salesPerson: z.string().optional(),
  trnNumber: z.string().optional(),
  vendorType: z.enum(['business', 'individual']).default('business'),
  salutation: z.string().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  displayName: z.string().min(1, 'Display Name is required'),
  workPhone: z.string().optional(),
  mobilePhone: z.string().optional(),
  taxTreatment: z.string().optional(),
  placeOfSupply: z.string().optional(),
  paymentTerms: z.string().optional(),
  openingBalance: z.coerce.number().optional(),
}).refine(data => {
    if (data.vendorType === 'business' && !data.companyName) {
        return false;
    }
    return true;
}, {
    message: 'Company Name is required for business vendors.',
    path: ['companyName'],
}).refine(data => {
    if (data.vendorType === 'individual' && !data.firstName) {
        return false;
    }
    return true;
}, {
    message: 'First Name is required for individual vendors.',
    path: ['firstName'],
}).refine(data => {
    if (data.taxTreatment === 'vat_registered' && !data.trnNumber) {
        return false;
    }
    return true;
}, {
    message: 'TRN Number is required for VAT registered vendors.',
    path: ['trnNumber'],
});


export type VendorFormState = {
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
    firstName?: string[];
  };
};

export async function getNextVendorId(): Promise<string> {
    const vendors = await getVendors();
    if (vendors.length === 0) {
        return 'VND-001';
    }
    const vendorIds = vendors.map(u => parseInt(u.id.replace('VND-', ''), 10)).filter(num => !isNaN(num));
    if(vendorIds.length === 0) {
      return 'VND-001';
    }
    const lastIdNumber = Math.max(...vendorIds);
    return `VND-${(lastIdNumber + 1).toString().padStart(3, '0')}`;
}

export async function createVendorAction(
  prevState: VendorFormState,
  formData: FormData
): Promise<VendorFormState> {
  const data = Object.fromEntries(formData.entries());
  
  const validatedFields = vendorSchema.safeParse({
    ...data,
    name: data.displayName,
    phone: data.workPhone || data.mobilePhone,
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to create vendor.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  const { email } = validatedFields.data;

  try {
    if(email) {
      const vendors = await getVendors();
      const emailExists = vendors.some(u => u.email === email);
      if (emailExists) {
          return { message: 'Failed to create vendor. Email already exists.' };
      }
    }
    
    await createVendor(validatedFields.data);

    revalidatePath('/purchase/vendors');
    return { message: 'Vendor created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create vendor.' };
  }
}

export async function updateVendorAction(
    prevState: VendorFormState,
    formData: FormData
): Promise<VendorFormState> {
    const data = Object.fromEntries(formData.entries());
    const validatedFields = vendorSchema.safeParse({
        ...data,
        name: data.displayName,
        phone: data.workPhone || data.mobilePhone,
    });

    if (!validatedFields.success) {
        return {
            message: 'Failed to update vendor.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    try {
        const vendors = await getVendors();
        const existingVendor = vendors.find(u => u.id === validatedFields.data.id);
        if (!existingVendor) {
            return { message: 'Vendor not found.' };
        }

        if (validatedFields.data.email && validatedFields.data.email !== existingVendor.email) {
            const emailExists = vendors.some(u => u.email === validatedFields.data.email);
            if (emailExists) {
                return { message: 'Failed to update vendor. Email already exists.' };
            }
        }

        await updateDbVendor(validatedFields.data);
        revalidatePath('/purchase/vendors');
        return { message: 'Vendor updated successfully.' };
    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to update vendor.' };
    }
}

export async function deleteVendorAction(vendorId: string): Promise<{ message: string }> {
    try {
        await deleteDbVendor(vendorId);
        revalidatePath('/purchase/vendors');
        return { message: 'Vendor deleted successfully.' };
    } catch (error: any) {
        console.error('Database Error:', error);
        return { message: 'Failed to delete vendor.' };
    }
}
