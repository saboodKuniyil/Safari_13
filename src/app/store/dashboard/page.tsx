
'use client';

import * as React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getProducts, getProductCategories, getDespatches, getGoodsReceivedNotes } from '@/lib/db';
import type { Product, ProductCategory, Despatch, GoodsReceivedNote } from '@/lib/db';
import { ProductsList } from '@/components/products/products-list';
import { DespatchesList } from '@/components/store/despatches-list';
import { Package, Truck, LayoutDashboard, Receipt, Boxes, ShoppingCart, AlertCircle, DollarSign } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from '@/components/ui/skeleton';
import { getTasks, getProjects, getBills } from '@/lib/db';
import type { Task, Project, Bill } from '@/lib/db';
import GoodsReceivedPage from '../receipts/page';
import { useModules } from '@/context/modules-context';

function StoreDashboard({ products }: { products: Product[] }) {
    const { currency } = useModules();

    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);

    const totalStockValue = products.reduce((acc, p) => acc + (p.stock * p.purchasePrice), 0);
    const productsBelowReorder = products.filter(p => p.reorderLevel && p.stock < p.reorderLevel).length;

    const stats = [
        { title: "Total Products", value: products.length, Icon: Boxes },
        { title: "Total Stock Value", value: formatCurrency(totalStockValue), Icon: DollarSign },
        { title: "Items Low on Stock", value: productsBelowReorder, Icon: AlertCircle },
        { title: "Pending Despatches", value: 5, Icon: Truck }, // Mock data
    ];

    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {stats.map(stat => (
                <Card key={stat.title}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                        <stat.Icon className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stat.value}</div>
                    </CardContent>
                </Card>
            ))}
        </div>
    )
}


export default function StoreDashboardPage() {
  const [data, setData] = React.useState<{
    products: Product[];
    categories: ProductCategory[];
    despatches: Despatch[];
    tasks: Task[];
    projects: Project[];
    grns: GoodsReceivedNote[];
    bills: Bill[];
  } | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    async function fetchData() {
      setIsLoading(true);
      const [products, categories, despatches, tasks, projects, grns, bills] = await Promise.all([
        getProducts(),
        getProductCategories(),
        getDespatches(),
        getTasks(),
        getProjects(),
        getGoodsReceivedNotes(),
        getBills()
      ]);
      setData({ products, categories, despatches, tasks, projects, grns, bills });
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
             <TabsTrigger value="receipts">
              <Receipt className="mr-2 h-4 w-4" />
              Goods Received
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
             {isLoading || !data ? <Skeleton className="h-28 w-full" /> : <StoreDashboard products={data.products} />}
          </TabsContent>
          <TabsContent value="receipts">
            {isLoading || !data ? <Skeleton className="h-96 w-full" /> : <GoodsReceivedPage />}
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
