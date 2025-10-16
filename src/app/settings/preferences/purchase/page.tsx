
import { ProductPreferences } from "@/components/settings/product-preferences";
import { UnitsManagement } from "@/components/settings/units-management";
import { getProductCategories, getUnits } from '@/lib/db';
import type { ProductCategory } from "@/components/settings/product-preferences";
import type { Unit } from "@/components/purchase/products-list";

async function fetchData() {
  const [categories, units] = await Promise.all([
    getProductCategories(),
    getUnits(),
  ]);
  return { categories, units };
}

export default async function PurchaseSettingsPage() {
  const { categories, units } = await fetchData();
  
  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
        <div className="flex items-center justify-between space-y-2">
            <h1 className="text-3xl font-bold tracking-tight font-headline">Purchase Preferences</h1>
        </div>
        <div className="space-y-6">
            <ProductPreferences categories={categories} />
            <UnitsManagement units={units} />
        </div>
    </main>
  );
}
