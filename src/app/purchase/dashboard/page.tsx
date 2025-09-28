
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getVendors, getProducts, getBills } from '@/lib/db';
import type { Vendor, Product, Bill } from '@/lib/db';
import { VendorsList } from '@/components/purchase/vendors-list';
import { ProductsList } from '@/components/products/products-list';
import BillsPage from "@/app/purchase/bills/page";
import PurchaseOrdersPage from "@/app/purchase/orders/page";
import PaymentPage from "@/app/purchase/payment/page";
import { Users, Package, Truck, FileText, Landmark, LayoutDashboard, Settings, BarChart } from "lucide-react";
import PurchaseSettingsPage from "@/app/purchase/settings/page";
import { Card, CardContent } from "@/components/ui/card";

async function fetchData() {
  const [vendors, products, bills] = await Promise.all([
    getVendors(),
    getProducts(),
    getBills(),
  ]);
  return { vendors, products, bills };
}

export default async function PurchaseDashboardPage() {
  const { vendors, products, bills } = await fetchData();

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Purchase</h1>
      </div>
       <Tabs defaultValue="dashboard" className="space-y-4">
          <TabsList>
             <TabsTrigger value="dashboard">
              <LayoutDashboard className="mr-2 h-4 w-4" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="vendors">
              <Users className="mr-2 h-4 w-4" />
              Vendors
            </TabsTrigger>
            <TabsTrigger value="products">
              <Package className="mr-2 h-4 w-4" />
              Products
            </TabsTrigger>
            <TabsTrigger value="orders">
              <Truck className="mr-2 h-4 w-4" />
              Purchase Orders
            </TabsTrigger>
            <TabsTrigger value="bills">
              <FileText className="mr-2 h-4 w-4" />
              Bills
            </TabsTrigger>
            <TabsTrigger value="payment">
              <Landmark className="mr-2 h-4 w-4" />
              Payment
            </TabsTrigger>
            <TabsTrigger value="reports">
              <BarChart className="mr-2 h-4 w-4" />
              Reports
            </TabsTrigger>
            <TabsTrigger value="settings">
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </TabsTrigger>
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
          <TabsContent value="reports">
            <Card>
              <CardContent className="pt-6">
                <p>Purchase reports will be available here.</p>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="settings">
            <PurchaseSettingsPage />
          </TabsContent>
        </Tabs>
    </main>
  );
}

  