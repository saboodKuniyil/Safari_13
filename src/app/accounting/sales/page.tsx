
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getQuotations, getEstimations, getProducts, getCustomers, getSalesOrders, getPayments, getInvoices } from '@/lib/db';
import type { Quotation } from "@/components/sales/quotations-list";
import type { Estimation } from "@/components/sales/estimations-list";
import type { Product } from "@/components/purchase/products-list";
import type { Customer, SalesOrder, Payment, Invoice } from "@/lib/db";
import { CustomersList } from '@/components/customers/customers-list';
import { EstimationsList } from "@/components/sales/estimations-list";
import { QuotationsList } from "@/components/sales/quotations-list";
import { SalesOrdersList } from "@/components/sales/sales-orders-list";
import { Users, FileSignature, ClipboardList, ShoppingBag, FileText, Receipt, LayoutDashboard } from "lucide-react";
import InvoicesPage from "@/app/sales/invoices/page";
import PaymentsPage from "@/app/sales/receipts/page";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from '@/lib/utils';
import { useModules } from "@/context/modules-context";


async function fetchData() {
  const [quotations, estimations, products, customers, salesOrders, payments, invoices] = await Promise.all([
    getQuotations(),
    getEstimations(),
    getProducts(),
    getCustomers(),
    getSalesOrders(),
    getPayments(),
    getInvoices(),
  ]);
  return { quotations, estimations, products, customers, salesOrders, payments, invoices };
}

function SalesDashboard({ invoices, payments }: { invoices: Invoice[], payments: Payment[] }) {
    const totalRevenue = invoices.reduce((acc, inv) => acc + inv.totalAmount, 0);
    const totalReceived = payments.reduce((acc, p) => acc + p.amount, 0);
    const outstanding = totalRevenue - totalReceived;

    const stats = [
        { title: "Total Billed Revenue", value: formatCurrency(totalRevenue) },
        { title: "Total Payments Received", value: formatCurrency(totalReceived) },
        { title: "Outstanding Receivables", value: formatCurrency(outstanding) },
        { title: "Number of Invoices", value: invoices.length },
    ];

    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {stats.map(stat => (
                <Card key={stat.title}>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stat.value}</div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}

export default async function AccountingSalesPage() {
  const { quotations, estimations, products, customers, salesOrders, payments, invoices } = await fetchData();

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
                Sales Receipt
            </TabsTrigger>
          </TabsList>
           <TabsContent value="dashboard">
             <SalesDashboard invoices={invoices} payments={payments} />
          </TabsContent>
          <TabsContent value="customers">
            <CustomersList data={customers} invoices={invoices} payments={payments} />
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
             <PaymentsPage />
          </TabsContent>
        </Tabs>
    </main>
  );
}
