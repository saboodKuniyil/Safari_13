
import { EstimationsList } from "@/components/sales/estimations-list";
import { getEstimations, getProducts, getCustomers, getProjects } from '@/lib/db';
import type { Estimation } from "@/components/sales/estimations-list";
import type { Product } from "@/components/purchase/products-list";
import type { Customer, Project } from "@/lib/db";

async function fetchData() {
    const [estimations, products, customers, projects] = await Promise.all([
        getEstimations(),
        getProducts(),
        getCustomers(),
        getProjects()
    ]);
    return { estimations, products, customers, projects };
}


export default async function EstimationsPage() {
  const { estimations, products, customers, projects } = await fetchData();

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Estimations</h1>
      </div>
      <EstimationsList data={estimations} products={products} customers={customers} projects={projects} />
    </main>
  );
}
