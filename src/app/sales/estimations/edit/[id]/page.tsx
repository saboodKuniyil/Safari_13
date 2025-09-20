

import { getEstimationById, getProducts, getCustomers, getProjects } from '@/lib/db';
import type { Estimation } from "@/components/sales/estimations-list";
import type { Product } from "@/components/purchase/products-list";
import type { Customer, Project } from "@/lib/db";
import { notFound } from 'next/navigation';
import { EditEstimationForm } from '@/components/sales/edit-estimation-form';

async function getData(id: string) {
  const [estimation, products, customers, projects] = await Promise.all([
    getEstimationById(id),
    getProducts(),
    getCustomers(),
    getProjects()
  ]);
  return { estimation, products, customers, projects };
}

export default async function EditEstimationPage({ params }: { params: { id: string } }) {
  const { estimation, products, customers, projects } = await getData(params.id);
  
  if (!estimation) {
    notFound();
  }

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
        <EditEstimationForm 
            estimation={estimation}
            products={products}
            customers={customers}
            projects={projects}
        />
    </main>
  );
}
