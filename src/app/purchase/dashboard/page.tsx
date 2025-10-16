

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getVendors, getProducts, getBills, getPurchaseOrders, getAccounts, getCustomers, getEmployees, getPurchasePayments } from '@/lib/db';
import type { Vendor, Product, Bill, PurchaseOrder, Account, Customer, Employee, PurchasePayment } from '@/lib/db';
import { VendorsList } from '@/components/purchase/vendors-list';
import { ProductsList } from '@/components/products/products-list';
import { BillsList } from "@/components/purchase/bills-list";
import { PurchaseOrdersList } from "@/components/purchase/purchase-orders-list";
import { PaymentsList } from "@/components/purchase/payments-list";
import { Users, Package, Truck, FileText, Landmark, LayoutDashboard, Settings } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import BillsPage from "../bills/page";
import PurchaseOrdersPage from "../orders/page";
import PaymentPage from "../payment/page";
import ProductsPage from "../products/page";

async function fetchData() {
  const [
    vendors, 
    products, 
    bills, 
    purchaseOrders, 
    accounts, 
    customers, 
    employees, 
    allPayments
  ] = await Promise.all([
    getVendors(),
    getProducts(),
    getBills(),
    getPurchaseOrders(),
    getAccounts(),
    getCustomers(),
    getEmployees(),
    getPurchasePayments()
  ]);
  return { vendors, products, bills, purchaseOrders, accounts, customers, employees, allPayments };
}

export default async function PurchaseDashboardPage({
  searchParams,
}: {
  searchParams: { tab: string | undefined };
}) {
  const { vendors, products, bills, purchaseOrders, accounts, customers, employees, allPayments } = await fetchData();
  const activeTab = searchParams.tab || "dashboard";

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Purchase</h1>
      </div>
       <Tabs defaultValue={activeTab} className="space-y-4">
          <TabsList>
            <TabsTrigger value="dashboard">
                <LayoutDashboard className="mr-2 h-4 w-4" />
                <Link href="/purchase/dashboard">Dashboard</Link>
            </TabsTrigger>
            <TabsTrigger value="vendors">
              <Users className="mr-2 h-4 w-4" />
              <Link href="/purchase/vendors">Vendors</Link>
            </TabsTrigger>
            <TabsTrigger value="products">
              <Package className="mr-2 h-4 w-4" />
              <Link href="/purchase/products">Products</Link>
            </TabsTrigger>
            <TabsTrigger value="orders">
              <Truck className="mr-2 h-4 w-4" />
              <Link href="/purchase/orders">Purchase Orders</Link>
            </TabsTrigger>
            <TabsTrigger value="bills">
              <FileText className="mr-2 h-4 w-4" />
              <Link href="/purchase/bills">Bills</Link>
            </TabsTrigger>
            <TabsTrigger value="payment">
              <Landmark className="mr-2 h-4 w-4" />
              <Link href="/purchase/payment">Payment</Link>
            </TabsTrigger>
          </TabsList>
          <TabsContent value="dashboard">
            <Card>
              <CardHeader>
                <CardTitle>Purchase Dashboard</CardTitle>
                <CardDescription>An overview of your purchasing activities.</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <p>Welcome to the Purchase Dashboard. Key metrics and charts will be displayed here.</p>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="vendors">
            <VendorsList data={vendors} bills={bills} />
          </TabsContent>
           <TabsContent value="products">
            <ProductsPage />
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

