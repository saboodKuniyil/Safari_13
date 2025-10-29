
import { ProductsList } from "@/components/products/products-list";
import { getProducts as fetchProducts, getProductCategories } from '@/lib/db';
import type { Product, ProductCategory } from "@/lib/db";

async function getData() {
    const [products, categories] = await Promise.all([
        fetchProducts(),
        getProductCategories(),
    ]);
    return { products, categories };
}

export default async function ProductsPage() {
  const { products, categories } = await getData();

  return (
    <div className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Products</h1>
      </div>
      <ProductsList data={products} categories={categories} />
    </div>
  );
}

    