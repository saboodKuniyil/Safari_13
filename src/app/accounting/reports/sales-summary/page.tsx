

import { getInvoices, getPayments, getCustomers, getProducts } from "@/lib/db";
import { SalesReportView } from "@/components/sales/reports/sales-report-view";
import type { Invoice, Payment, Customer, Product } from "@/lib/db";

async function fetchData() {
    const [invoices, payments, customers, products] = await Promise.all([
        getInvoices(),
        getPayments(),
        getCustomers(),
        getProducts(),
    ]);
    return { invoices, payments, customers, products };
}


export default async function SalesReportsPage() {
  const { invoices, payments, customers, products } = await fetchData();

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
        <div className="flex items-center justify-between space-y-2">
            <h1 className="text-3xl font-bold tracking-tight font-headline">Sales Reports</h1>
        </div>
        <SalesReportView 
            initialInvoices={invoices}
            initialPayments={payments}
            customers={customers}
            products={products}
        />
    </main>
  );
}

    
