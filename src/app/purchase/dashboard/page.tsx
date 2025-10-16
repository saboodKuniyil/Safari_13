
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getVendors, getProducts, getBills } from '@/lib/db';
import type { Vendor, Product, Bill } from '@/lib/db';
import { VendorsList } from '@/components/purchase/vendors-list';
import BillsPage from "@/app/purchase/bills/page";
import PurchaseOrdersPage from "@/app/purchase/orders/page";
import PaymentPage from "@/app/purchase/payment/page";
import { Users, Package, Truck, FileText, Landmark, LayoutDashboard, Settings } from "lucide-react";
import Link from 'next/link';
import { Card, CardContent } from "@/components/ui/card";
import { ProductsList } from "@/components/products/products-list";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

async function fetchData() {
  const [vendors, products, bills] = await Promise.all([
    getVendors(),
    getProducts(),
    getBills(),
  ]);
  return { vendors, products, bills };
}

export default async function PurchaseDashboardPage({
  searchParams,
}: {
  searchParams: { tab: string | undefined };
}) {
  const { vendors, products, bills } = await fetchData();
  const activeTab = searchParams.tab || "dashboard";

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Purchase</h1>
      </div>
       <Tabs defaultValue={activeTab} className="space-y-4">
          <TabsList>
            <Link href="/purchase/dashboard" className={cn(buttonVariants({variant: "ghost"}), "flex gap-2", activeTab === 'dashboard' && 'bg-accent')}>
                <LayoutDashboard className="mr-2 h-4 w-4" />
                Dashboard
            </Link>
            <Link href="/purchase/dashboard?tab=vendors" className={cn(buttonVariants({variant: "ghost"}), "flex gap-2", activeTab === 'vendors' && 'bg-accent')}>
                <Users className="mr-2 h-4 w-4" />
                Vendors
            </Link>
            <Link href="/purchase/dashboard?tab=products" className={cn(buttonVariants({variant: "ghost"}), "flex gap-2", activeTab === 'products' && 'bg-accent')}>
                <Package className="mr-2 h-4 w-4" />
                Products
            </Link>
            <Link href="/purchase/dashboard?tab=orders" className={cn(buttonVariants({variant: "ghost"}), "flex gap-2", activeTab === 'orders' && 'bg-accent')}>
                <Truck className="mr-2 h-4 w-4" />
                Purchase Orders
            </Link>
            <Link href="/purchase/dashboard?tab=bills" className={cn(buttonVariants({variant: "ghost"}), "flex gap-2", activeTab === 'bills' && 'bg-accent')}>
              <FileText className="mr-2 h-4 w-4" />
              Bills
            </Link>
            <Link href="/purchase/dashboard?tab=payment" className={cn(buttonVariants({variant: "ghost"}), "flex gap-2", activeTab === 'payment' && 'bg-accent')}>
              <Landmark className="mr-2 h-4 w-4" />
              Payment
            </Link>
            <Link href="/settings/preferences/purchase" className={cn(buttonVariants({variant: "ghost"}), "flex gap-2", activeTab === 'settings' && 'bg-accent')}>
                <Settings className="mr-2 h-4 w-4" />
                Settings
            </Link>
          </TabsList>
          <TabsContent value="dashboard">
            <Card>
              <CardContent className="pt-6">
                <p>Welcome to the Purchase Dashboard.</p>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="vendors">
            <VendorsList data={vendors} bills={bills} />
          </TabsContent>
          <TabsContent value="products">
            <ProductsList data={products} />
          </TabsContent>
           <TabsContent value="orders">
            <PurchaseOrdersPage />
          </TabsContent>
           <TabsContent value="bills">
            <BillsPage />
          </TabsContent>
          <TabsContent value="payment">
             <PaymentPage />
          </TabsContent>
        </Tabs>
    </main>
  );
}
