

import { getEstimationById, getProducts, getCustomers } from '@/lib/db';
import type { Estimation } from "@/components/sales/estimations-list";
import type { Product } from "@/components/purchase/products-list";
import type { Customer } from "@/lib/db";
import { notFound } from 'next/navigation';
import { EditEstimationForm } from '@/components/sales/edit-estimation-form';

async function getData(id: string) {
  const [estimation, products, customers] = await Promise.all([
    getEstimationById(id),
    getProducts(),
    getCustomers(),
  ]);
  return { estimation, products, customers };
}

export default async function EditEstimationPage({ params }: { params: { id: string } }) {
  const { estimation, customers } = await getData(params.id);
  
  if (!estimation) {
    notFound();
  }

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
        <EditEstimationForm 
            estimation={estimation}
            customers={customers}
        />
    </main>
  );
}
