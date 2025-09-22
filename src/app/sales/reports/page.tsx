
import { getInvoices, getSalesReceipts, getCustomers, getProducts } from "@/lib/db";
import { SalesReportView } from "@/components/sales/reports/sales-report-view";
import type { Invoice, SalesReceipt, Customer, Product } from "@/lib/db";

async function fetchData() {
    const [invoices, salesReceipts, customers, products] = await Promise.all([
        getInvoices(),
        getSalesReceipts(),
        getCustomers(),
        getProducts(),
    ]);
    return { invoices, salesReceipts, customers, products };
}


export default async function SalesReportsPage() {
  const { invoices, salesReceipts, customers, products } = await fetchData();

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
        <div className="flex items-center justify-between space-y-2">
            <h1 className="text-3xl font-bold tracking-tight font-headline">Sales Reports</h1>
        </div>
        <SalesReportView 
            initialInvoices={invoices}
            initialReceipts={salesReceipts}
            customers={customers}
            products={products}
        />
    </main>
  );
}
