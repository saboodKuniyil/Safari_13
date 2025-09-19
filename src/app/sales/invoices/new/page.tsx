
import { getCustomers, getProducts } from "@/lib/db";
import { CreateManualInvoiceForm } from "@/components/sales/create-manual-invoice-form";
import type { Customer, Product } from "@/lib/db";

async function getData() {
    const [customers, products] = await Promise.all([
        getCustomers(),
        getProducts()
    ]);
    return { customers, products };
}

export default async function NewInvoicePage() {
    const { customers, products } = await getData();
    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
            <CreateManualInvoiceForm customers={customers} products={products} />
        </main>
    )
}
