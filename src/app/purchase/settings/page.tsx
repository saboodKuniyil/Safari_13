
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
    <div className="space-y-6">
      <ProductPreferences categories={categories} />
      <UnitsManagement units={units} />
    </div>
  );
}
