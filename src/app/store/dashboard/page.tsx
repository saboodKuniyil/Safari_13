
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getProducts } from '@/lib/db';
import type { Product } from '@/components/products/products-list';
import { ProductsList } from '@/components/products/products-list';
import DespatchesPage from "../despatches/page";
import { Package, Truck, LayoutDashboard } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

async function fetchData() {
  const products = await getProducts();
  return { products };
}

export default async function StoreDashboardPage() {
  const { products } = await fetchData();

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Store</h1>
      </div>
       <Tabs defaultValue="dashboard" className="space-y-4">
          <TabsList>
             <TabsTrigger value="dashboard">
              <LayoutDashboard className="mr-2 h-4 w-4" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="products">
              <Package className="mr-2 h-4 w-4" />
              Products
            </TabsTrigger>
            <TabsTrigger value="despatches">
              <Truck className="mr-2 h-4 w-4" />
              Despatches
            </TabsTrigger>
          </TabsList>
          <TabsContent value="dashboard">
            <Card>
              <CardContent className="pt-6">
                <p>Welcome to the Store Dashboard.</p>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="products">
            <ProductsList data={products} />
          </TabsContent>
           <TabsContent value="despatches">
            <DespatchesPage />
          </TabsContent>
        </Tabs>
    </main>
  );
}
