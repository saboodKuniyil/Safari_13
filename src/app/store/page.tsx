
'use client';

import * as React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Product, Despatch, GoodsReceivedNote, Task, Project, Bill } from '@/lib/db';
import { LayoutDashboard, Receipt, Package, Truck } from "lucide-react";
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import { StoreDashboard } from '@/components/store/store-dashboard';
import { getProducts, getDespatches, getGoodsReceivedNotes, getTasks, getProjects, getBills } from '@/lib/db';

export default function StorePage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const activeTab = searchParams.get('tab') || 'dashboard';

  const [data, setData] = React.useState<{
    products: Product[];
    despatches: Despatch[];
    grns: GoodsReceivedNote[];
    tasks: Task[];
    projects: Project[];
    bills: Bill[];
  } | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    async function fetchData() {
      setIsLoading(true);
      const [products, despatches, grns, tasks, projects, bills] = await Promise.all([
        getProducts(),
        getDespatches(),
        getGoodsReceivedNotes(),
        getTasks(),
        getProjects(),
        getBills(),
      ]);
      setData({ products, despatches, grns, tasks, projects, bills });
      setIsLoading(false);
    }
    fetchData();
  }, []);

  return (
    <div className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Store</h1>
      </div>
       <Tabs defaultValue={activeTab} onValueChange={(value) => router.push(`/store?tab=${value}`)} className="space-y-4">
          <TabsList>
             <TabsTrigger value="dashboard">
                <Link href="/store?tab=dashboard" className="flex items-center">
                    <LayoutDashboard className="mr-2 h-4 w-4" />
                    Dashboard
                </Link>
            </TabsTrigger>
             <TabsTrigger value="receipts">
                <Link href="/store/receipts" className="flex items-center">
                    <Receipt className="mr-2 h-4 w-4" />
                    Goods Received
                </Link>
            </TabsTrigger>
            <TabsTrigger value="products">
                <Link href="/store/products" className="flex items-center">
                    <Package className="mr-2 h-4 w-4" />
                    Products
                </Link>
            </TabsTrigger>
            <TabsTrigger value="despatches">
                <Link href="/store/despatches" className="flex items-center">
                    <Truck className="mr-2 h-4 w-4" />
                    Despatches
                </Link>
            </TabsTrigger>
          </TabsList>
          <TabsContent value="dashboard">
            {isLoading || !data ? (
              <div className="space-y-4">
                <div className="grid gap-4 md:grid-cols-3">
                  <Skeleton className="h-24" />
                  <Skeleton className="h-24" />
                  <Skeleton className="h-24" />
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <Skeleton className="h-64" />
                  <Skeleton className="h-64" />
                </div>
              </div>
            ) : (
              <StoreDashboard 
                products={data.products} 
                despatches={data.despatches} 
                grns={data.grns}
                tasks={data.tasks}
                projects={data.projects}
                bills={data.bills}
              />
            )}
          </TabsContent>
        </Tabs>
    </div>
  );
}
