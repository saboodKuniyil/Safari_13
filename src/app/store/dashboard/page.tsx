
'use client';

import * as React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getProducts, getProductCategories, getDespatches } from '@/lib/db';
import type { Product, ProductCategory, Despatch } from '@/lib/db';
import { ProductsList } from '@/components/products/products-list';
import { DespatchesList } from '@/components/store/despatches-list';
import { Package, Truck, LayoutDashboard } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from '@/components/ui/skeleton';
import { getTasks, getProjects } from '@/lib/db';
import type { Task, Project } from '@/lib/db';

export default function StoreDashboardPage() {
  const [data, setData] = React.useState<{
    products: Product[];
    categories: ProductCategory[];
    despatches: Despatch[];
    tasks: Task[];
    projects: Project[];
  } | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    async function fetchData() {
      setIsLoading(true);
      const [products, categories, despatches, tasks, projects] = await Promise.all([
        getProducts(),
        getProductCategories(),
        getDespatches(),
        getTasks(),
        getProjects()
      ]);
      setData({ products, categories, despatches, tasks, projects });
      setIsLoading(false);
    }
    fetchData();
  }, []);

  return (
    <div className="flex-1 space-y-4 p-2 md:p-4 pt-4">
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
            {isLoading || !data ? <Skeleton className="h-96 w-full" /> : <ProductsList data={data.products} categories={data.categories} />}
          </TabsContent>
           <TabsContent value="despatches">
            {isLoading || !data ? <Skeleton className="h-96 w-full" /> : <DespatchesList data={data.despatches} tasks={data.tasks} products={data.products} projects={data.projects} />}
          </TabsContent>
        </Tabs>
    </div>
  );
}
