

import { CreateEstimationForm } from "@/components/sales/create-estimation-form";
import { getCustomers, getProducts, getEstimations } from "@/lib/db";
import type { Customer, Product, Estimation } from "@/lib/db";

async function getData() {
    const [customers, products, estimations] = await Promise.all([
        getCustomers(),
        getProducts(),
        getEstimations()
    ]);
    return { customers, products, estimations };
}


export default async function NewEstimationPage() {
    const { customers, products, estimations } = await getData();
    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
            <CreateEstimationForm customers={customers} estimations={estimations} />
        </main>
    )
}
