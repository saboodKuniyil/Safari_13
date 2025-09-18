
import { InvoicesList } from "@/components/sales/invoices-list";
import { getInvoices, getSalesOrders } from '@/lib/db';
import type { Invoice, SalesOrder } from "@/lib/db";

async function fetchData() {
  const [invoices, salesOrders] = await Promise.all([
    getInvoices(),
    getSalesOrders()
  ]);
  return { invoices, salesOrders };
}

export default async function InvoicesPage() {
  const { invoices, salesOrders } = await fetchData();

  return (
    <InvoicesList data={invoices} salesOrders={salesOrders} />
  );
}

    