
import { SalesReceiptsList } from "@/components/sales/sales-receipts-list";
import { getSalesReceipts, getCustomers, getProducts } from '@/lib/db';
import type { SalesReceipt, Customer, Product } from "@/lib/db";
import { Card, CardContent } from "@/components/ui/card";

async function fetchData() {
  const [receipts, customers, products] = await Promise.all([
    getSalesReceipts(),
    getCustomers(),
    getProducts()
  ]);
  return { receipts, customers, products };
}

export default async function SalesReceiptsPage() {
  const { receipts, customers, products } = await fetchData();

  return (
    <Card>
      <CardContent className="pt-6">
          <SalesReceiptsList data={receipts} customers={customers} products={products} />
      </CardContent>
    </Card>
  );
}
