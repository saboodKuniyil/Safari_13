

'use client';

import * as React from 'react';
import { ProductPreferences } from "@/components/settings/product-preferences";
import { getProductCategories, getAdhocItems, getUnits, getProducts } from '@/lib/db';
import type { ProductCategory, AdhocItem, UnitOfMeasure, Product } from "@/lib/db";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { AdhocItemPreferences } from "@/components/settings/adhoc-item-preferences";
import { UnitsManagement } from "@/components/settings/units-management";
import { Skeleton } from '@/components/ui/skeleton';

export default function PurchaseSettingsPage() {
  const [data, setData] = React.useState<{
    categories: ProductCategory[];
    adhocItems: AdhocItem[];
    units: UnitOfMeasure[];
    products: Product[];
  } | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  const fetchData = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const [categories, adhocItems, units, products] = await Promise.all([
        getProductCategories(),
        getAdhocItems(),
        getUnits(),
        getProducts(),
      ]);
      setData({ categories, adhocItems, units, products });
    } catch (error) {
      console.error("Failed to fetch settings data:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  return (
    <div className="flex-1 space-y-4 p-2 md:p-4 pt-4">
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
                    {isLoading || !data ? (
                      <Skeleton className="h-64" />
                    ) : (
                      <ProductPreferences categories={data.categories} products={data.products} onDataChange={fetchData} />
                    )}
                </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="units">
             {isLoading || !data ? (
                <Skeleton className="h-64" />
              ) : (
                <UnitsManagement units={data.units} />
              )}
          </TabsContent>
           <TabsContent value="adhoc">
            <Card>
                <CardContent className="pt-6">
                    {isLoading || !data ? (
                      <Skeleton className="h-64" />
                    ) : (
                      <AdhocItemPreferences adhocItems={data.adhocItems} />
                    )}
                </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
    </div>
  );
}
