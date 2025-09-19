
import { getVendors, getProducts } from "@/lib/db";
import { CreateManualBillForm } from "@/components/purchase/create-manual-bill-form";
import type { Vendor, Product } from "@/lib/db";

async function getData() {
    const [vendors, products] = await Promise.all([
        getVendors(),
        getProducts()
    ]);
    return { vendors, products };
}

export default async function NewBillPage() {
    const { vendors, products } = await getData();
    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
            <CreateManualBillForm vendors={vendors} products={products} />
        </main>
    )
}

    