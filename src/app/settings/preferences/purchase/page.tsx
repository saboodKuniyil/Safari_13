
import { ProductPreferences } from "@/components/settings/product-preferences";
import { UnitsManagement } from "@/components/settings/units-management";
import { getProductCategories, getUnits } from '@/lib/db';
import type { ProductCategory } from "@/components/settings/product-preferences";
import type { Unit } from "@/components/purchase/products-list";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";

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
        <Tabs defaultValue="product" className="space-y-4">
          <TabsList>
            <TabsTrigger value="product">Product Preferences</TabsTrigger>
            <TabsTrigger value="units">Units</TabsTrigger>
          </TabsList>
          <TabsContent value="product">
            <Card>
                <CardContent className="pt-6">
                    <ProductPreferences categories={categories} />
                </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="units">
            <Card>
                <CardContent className="pt-6">
                    <UnitsManagement units={units} />
                </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
    </main>
  );
}
