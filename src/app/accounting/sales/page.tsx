
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getQuotations, getEstimations, getProducts, getCustomers, getSalesOrders } from '@/lib/db';
import type { Quotation } from "@/components/sales/quotations-list";
import type { Estimation } from "@/components/sales/estimations-list";
import type { Product } from "@/components/purchase/products-list";
import type { Customer, SalesOrder } from "@/lib/db";
import { CustomersList } from '@/components/customers/customers-list';
import { EstimationsList } from "@/components/sales/estimations-list";
import { QuotationsList } from "@/components/sales/quotations-list";
import { SalesOrdersList } from "@/components/sales/sales-orders-list";
import { Card, CardContent } from "@/components/ui/card";
import { Users, FileSignature, ClipboardList, ShoppingBag, FileText, Receipt } from "lucide-react";

async function fetchData() {
  const [quotations, estimations, products, customers, salesOrders] = await Promise.all([
    getQuotations(),
    getEstimations(),
    getProducts(),
    getCustomers(),
    getSalesOrders(),
  ]);
  return { quotations, estimations, products, customers, salesOrders };
}

export default async function AccountingSalesPage() {
  const { quotations, estimations, products, customers, salesOrders } = await fetchData();

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
        <div className="flex items-center justify-between space-y-2">
            <h1 className="text-3xl font-bold tracking-tight font-headline">Sales</h1>
        </div>
        <Tabs defaultValue="quotations" className="space-y-4">
          <TabsList>
            <TabsTrigger value="customers">
              <Users className="mr-2 h-4 w-4" />
              Customers
            </TabsTrigger>
            <TabsTrigger value="estimations">
              <FileSignature className="mr-2 h-4 w-4" />
              Estimations
            </TabsTrigger>
            <TabsTrigger value="quotations">
              <ClipboardList className="mr-2 h-4 w-4" />
              Quotations
            </TabsTrigger>
            <TabsTrigger value="sales-orders">
              <ShoppingBag className="mr-2 h-4 w-4" />
              Sales Orders
            </TabsTrigger>
            <TabsTrigger value="invoices">
              <FileText className="mr-2 h-4 w-4" />
              Invoices
            </TabsTrigger>
             <TabsTrigger value="receipts">
              <Receipt className="mr-2 h-4 w-4" />
              Sales Receipts
            </TabsTrigger>
          </TabsList>
          <TabsContent value="customers">
            <CustomersList data={customers} />
          </TabsContent>
          <TabsContent value="estimations">
            <EstimationsList data={estimations} products={products} customers={customers} />
          </TabsContent>
          <TabsContent value="quotations">
            <QuotationsList data={quotations} estimations={estimations} products={products} />
          </TabsContent>
          <TabsContent value="sales-orders">
            <SalesOrdersList data={salesOrders} quotations={quotations} />
          </TabsContent>
          <TabsContent value="invoices">
             <Card>
                <CardContent className="pt-6">
                    <p>Manage your invoices here.</p>
                </CardContent>
            </Card>
          </TabsContent>
           <TabsContent value="receipts">
             <Card>
                <CardContent className="pt-6">
                    <p>Manage your sales receipts here.</p>
                </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
    </main>
  );
}
