import { DespatchesList } from "@/components/store/despatches-list";
import { getDespatches, getTasks, getProducts } from '@/lib/db';
import type { Despatch } from "@/lib/db";
import type { Task } from "@/components/project-management/tasks-list";
import type { Product } from "@/components/purchase/products-list";

async function fetchDespatches(): Promise<Despatch[]> {
    return getDespatches();
}

async function fetchTasks(): Promise<Task[]> {
    return getTasks();
}

async function fetchProducts(): Promise<Product[]> {
    return getProducts();
}

export default async function DespatchesPage() {
  const [despatches, tasks, products] = await Promise.all([
    fetchDespatches(),
    fetchTasks(),
    fetchProducts()
  ]);

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Despatches</h1>
      </div>
      <DespatchesList data={despatches} tasks={tasks} products={products} />
    </main>
  );
}
