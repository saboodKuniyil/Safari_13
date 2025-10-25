
'use client';

import * as React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getQuotations, getEstimations, getProducts, getCustomers, getSalesOrders, getInvoices, getPayments, getProjects, getProductCategories } from '@/lib/db';
import type { Quotation, Estimation, Product, Customer, SalesOrder, Invoice, Payment, Project, ProductCategory } from '@/lib/db';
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
import { Skeleton } from '@/components/ui/skeleton';

export default function SalesDashboardPage() {
  const [data, setData] = React.useState<{
    quotations: Quotation[];
    estimations: Estimation[];
    products: Product[];
    customers: Customer[];
    salesOrders: SalesOrder[];
    invoices: Invoice[];
    payments: Payment[];
    projects: Project[];
    categories: ProductCategory[];
  } | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    async function fetchData() {
      setIsLoading(true);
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
      setData({ quotations, estimations, products, customers, salesOrders, invoices, payments, projects, categories });
      setIsLoading(false);
    }
    fetchData();
  }, []);
  
  if (isLoading || !data) {
    return (
      <div className="flex-1 space-y-4 p-2 md:p-4 pt-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-96 w-full mt-4" />
      </div>
    );
  }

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
             <SalesDashboard invoices={data.invoices} payments={data.payments} customers={data.customers} />
          </TabsContent>
          <TabsContent value="customers">
            <CustomersList data={data.customers} invoices={data.invoices} payments={data.payments} />
          </TabsContent>
           <TabsContent value="products">
            <ProductsList data={data.products} categories={data.categories} />
          </TabsContent>
          <TabsContent value="estimations">
            <EstimationsList data={data.estimations} products={data.products} customers={data.customers} projects={data.projects} />
          </TabsContent>
          <TabsContent value="quotations">
            <QuotationsList data={data.quotations} estimations={data.estimations} products={data.products} />
          </TabsContent>
          <TabsContent value="sales-orders">
            <SalesOrdersList data={data.salesOrders} quotations={data.quotations} />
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
