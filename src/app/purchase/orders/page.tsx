

import { getPurchaseOrders, getVendors, getProducts } from '@/lib/db';
import type { PurchaseOrder, Vendor, Product } from '@/lib/db';
import { PurchaseOrdersList } from '@/components/purchase/purchase-orders-list';

async function fetchData() {
    const [purchaseOrders, vendors, products] = await Promise.all([
        getPurchaseOrders(),
        getVendors(),
        getProducts(),
    ]);
    return { purchaseOrders, vendors, products };
}

export default async function PurchaseOrdersPage() {
    const { purchaseOrders, vendors, products } = await fetchData();
  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Purchase Orders</h1>
      </div>
      <PurchaseOrdersList data={purchaseOrders} vendors={vendors} products={products} />
    </main>
  );
}
