

import { CreateEstimationForm } from "@/components/sales/create-estimation-form";
import { getCustomers, getProducts, getProjects } from "@/lib/db";
import type { Customer, Product, Project } from "@/lib/db";

async function getData() {
    const [customers, products, projects] = await Promise.all([
        getCustomers(),
        getProducts(),
        getProjects()
    ]);
    return { customers, products, projects };
}


export default async function NewEstimationPage() {
    const { customers, products, projects } = await getData();
    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
            <CreateEstimationForm customers={customers} products={products} projects={projects} />
        </main>
    )
}
