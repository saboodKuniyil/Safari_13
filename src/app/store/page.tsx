
'use client';

import * as React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Product } from '@/lib/db';
import { LayoutDashboard, Receipt, Package, Truck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useModules } from '@/context/modules-context';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';

function StoreDashboard({ products }: { products: Product[] }) {
    const { currency } = useModules();

    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Store Dashboard</CardTitle>
            </CardHeader>
            <CardContent>
                <p>Welcome to the store dashboard. Key metrics will be displayed here.</p>
            </CardContent>
        </Card>
    )
}

export default function StorePage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const activeTab = searchParams.get('tab') || 'dashboard';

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
        </Tabs>
        <div className="text-center py-20 text-muted-foreground">
             <p>Please select a tab to view its content.</p>
             <p className="text-xs mt-2">You are seeing this because the page content is now loaded on separate pages.</p>
        </div>
    </div>
  );
}

    
