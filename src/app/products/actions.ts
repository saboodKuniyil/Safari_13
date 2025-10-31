

'use server';

import { z } from 'zod';
import { getProducts, createProduct as createDbProduct, updateProduct as updateDbProduct, deleteProduct as deleteDbProduct, getBills, getPurchaseOrders } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import type { BillOfMaterialItem, BillOfServiceItem } from '@/lib/db';

const billOfMaterialItemSchema = z.object({
  id: z.string(),
  productId: z.string(),
  name: z.string(),
  quantity: z.coerce.number().min(0.001, "Quantity must be positive"),
  cost: z.coerce.number(),
  unit: z.string(),
  type: z.enum(['product', 'consumable']),
});

const billOfServiceItemSchema = z.object({
  id: z.string(),
  productId: z.string(),
  name: z.string(),
  quantity: z.coerce.number().min(0.001, "Quantity must be positive"),
  cost: z.coerce.number(),
  unit: z.string(),
  type: z.enum(['labor', 'expense']),
});

const productSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  imageUrl: z.string().url().or(z.literal('')).optional(),
  type: z.string().min(1, 'Type is required'),
  category: z.string().optional(),
  subcategory: z.string().optional(),
  purchasePrice: z.coerce.number().min(0, 'Purchase price must be a positive number'),
  salesPrice: z.coerce.number().min(0, 'Sales price must be a positive number'),
  stock: z.coerce.number().int().min(0, 'Stock must be a positive integer'),
  unit: z.string().min(1, 'Unit is required'),
  reorderLevel: z.coerce.number().int().min(0, 'Reorder level must be a positive integer').optional(),
  billOfMaterials: z.array(billOfMaterialItemSchema).optional(),
  billOfServices: z.array(billOfServiceItemSchema).optional(),
});


export type ProductFormState = {
  message: string;
  errors?: z.ZodIssue[];
};

export async function getNextProductId(typeAbbr: string, categoryAbbr: string): Promise<string> {
    const typePrefix = typeAbbr?.toUpperCase() || "MISC";
    const categoryPrefix = categoryAbbr?.toUpperCase() || "GEN";
    const prefix = `${typePrefix}_${categoryPrefix}_`;
    
    const products = await getProducts();
    const productIds = products
      .map(p => p.id)
      .filter(id => id.startsWith(prefix))
      .map(id => parseInt(id.replace(prefix, ''), 10))
      .filter(num => !isNaN(num));

    if (productIds.length === 0) {
        return `${prefix}7001`;
    }

    const lastNumber = Math.max(...productIds);
    const nextNumber = lastNumber + 1;
    return `${prefix}${nextNumber}`;
}

export async function createProduct(
  prevState: ProductFormState,
  formData: FormData
): Promise<ProductFormState> {
  const validatedFields = productSchema.safeParse({
    id: formData.get('id'),
    name: formData.get('name'),
    description: formData.get('description'),
    imageUrl: formData.get('imageUrl'),
    type: formData.get('type'),
    category: formData.get('category'),
    subcategory: formData.get('subcategory'),
    purchasePrice: formData.get('purchasePrice'),
    salesPrice: formData.get('salesPrice'),
    stock: formData.get('stock'),
    unit: formData.get('unit'),
    reorderLevel: formData.get('reorderLevel'),
    billOfMaterials: JSON.parse(formData.get('billOfMaterials') as string || '[]'),
    billOfServices: JSON.parse(formData.get('billOfServices') as string || '[]')
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to create product.',
      errors: validatedFields.error.issues,
    };
  }

  try {
     const products = await getProducts();
     const idExists = products.some(p => p.id === validatedFields.data.id);

     if (idExists) {
        return { message: 'Failed to create product. The Product ID already exists.' };
     }

     const newProduct: any = {
        ...validatedFields.data
     };
     
     if(validatedFields.data.type === 'Finished Good') {
        if((!validatedFields.data.billOfMaterials || validatedFields.data.billOfMaterials.length === 0) && (!validatedFields.data.billOfServices || validatedFields.data.billOfServices.length === 0)) {
            return { message: 'Failed to create product.', errors: [{ path: ['billOfMaterials'], message: 'A finished good must have at least one raw material or service.'}]};
        }
     }

    await createDbProduct(newProduct);

    revalidatePath('/purchase/products');
    revalidatePath('/sales/products');
    revalidatePath('/store/products');
    revalidatePath('/accounting/purchases');

    return { message: 'Product created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create product.' };
  }
}

export async function updateProduct(
  prevState: ProductFormState,
  formData: FormData
): Promise<ProductFormState> {
  const validatedFields = productSchema.safeParse({
    id: formData.get('id'),
    name: formData.get('name'),
    description: formData.get('description'),
    imageUrl: formData.get('imageUrl'),
    type: formData.get('type'),
    category: formData.get('category'),
    subcategory: formData.get('subcategory'),
    purchasePrice: formData.get('purchasePrice'),
    salesPrice: formData.get('salesPrice'),
    stock: formData.get('stock'),
    unit: formData.get('unit'),
    reorderLevel: formData.get('reorderLevel'),
    billOfMaterials: JSON.parse(formData.get('billOfMaterials') as string || '[]'),
    billOfServices: JSON.parse(formData.get('billOfServices') as string || '[]')
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to update product.',
      errors: validatedFields.error.issues,
    };
  }

  try {
    const productToUpdate = validatedFields.data;
    
    if(productToUpdate.type === 'Finished Good') {
       if((!productToUpdate.billOfMaterials || productToUpdate.billOfMaterials.length === 0) && (!productToUpdate.billOfServices || productToUpdate.billOfServices.length === 0)) {
           return { message: 'Failed to update product.', errors: [{ path: ['billOfMaterials'], message: 'A finished good must have at least one raw material or service.'}]};
       }
    }
    
    await updateDbProduct(productToUpdate);

    revalidatePath('/purchase/products');
    revalidatePath('/sales/products');
    revalidatePath('/store/products');
    revalidatePath('/accounting/purchases');
    revalidatePath(`/purchase/products/${productToUpdate.id}`);

    return { message: 'Product updated successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to update product.' };
  }
}

export async function deleteProductAction(productId: string): Promise<{ message: string }> {
    try {
        const [bills, purchaseOrders] = await Promise.all([
          getBills(),
          getPurchaseOrders(),
        ]);

        const isUsedInBill = bills.some(bill => bill.items.some(item => item.productId === productId));
        if (isUsedInBill) {
            return { message: 'Cannot delete product. It is associated with one or more bills.' };
        }

        const isUsedInPO = purchaseOrders.some(po => po.items.some(item => item.productId === productId));
        if (isUsedInPO) {
            return { message: 'Cannot delete product. It is associated with one or more purchase orders.' };
        }
        
        await deleteDbProduct(productId);
        revalidatePath('/purchase/products');
        revalidatePath('/sales/products');
        revalidatePath('/store/products');
        revalidatePath('/accounting/purchases');
        return { message: 'Product deleted successfully.' };
    } catch (error: any) {
        return { message: 'Failed to delete product.' };
    }
}
