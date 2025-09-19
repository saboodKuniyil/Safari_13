
import { BillsList } from "@/components/purchase/bills-list";
import { getBills, getVendors, getProducts, getPurchaseOrders, getAccounts } from '@/lib/db';
import type { Bill, Vendor, Product, PurchaseOrder, Account } from '@/lib/db';

async function fetchData() {
    const [bills, vendors, products, purchaseOrders, accounts] = await Promise.all([
        getBills(),
        getVendors(),
        getProducts(),
        getPurchaseOrders(),
        getAccounts()
    ]);
    return { bills, vendors, products, purchaseOrders, accounts };
}

export default async function BillsPage() {
    const { bills, vendors, products, purchaseOrders, accounts } = await fetchData();
  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Bills</h1>
      </div>
      <BillsList 
        data={bills} 
        vendors={vendors}
        products={products}
        purchaseOrders={purchaseOrders}
        accounts={accounts}
      />
    </main>
  );
}
