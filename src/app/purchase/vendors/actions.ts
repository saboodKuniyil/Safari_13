
'use server';

import { z } from 'zod';
import { getVendors, createVendor, updateVendor as updateDbVendor, deleteVendor as deleteDbVendor } from '@/lib/db';
import { revalidatePath } from 'next/cache';

const vendorSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  status: z.enum(['active', 'inactive']),
  companyName: z.string().optional(),
  salesPerson: z.string().optional(),
  trnNumber: z.string().optional(),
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
  const validatedFields = vendorSchema.safeParse({
    id: formData.get('id'),
    name: formData.get('name'),
    email: formData.get('email'),
    phone: formData.get('phone'),
    address: formData.get('address'),
    status: formData.get('status') ?? 'active',
    companyName: formData.get('companyName'),
    salesPerson: formData.get('salesPerson'),
    trnNumber: formData.get('trnNumber'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to create vendor.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  const { id, name, email, phone, address, status, trnNumber, companyName, salesPerson } = validatedFields.data;

  try {
    if(email) {
      const vendors = await getVendors();
      const emailExists = vendors.some(u => u.email === email);
      if (emailExists) {
          return { message: 'Failed to create vendor. Email already exists.' };
      }
    }
    
    await createVendor({
        id,
        name,
        email: email || '',
        phone: phone || '',
        address: address || '',
        status,
        companyName: companyName || '',
        salesPerson: salesPerson || '',
        trnNumber: trnNumber || '',
    });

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
    const validatedFields = vendorSchema.safeParse({
        id: formData.get('id'),
        name: formData.get('name'),
        email: formData.get('email'),
        phone: formData.get('phone'),
        address: formData.get('address'),
        status: formData.get('status'),
        companyName: formData.get('companyName'),
        salesPerson: formData.get('salesPerson'),
        trnNumber: formData.get('trnNumber'),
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

        await updateDbVendor({
            ...validatedFields.data,
            email: validatedFields.data.email || '',
            phone: validatedFields.data.phone || '',
            address: validatedFields.data.address || '',
            companyName: validatedFields.data.companyName || '',
            salesPerson: validatedFields.data.salesPerson || '',
            trnNumber: validatedFields.data.trnNumber || '',
        });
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
