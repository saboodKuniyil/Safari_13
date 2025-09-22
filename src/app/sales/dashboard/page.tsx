
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getQuotations, getEstimations, getProducts, getCustomers, getSalesOrders } from '@/lib/db';
import { CustomersList } from '@/components/customers/customers-list';
import { EstimationsList } from "@/components/sales/estimations-list";
import { QuotationsList } from "@/components/sales/quotations-list";
import { SalesOrdersList } from "@/components/sales/sales-orders-list";
import InvoicesPage from "../invoices/page";
import SalesReceiptsPage from "../receipts/page";
import { Users, FileSignature, ClipboardList, ShoppingBag, FileText, Receipt, LayoutDashboard, Settings, Package, BarChart } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import SalesSettingsPage from "../settings/page";
import { ProductsList } from "@/components/products/products-list";
import SalesReportsPage from "../reports/page";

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


export default async function SalesDashboardPage() {
  const { quotations, estimations, products, customers, salesOrders } = await fetchData();
  
  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
        <div className="flex items-center justify-between space-y-2">
            <h1 className="text-3xl font-bold tracking-tight font-headline">Sales</h1>
        </div>
        <Tabs defaultValue="dashboard" className="space-y-4">
          <TabsList>
             <TabsTrigger value="dashboard">
              <LayoutDashboard className="mr-2 h-4 w-4" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="customers">
              <Users className="mr-2 h-4 w-4" />
              Customers
            </TabsTrigger>
            <TabsTrigger value="products">
              <Package className="mr-2 h-4 w-4" />
              Products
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
                    <p>Welcome to the Sales Dashboard.</p>
                </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="customers">
            <CustomersList data={customers} />
          </TabsContent>
           <TabsContent value="products">
            <ProductsList data={products} />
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
             <InvoicesPage />
          </TabsContent>
           <TabsContent value="receipts">
             <SalesReceiptsPage />
          </TabsContent>
          <TabsContent value="reports">
            <SalesReportsPage />
          </TabsContent>
          <TabsContent value="settings">
              <SalesSettingsPage />
          </TabsContent>
        </Tabs>
    </main>
  );
}
