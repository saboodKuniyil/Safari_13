
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getQuotations, getEstimations, getProducts, getCustomers, getSalesOrders, getInvoices, getPayments, getProjects, getProductCategories } from '@/lib/db';
import { CustomersList } from '@/components/customers/customers-list';
import { EstimationsList } from "@/components/sales/estimations-list";
import { QuotationsList } from "@/components/sales/quotations-list";
import { SalesOrdersList } from "@/components/sales/sales-orders-list";
import InvoicesPage from "../invoices/page";
import PaymentsPage from "../receipts/page";
import { Users, FileSignature, ClipboardList, ShoppingBag, FileText, Receipt, LayoutDashboard, Settings, Package, BarChart } from "lucide-react";
import SalesSettingsPage from "../settings/page";
import { ProductsList } from "@/components/products/products-list";
import { SalesDashboard } from "@/components/sales/sales-dashboard";


async function fetchData() {
  const [quotations, estimations, products, customers, salesOrders, invoices, payments, projects, categories] = await Promise.all([
    getQuotations(),
    getEstimations(),
    getProducts(),
    getCustomers(),
    getSalesOrders(),
    getInvoices(),
    getPayments(),
    getProjects(),
    getProductCategories(),
  ]);
  return { quotations, estimations, products, customers, salesOrders, invoices, payments, projects, categories };
}


export default async function SalesDashboardPage() {
  const { quotations, estimations, products, customers, salesOrders, invoices, payments, projects, categories } = await fetchData();
  
  return (
    <div className="flex-1 space-y-4 p-2 md:p-4 pt-4">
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
              Receive Payment
            </TabsTrigger>
             <TabsTrigger value="settings">
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </TabsTrigger>
          </TabsList>
          <TabsContent value="dashboard">
             <SalesDashboard invoices={invoices} payments={payments} customers={customers} />
          </TabsContent>
          <TabsContent value="customers">
            <CustomersList data={customers} invoices={invoices} payments={payments} />
          </TabsContent>
           <TabsContent value="products">
            <ProductsList data={products} categories={categories} />
          </TabsContent>
          <TabsContent value="estimations">
            <EstimationsList data={estimations} products={products} customers={customers} projects={projects} />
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
             <PaymentsPage />
          </TabsContent>
          <TabsContent value="settings">
              <SalesSettingsPage />
          </TabsContent>
        </Tabs>
    </div>
  );
}
