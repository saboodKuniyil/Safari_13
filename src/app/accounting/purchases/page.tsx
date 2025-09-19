
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getVendors, getProducts, getBills } from '@/lib/db';
import type { Vendor, Product, Bill } from '@/lib/db';
import { VendorsList } from '@/components/purchase/vendors-list';
import { ProductsList } from '@/components/products/products-list';
import BillsPage from "@/app/purchase/bills/page";
import PurchaseOrdersPage from "@/app/purchase/orders/page";
import PaymentPage from "@/app/purchase/payment/page";
import { Users, Package, Truck, FileText, Landmark } from "lucide-react";

async function fetchData() {
  const [vendors, products, bills] = await Promise.all([
    getVendors(),
    getProducts(),
    getBills(),
  ]);
  return { vendors, products, bills };
}

export default async function AccountingPurchasesPage() {
  const { vendors, products, bills } = await fetchData();

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Purchases</h1>
      </div>
       <Tabs defaultValue="vendors" className="space-y-4">
          <TabsList>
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
          </TabsList>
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
