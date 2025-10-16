
import { getVendors, getProducts, getUnits } from "@/lib/db";
import { CreateManualBillForm } from "@/components/purchase/create-manual-bill-form";
import type { Vendor, Product, Unit } from "@/lib/db";

async function getData() {
    const [vendors, products, units] = await Promise.all([
        getVendors(),
        getProducts(),
        getUnits()
    ]);
    return { vendors, products, units };
}

export default async function NewBillPage() {
    const { vendors, products, units } = await getData();
    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
            <CreateManualBillForm vendors={vendors} products={products} units={units} />
        </main>
    )
}

    