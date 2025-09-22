

import { InvoicesList } from "@/components/sales/invoices-list";
import { getInvoices, getSalesOrders, getProducts } from '@/lib/db';
import type { Invoice, SalesOrder, Product } from "@/lib/db";

async function fetchData() {
  const [invoices, salesOrders, products] = await Promise.all([
    getInvoices(),
    getSalesOrders(),
    getProducts()
  ]);
  return { invoices, salesOrders, products };
}

export default async function InvoicesPage() {
  const { invoices, salesOrders, products } = await fetchData();

  return (
    <InvoicesList data={invoices} salesOrders={salesOrders} products={products} />
  );
}

    
