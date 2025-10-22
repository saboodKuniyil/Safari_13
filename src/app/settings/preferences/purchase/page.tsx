

import { ProductPreferences } from "@/components/settings/product-preferences";
import { getProductCategories, getUnits } from '@/lib/db';
import type { ProductCategory, Unit } from "@/lib/db";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import type { AdhocItem } from "@/lib/db";
import { AdhocItemPreferences } from "@/components/settings/adhoc-item-preferences";
import { getAdhocItems } from "@/lib/db";
import { UnitsManagement } from "@/components/settings/units-management";

async function fetchData() {
  const [categories, adhocItems, units] = await Promise.all([
    getProductCategories(),
    getAdhocItems(),
    getUnits(),
  ]);
  return { categories, adhocItems, units };
}

export default async function PurchaseSettingsPage() {
  const { categories, adhocItems, units } = await fetchData();
  
  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
        <div className="flex items-center justify-between space-y-2">
            <h1 className="text-3xl font-bold tracking-tight font-headline">Purchase Preferences</h1>
        </div>
        <Tabs defaultValue="product" className="space-y-4">
          <TabsList>
            <TabsTrigger value="product">Product Categories</TabsTrigger>
            <TabsTrigger value="units">Units</TabsTrigger>
            <TabsTrigger value="adhoc">Ad-hoc Items</TabsTrigger>
          </TabsList>
          <TabsContent value="product">
            <Card>
                <CardContent className="pt-6">
                    <ProductPreferences categories={categories} units={units} />
                </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="units">
             <UnitsManagement units={units} categories={categories} />
          </TabsContent>
           <TabsContent value="adhoc">
            <Card>
                <CardContent className="pt-6">
                    <AdhocItemPreferences adhocItems={adhocItems} />
                </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
    </main>
  );
}
