
'use server';

import { z } from 'zod';
import {
    createGoodsReceivedNote as createDbGrn,
    getGoodsReceivedNotes,
    getBillById,
    updateBill,
    updateProductStock,
} from '@/lib/db';
import { revalidatePath } from 'next/cache';
import type { GoodsReceivedNoteItem } from '@/lib/db';

const grnItemSchema = z.object({
  productId: z.string(),
  name: z.string(),
  billedQuantity: z.coerce.number(),
  receivedQuantity: z.coerce.number().min(0, "Received quantity must be non-negative"),
  unit: z.string(),
});

const grnSchema = z.object({
  id: z.string(),
  billId: z.string().min(1, 'A bill must be selected.'),
  grnDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  items: z.array(grnItemSchema).min(1, 'At least one item must be on the GRN.'),
  notes: z.string().optional(),
});

export type GrnFormState = {
  message: string;
  errors?: z.ZodIssue[];
  grnId?: string;
};

export async function getNextGrnId(): Promise<string> {
    const grns = await getGoodsReceivedNotes();
    const prefix = 'GRN-';
    if (!grns || grns.length === 0) {
        return `${prefix}1001`;
    }
    const grnIds = grns
      .map(p => p.id)
      .filter(id => id.startsWith(prefix))
      .map(id => parseInt(id.replace(prefix, ''), 10))
      .filter(num => !isNaN(num));

    if (grnIds.length === 0) {
        return `${prefix}1001`;
    }

    const lastNumber = Math.max(...grnIds);
    const nextNumber = lastNumber + 1;
    return `${prefix}${nextNumber}`;
}


async function updateStockFromGrn(items: GoodsReceivedNoteItem[]) {
    for (const item of items) {
        if (item.receivedQuantity > 0) {
            // This is a simplified stock update. A real system would need to fetch the existing product
            // and add to its stock. We'll assume a function that does that.
             await updateProductStock(item.productId, item.receivedQuantity);
        }
    }
}

export async function createGrnAction(
  prevState: GrnFormState,
  formData: FormData
): Promise<GrnFormState> {
  const validatedFields = grnSchema.safeParse({
    id: formData.get('id'),
    billId: formData.get('billId'),
    grnDate: formData.get('grnDate'),
    items: JSON.parse(formData.get('items') as string || '[]'),
    notes: formData.get('notes'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to create GRN. Please check the fields.',
      errors: validatedFields.error.issues,
    };
  }

  try {
    const grnData = validatedFields.data;
    
    // Create GRN
    await createDbGrn(grnData);

    // Update Stock
    await updateStockFromGrn(grnData.items);

    // Update Bill Status
    const bill = await getBillById(grnData.billId);
    if (bill) {
      // Logic to determine if bill is fully or partially received
      // For now, we'll just mark it as verified
      await updateBill({
        ...bill,
        status: 'verified',
      });
    }

    revalidatePath('/store/receipts');
    revalidatePath('/purchase/bills');
    revalidatePath('/purchase/products');

    return { message: 'Goods Received Note created and stock updated.', grnId: grnData.id };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create GRN.' };
  }
}
